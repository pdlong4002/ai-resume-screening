package com.screenly.jd.service;

import com.screenly.jd.repository.OfferRepository;
import com.screenly.jd.repository.SavedJobRepository;
import com.screenly.jd.entity.SavedJob;
import com.screenly.jd.enums.RejectionReason;
import com.screenly.jd.enums.OfferStatus;
import com.screenly.jd.dto.response.JobClosePreview;
import com.screenly.jd.dto.JdWeights;
import com.screenly.jd.dto.JdPostingDetails;
import com.screenly.jd.dto.request.JdUpdateRequest;
import java.time.LocalDate;
import java.time.ZoneId;
import com.screenly.jd.enums.ApplicationSource;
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
import com.screenly.screening.service.ScreeningLookupService;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import com.screenly.auth.service.UserLookupService;
import com.screenly.jd.dto.request.JdApplyRequest;
import com.screenly.jd.dto.response.JobApplicationResponse;
import com.screenly.jd.entity.JobApplication;
import com.screenly.jd.enums.JdStatus;
import com.screenly.jd.enums.JobApplicationStatus;
import com.screenly.jd.repository.JobApplicationRepository;
import com.screenly.matching.service.MatchCacheService;
import com.screenly.resume.service.ResumeLookupService;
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
    private final ScreeningLookupService screeningLookupService;
    private final JobApplicationRepository jobApplicationRepository;
    private final ResumeLookupService resumeLookupService;
    private final UserLookupService userLookupService;
    private final PlatformTransactionManager transactionManager;
    private final ApplicationPipelineService pipelineService;
    private final OfferRepository offerRepository;
    private final JobApplicationMapper applicationMapper;
    private final SavedJobRepository savedJobRepository;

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
        validatePosting(request.getPosting(), null); // trước khi gọi AI: dữ liệu sai thì không tốn lượt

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
                persistJobDescription(currentUser, title, rawText, sourceType, json, sanitized, request.getPosting()));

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
                                                 JdSourceType sourceType, String json, JdStructuredData sanitized,
                                                 JdPostingDetails posting) {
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
        applyPosting(jd, posting);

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
                || screeningLookupService.existsByJdIdAndRecruiterId(jd.getId(), user.getId());
    }

    /** JD là tin tuyển dụng thật (do recruiter/admin tạo), không phải JD riêng candidate dán vào để match. */
    private boolean isPublishedByRecruiter(JobDescription jd) {
        return userLookupService.findById(jd.getOwnerId())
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
        if (screeningLookupService.existsByJdId(id)) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Không thể xóa bản mô tả công việc (JD) này vì đang được liên kết với một hoặc nhiều đợt lọc hồ sơ.");
        }

        // 1. Xóa vector trong VectorStore
        vectorStoreService.deleteJobDescription(id);

        // 2. Xóa các kỹ năng jd_skills liên quan + tin đã được lưu (N39)
        jdSkillRepository.deleteByJdId(id);
        savedJobRepository.deleteByJdId(id);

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

        Long applicationsCount = null;
        Boolean hasApplied = null;
        try {
            User currentUser = securityUtils.getAuthenticatedUser();
            // Số ứng viên chỉ chủ tin / ADMIN thấy (recruiter khác và ứng viên nhận null)
            if (currentUser != null && (currentUser.getRole() == Role.ADMIN || Objects.equals(currentUser.getId(), jd.getOwnerId()))) {
                applicationsCount = jobApplicationRepository.countByJdId(jd.getId());
            }
            if (currentUser != null) {
                // N35: đơn đã tự rút thì coi như chưa ứng tuyển (được nộp lại)
                hasApplied = jobApplicationRepository.findByJdIdAndCandidateId(jd.getId(), currentUser.getId())
                        .filter(a -> !isWithdrawn(a)).isPresent();
            }
        } catch (Exception ignored) {}

        return JdResponse.builder()
                .id(jd.getId())
                .ownerId(jd.getOwnerId())
                .title(jd.getTitle())
                .rawText(jd.getRawText())
                .sourceType(jd.getSourceType())
                .minYears(jd.getMinYears())
                .weights(weightsOf(jd))
                .headcount(jd.getHeadcount())
                .posting(postingOf(jd))
                .expired(jd.isExpired())
                .companyName(StringUtils.hasText(jd.getCompanyName()) ? jd.getCompanyName()
                        : userLookupService.findById(jd.getOwnerId()).map(User::getCompany).filter(StringUtils::hasText).orElse(null))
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
        Set<Long> recruiterOwnerIds = userLookupService.findAllById(ownerIds).stream()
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
    @Transactional(readOnly = true)
    public JobClosePreview getClosePreview(Long id) {
        JobDescription jd = findOwnedJd(id);
        List<JobApplication> apps = jobApplicationRepository.findByJdIdOrderByCreatedAtDesc(jd.getId());
        Instant now = Instant.now();
        int active = 0, interviews = 0, hired = 0;
        for (JobApplication a : apps) {
            if (a.getStatus() == JobApplicationStatus.HIRED) {
                hired++;
            } else if (a.getStatus() != JobApplicationStatus.REJECTED) {
                active++;
                if (a.getStatus() == JobApplicationStatus.INTERVIEW && a.getInterviewAt() != null && a.getInterviewAt().isAfter(now)) {
                    interviews++;
                }
            }
        }
        List<Long> ids = apps.stream().map(JobApplication::getId).toList();
        int offers = ids.isEmpty() ? 0 : (int) offerRepository.findByApplicationIdInOrderByCreatedAtDescIdDesc(ids).stream()
                .filter(o -> o.getStatus() == OfferStatus.SENT && (o.getExpiresAt() == null || o.getExpiresAt().isAfter(now)))
                .count();
        return new JobClosePreview(active, offers, interviews, hired);
    }

    @Override
    @Transactional
    public JdResponse closeJob(Long id, boolean rejectRemaining) {
        JobDescription jd = findOwnedJd(id);
        User actor = securityUtils.getAuthenticatedUser();
        if (rejectRemaining) {
            int rejected = 0;
            for (JobApplication a : jobApplicationRepository.findByJdIdOrderByCreatedAtDesc(jd.getId())) {
                if (a.getStatus() != JobApplicationStatus.HIRED && a.getStatus() != JobApplicationStatus.REJECTED) {
                    // transition: ghi lịch sử, rút offer đang chờ, báo ứng viên (F27: lần đầu bị loại)
                    pipelineService.transition(a, jd, JobApplicationStatus.REJECTED, RejectionReason.JOB_CLOSED, actor.getId(), true);
                    rejected++;
                }
            }
            log.info("Closing JD id={}: rejected {} remaining candidate(s)", id, rejected);
        }
        return updateJdStatus(id, JdStatus.CLOSED);
    }

    @Override
    @Transactional
    public JdResponse updateHeadcount(Long id, Integer headcount) {
        JobDescription jd = findOwnedJd(id);
        if (headcount != null && (headcount < 1 || headcount > 999)) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Số người cần tuyển phải từ 1 đến 999.");
        }
        jd.setHeadcount(headcount);
        return toJdResponse(jdRepository.save(jd));
    }

    @Override
    @Transactional
    public JdResponse updateJobDescription(Long id, JdUpdateRequest request) {
        JobDescription jd = findOwnedJd(id);
        validatePosting(request.posting(), jd.getApplicationDeadline());
        jd.setTitle(request.title().trim());
        applyPosting(jd, request.posting());
        log.info("Updated posting details of JD id={}", id);
        return toJdResponse(jdRepository.save(jd));
    }

    /** N36: hôm nay theo giờ VN (hạn nộp là ngày, tính cả ngày đó). */
    static LocalDate today() {
        return LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));
    }

    /**
     * N36: kiểm tra chéo các trường tin (từng trường đã có @Valid). Hạn nộp mới không được ở quá khứ; giữ nguyên hạn cũ
     * (đã qua) thì vẫn sửa được các trường khác.
     */
    static void validatePosting(JdPostingDetails p, LocalDate previousDeadline) {
        if (p == null) {
            return;
        }
        if (p.salaryMin() != null && p.salaryMax() != null && p.salaryMin() > p.salaryMax()) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Lương tối thiểu không được lớn hơn lương tối đa.");
        }
        LocalDate deadline = p.applicationDeadline();
        if (deadline != null && !deadline.equals(previousDeadline) && deadline.isBefore(today())) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Hạn nộp hồ sơ không được ở quá khứ.");
        }
        if (p.headcount() != null && (p.headcount() < 1 || p.headcount() > 999)) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Số người cần tuyển phải từ 1 đến 999.");
        }
    }

    private static void applyPosting(JobDescription jd, JdPostingDetails p) {
        if (p == null) {
            return;
        }
        jd.setCompanyName(StringUtils.hasText(p.companyName()) ? p.companyName().trim() : null);
        jd.setLocation(StringUtils.hasText(p.location()) ? p.location().trim() : null);
        jd.setWorkMode(p.workMode());
        jd.setEmploymentType(p.employmentType());
        jd.setJobLevel(p.jobLevel());
        jd.setSalaryMin(p.salaryMin());
        jd.setSalaryMax(p.salaryMax());
        jd.setApplicationDeadline(p.applicationDeadline());
        jd.setHeadcount(p.headcount());
    }

    private static JdPostingDetails postingOf(JobDescription jd) {
        return new JdPostingDetails(jd.getCompanyName(), jd.getLocation(), jd.getWorkMode(), jd.getEmploymentType(),
                jd.getJobLevel(), jd.getSalaryMin(), jd.getSalaryMax(), jd.getApplicationDeadline(), jd.getHeadcount());
    }

    @Override
    @Transactional(readOnly = true)
    public List<JdResponse> getSavedJobs() {
        User user = securityUtils.getAuthenticatedUser();
        List<Long> ids = savedJobRepository.findByUserIdOrderByCreatedAtDesc(user.getId()).stream().map(SavedJob::getJdId).toList();
        Map<Long, JobDescription> byId = jdRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(JobDescription::getId, jd -> jd));
        // Tin đã đóng / hết hạn vẫn trả về (FE ghi rõ), giữ thứ tự lưu mới nhất trước
        return ids.stream().map(byId::get).filter(Objects::nonNull).map(this::toJdResponse).toList();
    }

    @Override
    @Transactional
    public void saveJob(Long id) {
        JobDescription jd = jdRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.JD_NOT_FOUND, "Job description not found with id: " + id));
        User user = securityUtils.getAuthenticatedUser();
        if (!canView(user, jd)) {
            throw new AppException(ErrorCode.UNAUTHORIZED, "You are not authorized to view this job description");
        }
        if (!savedJobRepository.existsByUserIdAndJdId(user.getId(), id)) {
            savedJobRepository.save(SavedJob.builder().userId(user.getId()).jdId(id).build());
        }
    }

    @Override
    @Transactional
    public void unsaveJob(Long id) {
        savedJobRepository.deleteByUserIdAndJdId(securityUtils.getAuthenticatedUser().getId(), id);
    }

    private JobDescription findOwnedJd(Long id) {
        JobDescription jd = jdRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.JD_NOT_FOUND, "Job description not found with id: " + id));
        User currentUser = securityUtils.getAuthenticatedUser();
        if (!jd.getOwnerId().equals(currentUser.getId()) && currentUser.getRole() != Role.ADMIN) {
            throw new AppException(ErrorCode.UNAUTHORIZED, "Bạn không có quyền với tin tuyển dụng này.");
        }
        return jd;
    }

    @Override
    @Transactional
    public JdResponse updateJdWeights(Long id, JdWeights weights) {
        JobDescription jd = jdRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.JD_NOT_FOUND, "Job description not found with id: " + id));
        User currentUser = securityUtils.getAuthenticatedUser();
        if (!jd.getOwnerId().equals(currentUser.getId()) && currentUser.getRole() != Role.ADMIN) {
            throw new AppException(ErrorCode.UNAUTHORIZED, "Bạn không có quyền chỉnh trọng số của tin tuyển dụng này.");
        }
        if (weights != null && weights.total() != 100) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Tổng trọng số phải bằng 100%.");
        }
        jd.setWeightSkill(weights != null ? weights.skill() : null);
        jd.setWeightSemantic(weights != null ? weights.semantic() : null);
        jd.setWeightExperience(weights != null ? weights.experience() : null);
        jd.setWeightEducation(weights != null ? weights.education() : null);
        JobDescription saved = jdRepository.save(jd);
        log.info("Updated scoring weights of JD id={} (custom={})", id, weights != null);
        return toJdResponse(saved);
    }

    /** N3: trọng số riêng nếu đủ cả 4 cột, ngược lại null (mặc định cấu hình). */
    static JdWeights weightsOf(JobDescription jd) {
        if (jd.getWeightSkill() == null || jd.getWeightSemantic() == null
                || jd.getWeightExperience() == null || jd.getWeightEducation() == null) {
            return null;
        }
        return new JdWeights(jd.getWeightSkill(), jd.getWeightSemantic(), jd.getWeightExperience(), jd.getWeightEducation());
    }

    @Override
    @Transactional
    public JobApplicationResponse applyToJob(Long jdId, JdApplyRequest request) {
        JobDescription jd = jdRepository.findById(jdId)
                .orElseThrow(() -> new AppException(ErrorCode.JD_NOT_FOUND, "Job description not found with id: " + jdId));

        if (jd.getStatus() == JdStatus.CLOSED) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Vị trí tuyển dụng này đã đóng nhận hồ sơ.");
        }
        if (jd.isExpired()) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Tin tuyển dụng này đã hết hạn nhận hồ sơ.");
        }

        User currentUser = securityUtils.getAuthenticatedUser();

        Resume resume = resumeLookupService.findById(request.getResumeId())
                .orElseThrow(() -> new AppException(ErrorCode.RESUME_NOT_FOUND, "Hồ sơ CV không tồn tại."));

        if (!resume.getOwnerId().equals(currentUser.getId()) && currentUser.getRole() != Role.ADMIN) {
            throw new AppException(ErrorCode.UNAUTHORIZED, "Bạn không có quyền sử dụng hồ sơ CV này.");
        }

        JobApplication previous = jobApplicationRepository.findByJdIdAndCandidateId(jdId, currentUser.getId()).orElse(null);
        if (previous != null) {
            if (!isWithdrawn(previous)) {
                throw new AppException(ErrorCode.INVALID_INPUT, "Bạn đã nộp hồ sơ ứng tuyển vào vị trí này rồi.");
            }
            // N35: ứng viên từng tự rút đơn thì nộp lại được: dùng lại thẻ cũ (giữ lịch sử), về bước Mới ứng tuyển
            JobApplication sameCv = jobApplicationRepository.findByJdIdAndResumeId(jdId, resume.getId()).orElse(null);
            if (sameCv != null && !sameCv.getId().equals(previous.getId())) {
                throw new AppException(ErrorCode.INVALID_INPUT, "CV này đã có trong quy trình tuyển dụng của tin.");
            }
            previous.setResumeId(resume.getId());
            previous.setNote(request.getNote());
            jobApplicationRepository.save(previous);
            pipelineService.transition(previous, jd, JobApplicationStatus.APPLIED, null, currentUser.getId(), false);
            log.info("Candidate id={} re-applied to JD id={} after withdrawing (card id={})", currentUser.getId(), jdId, previous.getId());
            eventPublisher.publishEvent(new JobApplicationSubmittedEvent(previous.getId(), resume.getId(), jdId));
            return applicationMapper.toResponse(previous, JobApplicationMapper.View.CANDIDATE);
        }

        // N18: CV này có thể đã là một thẻ do recruiter thêm từ Kho ứng viên / phiên lọc (chưa gắn ứng viên).
        // Một CV chỉ có một thẻ mỗi tin, nên gắn ứng viên vào thẻ đó thay vì tạo dòng mới.
        JobApplication application = jobApplicationRepository.findByJdIdAndResumeId(jdId, resume.getId()).orElse(null);
        if (application != null) {
            if (application.getCandidateId() != null) {
                throw new AppException(ErrorCode.INVALID_INPUT, "Bạn đã nộp hồ sơ ứng tuyển vào vị trí này rồi.");
            }
            application.setCandidateId(currentUser.getId());
            application.setNote(request.getNote());
            jobApplicationRepository.save(application);
            if (application.getStatus() == JobApplicationStatus.REJECTED) {
                // Từng bị loại khi chỉ là CV trong kho: ứng viên chủ động nộp thì vào lại bước đầu
                pipelineService.transition(application, jd, JobApplicationStatus.APPLIED, null, currentUser.getId(), false);
            }
            log.info("Candidate id={} applied to JD id={} with resume id={} (attached to existing card id={})",
                    currentUser.getId(), jdId, resume.getId(), application.getId());
        } else {
            application = jobApplicationRepository.save(JobApplication.builder()
                    .jdId(jdId)
                    .candidateId(currentUser.getId())
                    .resumeId(resume.getId())
                    .note(request.getNote())
                    .status(JobApplicationStatus.APPLIED)
                    .source(ApplicationSource.APPLICATION)
                    .build());
            pipelineService.recordCreated(application, currentUser.getId());
            log.info("Candidate id={} applied to JD id={} with resume id={}", currentUser.getId(), jdId, resume.getId());
        }
        // N8: module matching tạo Fit Report (match) sau khi commit, chạy nền
        eventPublisher.publishEvent(new JobApplicationSubmittedEvent(application.getId(), resume.getId(), jdId));

        return applicationMapper.toResponse(application, JobApplicationMapper.View.CANDIDATE);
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

        return applicationMapper.toResponses(jobApplicationRepository.findByJdIdOrderByCreatedAtDesc(jdId),
                JobApplicationMapper.View.RECRUITER);
    }

    @Override
    @Transactional(readOnly = true)
    public List<JobApplicationResponse> getMyApplications() {
        User currentUser = securityUtils.getAuthenticatedUser();
        return applicationMapper.toResponses(
                jobApplicationRepository.findByCandidateIdOrderByCreatedAtDesc(currentUser.getId()),
                JobApplicationMapper.View.CANDIDATE);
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

    /** N35: đơn ứng viên tự rút (Đã loại, lý do WITHDRAWN). */
    private static boolean isWithdrawn(JobApplication a) {
        return a.getStatus() == JobApplicationStatus.REJECTED && a.getRejectionReason() == RejectionReason.WITHDRAWN;
    }
}
