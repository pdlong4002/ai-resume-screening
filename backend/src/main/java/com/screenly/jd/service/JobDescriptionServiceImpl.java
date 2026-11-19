package com.screenly.jd.service;

import com.screenly.jd.event.JobApplicationStatusChangedEvent;
import com.screenly.jd.event.JobApplicationSubmittedEvent;
import org.springframework.context.ApplicationEventPublisher;
import com.screenly.audit.service.AuditLogService;
import com.screenly.audit.enums.AuditAction;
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
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.util.StringUtils;

import com.screenly.auth.enums.Role;
import com.screenly.resume.entity.Resume;
import com.screenly.screening.repository.ScreeningRepository;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import com.screenly.ai.dto.ResumeStructuredData;
import com.screenly.auth.repository.UserRepository;
import com.screenly.auth.service.AvatarUrls;
import com.screenly.jd.dto.request.JdApplyRequest;
import com.screenly.jd.dto.response.JobApplicationResponse;
import com.screenly.jd.entity.JobApplication;
import com.screenly.jd.enums.JdStatus;
import com.screenly.jd.enums.JobApplicationStatus;
import com.screenly.jd.repository.JobApplicationRepository;
import com.screenly.matching.service.MatchCacheService;
import com.screenly.resume.repository.ResumeRepository;
import java.util.LinkedHashMap;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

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
    private final AuditLogService auditLogService;
    private final ApplicationEventPublisher eventPublisher;
    private final ObjectMapper objectMapper;
    private final MatchCacheService matchCacheService;
    private final ScreeningRepository screeningRepository;
    private final JobApplicationRepository jobApplicationRepository;
    private final ResumeRepository resumeRepository;
    private final UserRepository userRepository;
    private final PlatformTransactionManager transactionManager;

    /*
     * P1b (G07): CỐ Ý không có @Transactional. Gọi LLM mất vài giây; nằm trong transaction thì giữ 1 connection DB
     * (pool 10) suốt thời gian đó. Thứ tự: LLM (ngoài transaction) -> lưu JD + skill (transaction ngắn)
     * -> index vector (ngoài transaction, sau khi commit).
     */
    @Override
    @CacheEvict(value = "sample_jds", allEntries = true, condition = "#request.sampleId != null")
    public JdResponse createJobDescription(JdCreateRequest request) {
        return createJobDescriptionAs(securityUtils.getAuthenticatedUser(), request);
    }

    @Override
    public JdResponse createJobDescriptionAs(User currentUser, JdCreateRequest request) {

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

        // 3-4. Lưu JD + skill trong một transaction ngắn (không có lời gọi AI bên trong)
        JobDescription saved = new TransactionTemplate(transactionManager).execute(status ->
                persistJobDescription(currentUser, title, rawText, sourceType, json, sanitized));

        // 5. Index văn bản JD vào VectorStore (gọi embedding) sau khi đã commit
        vectorStoreService.saveJobDescription(
                saved.getId(),
                rawText,
                Map.of(
                        "ownerId", currentUser.getId(),
                        "title", saved.getTitle()
                )
        );

        return toJdResponse(saved);
    }

    private JobDescription persistJobDescription(User currentUser, String title, String rawText,
                                                 JdSourceType sourceType, String json, JdStructuredData sanitized) {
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
        return jd;
    }

    @Override
    @Transactional(readOnly = true)
    @Cacheable(value = "sample_jds", key = "'all'")
    public List<JdSampleResponse> getSampleJds() {
        List<JobDescription> samplesFromDb = jdRepository.findBySourceType(JdSourceType.SAMPLE);
        if (!samplesFromDb.isEmpty()) {
            // Deduplicate by trimmed title to avoid duplicate sample cards in the UI
            Map<String, JobDescription> distinctByTitle = new LinkedHashMap<>();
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
    public boolean hasApplicationWithResume(Long jdId, Long resumeId) {
        if (jdId == null || resumeId == null) {
            return false;
        }
        return jobApplicationRepository.existsByJdIdAndResumeId(jdId, resumeId);
    }

    @Override
    @Transactional(readOnly = true)
    public List<JobDescription> getJobDescriptionsForIndexing(int page, int size) {
        return jdRepository.findAll(PageRequest.of(page, size, Sort.by("id"))).getContent();
    }

    @Override
    @Transactional(readOnly = true)
    public long countJobDescriptions() {
        return jdRepository.count();
    }

    @Override
    @Transactional(readOnly = true)
    public Map<Long, String> getTitles(Collection<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return Map.of();
        }
        return jdRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(JobDescription::getId, JobDescription::getTitle, (a, b) -> a));
    }

    @Override
    @Transactional(readOnly = true)
    public JdResponse getJobDescription(Long id) {
        JobDescription jd = jdRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.JD_NOT_FOUND, "Job description not found with id: " + id));

        User currentUser = securityUtils.getAuthenticatedUser();
        if (!canView(currentUser, jd)) {
            log.warn("Access denied for viewing JD {}: requested by user {}", id, currentUser.getId());
            throw new AppException(ErrorCode.UNAUTHORIZED, "You are not authorized to view this job description");
        }
        return toJdResponse(jd);
    }

    @Override
    @Transactional(readOnly = true)
    public boolean hasApplicationWithResumeToOwner(Long resumeId, Long jdOwnerId) {
        if (resumeId == null || jdOwnerId == null) {
            return false;
        }
        return jobApplicationRepository.existsByResumeIdAndJdOwnerId(resumeId, jdOwnerId);
    }

    /**
     * Quy tắc xem một JD (F15):
     * <ul>
     *   <li>ADMIN, chủ JD, hoặc JD mẫu (SAMPLE): được xem.</li>
     *   <li>Tin tuyển dụng đã đăng (chủ JD là RECRUITER/ADMIN và JD chưa CLOSED): ai cũng xem được.</li>
     *   <li>User đã apply vào JD, hoặc recruiter có screening dùng JD này: được xem (kể cả khi JD đã CLOSED).</li>
     *   <li>Còn lại (ví dụ JD candidate tự dán để match): chỉ chủ JD xem được.</li>
     * </ul>
     */
    private boolean canView(User user, JobDescription jd) {
        if (user.getRole() == Role.ADMIN
                || Objects.equals(jd.getOwnerId(), user.getId())
                || jd.getSourceType() == JdSourceType.SAMPLE) {
            return true;
        }
        if (jd.getStatus() != JdStatus.CLOSED && isPublishedByRecruiter(jd)) {
            return true;
        }
        return jobApplicationRepository.existsByJdIdAndCandidateId(jd.getId(), user.getId())
                || screeningRepository.existsByJdIdAndRecruiterId(jd.getId(), user.getId());
    }

    /** JD là tin tuyển dụng thật (do recruiter/admin tạo), không phải JD riêng candidate dán vào để match. */
    private boolean isPublishedByRecruiter(JobDescription jd) {
        return userRepository.findById(jd.getOwnerId())
                .map(owner -> owner.getRole() == Role.RECRUITER || owner.getRole() == Role.ADMIN)
                .orElse(false);
    }

    @Override
    @Transactional(readOnly = true)
    public List<JdResponse> getMyJobDescriptions() {
        User currentUser = securityUtils.getAuthenticatedUser();
        List<JobDescription> list = jdRepository.findByOwnerIdOrderByCreatedAtDesc(currentUser.getId());
        return list.stream().map(this::toJdResponse).toList();
    }

    @Override
    @Transactional
    public void deleteJobDescription(Long id) {
        JobDescription jd = jdRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.JD_NOT_FOUND, "Job description not found with id: " + id));

        User currentUser = securityUtils.getAuthenticatedUser();
        if (!jd.getOwnerId().equals(currentUser.getId()) && currentUser.getRole() != Role.ADMIN) {
            log.warn("Access denied for JD {}: requested by user {}", id, currentUser.getId());
            throw new AppException(ErrorCode.UNAUTHORIZED);
        }

        // Kiểm tra xem JD có đang được dùng trong đợt screening nào không
        if (screeningRepository.existsByJdId(id)) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Không thể xóa bản mô tả công việc (JD) này vì đang được liên kết với một hoặc nhiều đợt lọc hồ sơ.");
        }

        // 1. Xóa vector trong VectorStore
        vectorStoreService.deleteJobDescription(id);

        // 2. Xóa các kỹ năng jd_skills liên quan
        jdSkillRepository.deleteByJdId(id);

        // 3. Xóa bản ghi trong DB
        jdRepository.delete(jd);
        auditLogService.record(AuditAction.JD_DELETED, "JOB_DESCRIPTION", jd.getId(), Map.of("ownerId", jd.getOwnerId()));
        log.info("Deleted Job Description successfully: id={}", id);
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

        long applicationsCount = 0;
        Boolean hasApplied = null;
        try {
            applicationsCount = jobApplicationRepository.countByJdId(jd.getId());
            User currentUser = securityUtils.getAuthenticatedUser();
            if (currentUser != null) {
                hasApplied = jobApplicationRepository.existsByJdIdAndCandidateId(jd.getId(), currentUser.getId());
            }
        } catch (Exception ignored) {}

        return JdResponse.builder()
                .id(jd.getId())
                .ownerId(jd.getOwnerId())
                .title(jd.getTitle())
                .rawText(jd.getRawText())
                .sourceType(jd.getSourceType())
                .minYears(jd.getMinYears())
                .educationLevel(jd.getEducationLevel())
                .status(jd.getStatus())
                .applicationsCount(applicationsCount)
                .hasApplied(hasApplied)
                .parsedData(parsedData)
                .createdAt(jd.getCreatedAt())
                .updatedAt(jd.getUpdatedAt())
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public List<JdResponse> getExploreJobs(String keyword) {
        List<JobDescription> allJds = jdRepository.findAllByOrderByCreatedAtDesc();

        // Chỉ liệt kê tin do RECRUITER/ADMIN đăng (và JD mẫu); JD candidate tự dán để match là dữ liệu riêng (F15)
        Set<Long> ownerIds = allJds.stream()
                .map(JobDescription::getOwnerId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Set<Long> recruiterOwnerIds = userRepository.findAllById(ownerIds).stream()
                .filter(u -> u.getRole() == Role.RECRUITER || u.getRole() == Role.ADMIN)
                .map(User::getId)
                .collect(Collectors.toSet());

        List<JobDescription> openJds = allJds.stream()
                .filter(jd -> jd.getStatus() != JdStatus.CLOSED)
                .filter(jd -> jd.getSourceType() == JdSourceType.SAMPLE || recruiterOwnerIds.contains(jd.getOwnerId()))
                .toList();

        if (StringUtils.hasText(keyword)) {
            String lowerKw = keyword.trim().toLowerCase();
            openJds = openJds.stream()
                    .filter(jd -> (jd.getTitle() != null && jd.getTitle().toLowerCase().contains(lowerKw))
                            || (jd.getRawText() != null && jd.getRawText().toLowerCase().contains(lowerKw))
                            || (jd.getParsedJson() != null && jd.getParsedJson().toLowerCase().contains(lowerKw)))
                    .toList();
        }

        return openJds.stream().map(this::toJdResponse).toList();
    }

    @Override
    @Transactional
    public JdResponse updateJdStatus(Long id, JdStatus status) {
        JobDescription jd = jdRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.JD_NOT_FOUND, "Job description not found with id: " + id));

        User currentUser = securityUtils.getAuthenticatedUser();
        if (!jd.getOwnerId().equals(currentUser.getId()) && currentUser.getRole() != Role.ADMIN) {
            throw new AppException(ErrorCode.UNAUTHORIZED, "Bạn không có quyền cập nhật trạng thái tin tuyển dụng này.");
        }

        JdStatus previousStatus = jd.getStatus();
        jd.setStatus(status != null ? status : JdStatus.OPEN);
        JobDescription saved = jdRepository.save(jd);
        auditLogService.record(AuditAction.JD_STATUS_CHANGED, "JOB_DESCRIPTION", id,
                Map.of("from", String.valueOf(previousStatus), "to", saved.getStatus().name()));
        log.info("Updated JD id={} status to {}", id, jd.getStatus());
        return toJdResponse(saved);
    }

    @Override
    @Transactional
    public JobApplicationResponse applyToJob(Long jdId, JdApplyRequest request) {
        JobDescription jd = jdRepository.findById(jdId)
                .orElseThrow(() -> new AppException(ErrorCode.JD_NOT_FOUND, "Job description not found with id: " + jdId));

        if (jd.getStatus() == JdStatus.CLOSED) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Vị trí tuyển dụng này đã đóng nhận hồ sơ.");
        }

        User currentUser = securityUtils.getAuthenticatedUser();

        if (jobApplicationRepository.existsByJdIdAndCandidateId(jdId, currentUser.getId())) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Bạn đã nộp hồ sơ ứng tuyển vào vị trí này rồi.");
        }

        Resume resume = resumeRepository.findById(request.getResumeId())
                .orElseThrow(() -> new AppException(ErrorCode.RESUME_NOT_FOUND, "Hồ sơ CV không tồn tại."));

        if (!resume.getOwnerId().equals(currentUser.getId()) && currentUser.getRole() != Role.ADMIN) {
            throw new AppException(ErrorCode.UNAUTHORIZED, "Bạn không có quyền sử dụng hồ sơ CV này.");
        }

        JobApplication application = JobApplication.builder()
                .jdId(jdId)
                .candidateId(currentUser.getId())
                .resumeId(resume.getId())
                .note(request.getNote())
                .status(JobApplicationStatus.APPLIED)
                .build();

        application = jobApplicationRepository.save(application);
        log.info("Candidate id={} applied to JD id={} with resume id={}", currentUser.getId(), jdId, resume.getId());
        // N8: module matching tạo Fit Report (match) sau khi commit, chạy nền
        eventPublisher.publishEvent(new JobApplicationSubmittedEvent(application.getId(), resume.getId(), jdId));

        return toJobApplicationResponse(application, jd, currentUser, resume);
    }

    @Override
    @Transactional(readOnly = true)
    public List<JobApplicationResponse> getJdApplications(Long jdId) {
        JobDescription jd = jdRepository.findById(jdId)
                .orElseThrow(() -> new AppException(ErrorCode.JD_NOT_FOUND, "Job description not found with id: " + jdId));

        User currentUser = securityUtils.getAuthenticatedUser();
        if (!jd.getOwnerId().equals(currentUser.getId()) && currentUser.getRole() != Role.ADMIN) {
            throw new AppException(ErrorCode.UNAUTHORIZED, "Bạn không có quyền xem danh sách ứng viên của tin tuyển dụng này.");
        }

        List<JobApplication> applications = jobApplicationRepository.findByJdIdOrderByCreatedAtDesc(jdId);
        return applications.stream().map(app -> {
            User candidate = userRepository.findById(app.getCandidateId()).orElse(null);
            Resume resume = resumeRepository.findById(app.getResumeId()).orElse(null);
            return toJobApplicationResponse(app, jd, candidate, resume);
        }).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<JobApplicationResponse> getMyApplications() {
        User currentUser = securityUtils.getAuthenticatedUser();
        List<JobApplication> applications = jobApplicationRepository.findByCandidateIdOrderByCreatedAtDesc(currentUser.getId());
        return applications.stream().map(app -> {
            JobDescription jd = jdRepository.findById(app.getJdId()).orElse(null);
            Resume resume = resumeRepository.findById(app.getResumeId()).orElse(null);
            return toJobApplicationResponse(app, jd, currentUser, resume);
        }).toList();
    }

    @Override
    @Transactional
    public void deleteJobApplication(Long applicationId) {
        JobApplication app = jobApplicationRepository.findById(applicationId)
                .orElseThrow(() -> new AppException(ErrorCode.APPLICATION_NOT_FOUND, "Không tìm thấy hồ sơ ứng tuyển với id: " + applicationId));

        User currentUser = securityUtils.getAuthenticatedUser();
        JobDescription jd = jdRepository.findById(app.getJdId()).orElse(null);

        boolean isCandidate = Objects.equals(app.getCandidateId(), currentUser.getId());
        boolean isJdOwner = jd != null && Objects.equals(jd.getOwnerId(), currentUser.getId());
        boolean isAdmin = currentUser.getRole() == Role.ADMIN;

        if (!isCandidate && !isJdOwner && !isAdmin) {
            log.warn("Access denied for deleting application id={}: requested by user id={}", applicationId, currentUser.getId());
            throw new AppException(ErrorCode.UNAUTHORIZED, "Bạn không có quyền xóa hồ sơ ứng tuyển này.");
        }

        jobApplicationRepository.delete(app);
        log.info("Deleted job application id={} for jd id={} by user id={}", applicationId, app.getJdId(), currentUser.getId());
    }

    @Override
    @Transactional
    public JobApplicationResponse updateApplicationStatus(Long applicationId, JobApplicationStatus status) {
        JobApplication app = jobApplicationRepository.findById(applicationId)
                .orElseThrow(() -> new AppException(ErrorCode.APPLICATION_NOT_FOUND, "Không tìm thấy hồ sơ ứng tuyển với id: " + applicationId));
        JobDescription jd = jdRepository.findById(app.getJdId())
                .orElseThrow(() -> new AppException(ErrorCode.JD_NOT_FOUND, "Job description not found with id: " + app.getJdId()));

        // Chỉ bên tuyển dụng đổi trạng thái; ứng viên chỉ xem (và rút hồ sơ bằng API xóa)
        User currentUser = securityUtils.getAuthenticatedUser();
        if (!Objects.equals(jd.getOwnerId(), currentUser.getId()) && currentUser.getRole() != Role.ADMIN) {
            throw new AppException(ErrorCode.UNAUTHORIZED, "Bạn không có quyền đổi trạng thái hồ sơ ứng tuyển này.");
        }

        JobApplicationStatus previous = app.getStatus();
        if (previous != status) {
            app.setStatus(status);
            jobApplicationRepository.save(app);
            auditLogService.record(AuditAction.APPLICATION_STATUS_CHANGED, "JOB_APPLICATION", app.getId(),
                    Map.of("jdId", jd.getId(), "from", String.valueOf(previous), "to", status.name()));
            eventPublisher.publishEvent(new JobApplicationStatusChangedEvent(
                    app.getId(), app.getCandidateId(), jd.getId(), jd.getTitle(), previous, status));
            log.info("Job application id={} status {} -> {} by user id={}", app.getId(), previous, status, currentUser.getId());
        }

        User candidate = userRepository.findById(app.getCandidateId()).orElse(null);
        Resume resume = resumeRepository.findById(app.getResumeId()).orElse(null);
        return toJobApplicationResponse(app, jd, candidate, resume);
    }

    private JobApplicationResponse toJobApplicationResponse(
            JobApplication app,
            JobDescription jd,
            User candidate,
            Resume resume) {

        String candidateName = candidate != null ? candidate.getFullName() : "N/A";
        String candidateEmail = candidate != null ? candidate.getEmail() : "N/A";
        String jdTitle = jd != null ? jd.getTitle() : "N/A";
        String resumeFilename = resume != null ? resume.getOriginalFilename() : "N/A";

        Integer expYears = null;
        String eduLevel = null;
        List<String> skillsList = new ArrayList<>();

        if (resume != null && StringUtils.hasText(resume.getParsedJson())) {
            try {
                ResumeStructuredData parsedResume = objectMapper.readValue(
                        resume.getParsedJson(), ResumeStructuredData.class);
                if (parsedResume != null) {
                    if (parsedResume.totalYearsExperience() != null) {
                        expYears = parsedResume.totalYearsExperience().intValue();
                    }
                    eduLevel = parsedResume.highestEducationLevel();
                    if (parsedResume.skills() != null) {
                        if (parsedResume.skills().languages() != null) skillsList.addAll(parsedResume.skills().languages());
                        if (parsedResume.skills().frameworks() != null) skillsList.addAll(parsedResume.skills().frameworks());
                        if (parsedResume.skills().databases() != null) skillsList.addAll(parsedResume.skills().databases());
                        if (parsedResume.skills().cloud() != null) skillsList.addAll(parsedResume.skills().cloud());
                        if (parsedResume.skills().tools() != null) skillsList.addAll(parsedResume.skills().tools());
                    }
                    if (candidateName.equals("N/A") && StringUtils.hasText(parsedResume.fullName())) {
                        candidateName = parsedResume.fullName();
                    }
                }
            } catch (Exception e) {
                log.warn("Failed to parse resume JSON for application id={}", app.getId(), e);
            }
        }

        return JobApplicationResponse.builder()
                .id(app.getId())
                .jdId(app.getJdId())
                .jdTitle(jdTitle)
                .candidateId(app.getCandidateId())
                .candidateName(candidateName)
                .candidateEmail(candidateEmail)
                .candidateAvatarUrl(AvatarUrls.forRecruiter(candidate, false))
                .resumeId(app.getResumeId())
                .resumeFilename(resumeFilename)
                .resumeExperienceYears(expYears)
                .resumeEducationLevel(eduLevel)
                .resumeSkills(skillsList)
                .note(app.getNote())
                .status(app.getStatus())
                .createdAt(app.getCreatedAt())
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
