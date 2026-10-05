package com.screenly.jd.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.screenly.ai.client.LlmClient;
import com.screenly.ai.dto.JdStructuredData;
import com.screenly.ai.prompt.PromptTemplates;
import com.screenly.ai.service.StructuredDataValidator;
import com.screenly.ai.service.VectorStoreService;
import com.screenly.auth.entity.User;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.common.utils.FindAuthenticatedUser;
import com.screenly.jd.dto.request.JdCreateRequest;
import com.screenly.jd.dto.response.JdResponse;
import com.screenly.jd.dto.response.JdSampleResponse;
import com.screenly.jd.entity.JdSkill;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.enums.JdSourceType;
import com.screenly.jd.enums.SkillRequirementType;
import com.screenly.jd.repository.JdSkillRepository;
import com.screenly.jd.repository.JobDescriptionRepository;
import com.screenly.skill.entity.Skill;
import com.screenly.skill.service.SkillService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class JobDescriptionServiceImpl implements JobDescriptionService {

    private final JobDescriptionRepository jdRepository;
    private final JdSkillRepository jdSkillRepository;
    private final SkillService skillService;
    private final LlmClient llmClient;
    private final StructuredDataValidator structuredDataValidator;
    private final VectorStoreService vectorStoreService;
    private final FindAuthenticatedUser securityUtils;
    private final ObjectMapper objectMapper;
    private final com.screenly.matching.service.MatchCacheService matchCacheService;

    @Override
    @Transactional
    @CacheEvict(value = "sample_jds", allEntries = true, condition = "#request.sampleId != null")
    public JdResponse createJobDescription(JdCreateRequest request) {
        User currentUser = securityUtils.getAuthenticatedUser();

        String rawText;
        JdSourceType sourceType;

        if (request.getSampleId() != null) {
            // Check if sample JD with this ID or matching title already exists in DB to prevent duplicates
            Optional<JobDescription> existingSampleOpt = jdRepository.findById(request.getSampleId());
            if (existingSampleOpt.isPresent() && existingSampleOpt.get().getSourceType() == JdSourceType.SAMPLE) {
                log.info("Reusing existing sample JD id={} without duplicating", existingSampleOpt.get().getId());
                return toJdResponse(existingSampleOpt.get());
            }

            List<JobDescription> samplesInDb = jdRepository.findBySourceType(JdSourceType.SAMPLE);
            String targetTitle = request.getTitle();
            if (!StringUtils.hasText(targetTitle)) {
                targetTitle = getDefaultSampleJds().stream()
                        .filter(s -> s.getId().equals(request.getSampleId()))
                        .findFirst()
                        .map(JdSampleResponse::getTitle)
                        .orElse(null);
            }
            if (StringUtils.hasText(targetTitle)) {
                for (JobDescription s : samplesInDb) {
                    if (s.getTitle().equalsIgnoreCase(targetTitle.trim())) {
                        log.info("Reusing existing sample JD id={} for title='{}' without duplicating", s.getId(), s.getTitle());
                        return toJdResponse(s);
                    }
                }
            }

            JobDescription sample = existingSampleOpt.orElse(null);
            if (sample != null) {
                rawText = sample.getRawText();
            } else {
                rawText = getDefaultSampleJds().stream()
                        .filter(s -> s.getId().equals(request.getSampleId()))
                        .findFirst()
                        .map(JdSampleResponse::getRawText)
                        .orElseThrow(() -> new AppException(ErrorCode.JD_NOT_FOUND, "Sample Job description not found with id: " + request.getSampleId()));
            }
            sourceType = JdSourceType.SAMPLE;
        } else if (StringUtils.hasText(request.getText())) {
            rawText = request.getText().trim();
            sourceType = JdSourceType.TEXT;
        } else {
            throw new AppException(ErrorCode.INVALID_INPUT, "Please provide job description text or select a sample JD");
        }

        // 1. Gọi LLM trích xuất cấu trúc JD theo schema
        String systemPrompt = PromptTemplates.JD_EXTRACTION_SYSTEM_PROMPT;
        String userPrompt = PromptTemplates.buildJdExtractionUserPrompt(rawText);

        JdStructuredData rawExtracted = llmClient.extractJson(systemPrompt, userPrompt, JdStructuredData.class);

        String requestedTitle = StringUtils.hasText(request.getTitle()) ? request.getTitle().trim() : "Job Position";
        // 2. Validate và chuẩn hóa schema dữ liệu JD
        JdStructuredData sanitized = structuredDataValidator.validateAndSanitize(rawExtracted, requestedTitle);

        String title = StringUtils.hasText(request.getTitle()) ? request.getTitle().trim() : sanitized.title();
        String json;
        try {
            json = objectMapper.writeValueAsString(sanitized);
        } catch (JsonProcessingException e) {
            log.error("Failed to serialize JD parsed JSON", e);
            throw new AppException(ErrorCode.AI_PROCESSING_ERROR, "Failed to serialize JD parsed JSON");
        }

        // 3. Lưu vào Database
        JobDescription jd = JobDescription.builder()
                .ownerId(currentUser.getId())
                .title(title)
                .rawText(rawText)
                .sourceType(sourceType)
                .parsedJson(json)
                .minYears(sanitized.minYears())
                .educationLevel(sanitized.educationLevel())
                .build();

        jd = jdRepository.save(jd);
        log.info("Saved Job Description: id={}, title='{}', ownerId={}", jd.getId(), jd.getTitle(), currentUser.getId());

        // 4. Chuẩn hóa kỹ năng qua SkillService và lưu vào bảng nối jd_skills
        jdSkillRepository.deleteByJdId(jd.getId());
        List<JdSkill> jdSkills = new ArrayList<>();

        if (sanitized.requiredSkills() != null && !sanitized.requiredSkills().isEmpty()) {
            List<Skill> normalizedReq = skillService.normalizeSkills(sanitized.requiredSkills());
            for (Skill s : normalizedReq) {
                jdSkills.add(JdSkill.builder()
                        .jdId(jd.getId())
                        .skillId(s.getId())
                        .type(SkillRequirementType.REQUIRED)
                        .build());
            }
        }

        if (sanitized.preferredSkills() != null && !sanitized.preferredSkills().isEmpty()) {
            List<Skill> normalizedPref = skillService.normalizeSkills(sanitized.preferredSkills());
            for (Skill s : normalizedPref) {
                boolean alreadyRequired = jdSkills.stream().anyMatch(js -> js.getSkillId().equals(s.getId()));
                if (!alreadyRequired) {
                    jdSkills.add(JdSkill.builder()
                            .jdId(jd.getId())
                            .skillId(s.getId())
                            .type(SkillRequirementType.PREFERRED)
                            .build());
                }
            }
        }

        if (!jdSkills.isEmpty()) {
            jdSkillRepository.saveAll(jdSkills);
            log.info("Persisted {} normalized skills for jdId={}", jdSkills.size(), jd.getId());
        }

        // 5. Index văn bản JD vào VectorStore
        vectorStoreService.saveJobDescription(
                jd.getId(),
                rawText,
                Map.of(
                        "ownerId", currentUser.getId(),
                        "title", jd.getTitle()
                )
        );

        return toJdResponse(jd);
    }

    @Override
    @Transactional(readOnly = true)
    @Cacheable(value = "sample_jds", key = "'all'")
    public List<JdSampleResponse> getSampleJds() {
        List<JobDescription> samplesFromDb = jdRepository.findBySourceType(JdSourceType.SAMPLE);
        if (!samplesFromDb.isEmpty()) {
            // Deduplicate by trimmed title to avoid duplicate sample cards in the UI
            Map<String, JobDescription> distinctByTitle = new java.util.LinkedHashMap<>();
            for (JobDescription jd : samplesFromDb) {
                if (StringUtils.hasText(jd.getTitle())) {
                    distinctByTitle.putIfAbsent(jd.getTitle().trim().toLowerCase(), jd);
                }
            }
            return distinctByTitle.values().stream().map(this::toSampleResponse).toList();
        }

        // Nếu DB chưa có seed mẫu, cung cấp danh sách JD mẫu mặc định chất lượng cao
        return getDefaultSampleJds();
    }

    @Override
    @Transactional(readOnly = true)
    public JdResponse getJobDescription(Long id) {
        JobDescription jd = jdRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.JD_NOT_FOUND, "Job description not found with id: " + id));
        return toJdResponse(jd);
    }

    @Override
    @Transactional(readOnly = true)
    public List<JdResponse> getMyJobDescriptions() {
        User currentUser = securityUtils.getAuthenticatedUser();
        List<JobDescription> list = jdRepository.findByOwnerIdOrderByCreatedAtDesc(currentUser.getId());
        return list.stream().map(this::toJdResponse).toList();
    }

    private JdResponse toJdResponse(JobDescription jd) {
        JdStructuredData parsedData = null;
        if (StringUtils.hasText(jd.getParsedJson())) {
            try {
                parsedData = objectMapper.readValue(jd.getParsedJson(), JdStructuredData.class);
            } catch (JsonProcessingException e) {
                log.warn("Failed to parse parsedJson for JD id: {}", jd.getId(), e);
            }
        }

        return JdResponse.builder()
                .id(jd.getId())
                .ownerId(jd.getOwnerId())
                .title(jd.getTitle())
                .rawText(jd.getRawText())
                .sourceType(jd.getSourceType())
                .minYears(jd.getMinYears())
                .educationLevel(jd.getEducationLevel())
                .parsedData(parsedData)
                .createdAt(jd.getCreatedAt())
                .updatedAt(jd.getUpdatedAt())
                .build();
    }

    private JdSampleResponse toSampleResponse(JobDescription jd) {
        JdStructuredData parsedData = null;
        if (StringUtils.hasText(jd.getParsedJson())) {
            try {
                parsedData = objectMapper.readValue(jd.getParsedJson(), JdStructuredData.class);
            } catch (JsonProcessingException e) {
                log.warn("Failed to parse parsedJson for sample JD id: {}", jd.getId(), e);
            }
        }

        return JdSampleResponse.builder()
                .id(jd.getId())
                .title(jd.getTitle())
                .rawText(jd.getRawText())
                .minYears(jd.getMinYears())
                .educationLevel(jd.getEducationLevel())
                .parsedData(parsedData)
                .build();
    }

    private List<JdSampleResponse> getDefaultSampleJds() {
        List<JdSampleResponse> defaults = new ArrayList<>();

        defaults.add(JdSampleResponse.builder()
                .id(1L)
                .title("Senior Java Backend Engineer")
                .rawText("""
                        Vị trí: Senior Java Backend Engineer
                        Yêu cầu kinh nghiệm: Từ 3 năm kinh nghiệm trở lên với Java và Spring Boot.
                        Kỹ năng bắt buộc: Java, Spring Boot, MySQL, RESTful API, Docker.
                        Kỹ năng ưu tiên: Redis, Kubernetes, Kafka, Microservices architecture.
                        Trình độ học vấn: Cử nhân Công nghệ thông tin hoặc tương đương.
                        Hình thức làm việc: Hybrid tại Hà Nội.
                        """)
                .minYears(3)
                .educationLevel("BACHELOR")
                .parsedData(new JdStructuredData(
                        "Senior Java Backend Engineer",
                        List.of("Java", "Spring Boot", "MySQL", "RESTful API", "Docker"),
                        List.of("Redis", "Kubernetes", "Kafka", "Microservices"),
                        3,
                        "BACHELOR",
                        List.of("Develop core backend services", "Optimize database queries", "Collaborate with cross-functional teams"),
                        "Hanoi",
                        "HYBRID"
                ))
                .build());

        defaults.add(JdSampleResponse.builder()
                .id(2L)
                .title("Frontend React Developer")
                .rawText("""
                        Vị trí: Frontend React Developer
                        Yêu cầu kinh nghiệm: 2+ năm kinh nghiệm phát triển Single Page Applications.
                        Kỹ năng bắt buộc: React, TypeScript, JavaScript (ES6+), HTML5/CSS3, Tailwind CSS.
                        Kỹ năng ưu tiên: Next.js, Redux Toolkit, TanStack Query, Vite.
                        Trình độ học vấn: Cao đẳng / Đại học chuyên ngành liên quan.
                        Hình thức làm việc: Remote.
                        """)
                .minYears(2)
                .educationLevel("COLLEGE")
                .parsedData(new JdStructuredData(
                        "Frontend React Developer",
                        List.of("React", "TypeScript", "JavaScript", "HTML5", "CSS3", "Tailwind CSS"),
                        List.of("Next.js", "Redux", "TanStack Query", "Vite"),
                        2,
                        "COLLEGE",
                        List.of("Build responsive web UI", "Integrate RESTful APIs", "Ensure high frontend performance"),
                        "Vietnam",
                        "REMOTE"
                ))
                .build());

        return defaults;
    }
}
