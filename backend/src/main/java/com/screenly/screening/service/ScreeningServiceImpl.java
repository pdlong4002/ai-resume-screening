package com.screenly.screening.service;

import com.screenly.jd.service.JdLookupService;
import com.screenly.screening.dto.response.ScreeningStatsResponse;
import com.screenly.auth.service.AvatarUrls;
import com.screenly.auth.service.UserLookupService;
import com.screenly.audit.service.AuditLogService;
import com.screenly.audit.enums.AuditAction;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.opencsv.CSVWriter;
import com.screenly.ai.dto.MatchExplanationDto;
import com.screenly.ai.dto.ResumeStructuredData;
import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.common.dto.PageResponse;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.common.utils.FindAuthenticatedUser;
import com.screenly.jd.dto.request.JdCreateRequest;
import com.screenly.jd.dto.response.JdResponse;
import com.screenly.jd.dto.response.AddToPipelineResult;
import com.screenly.jd.entity.JdSkill;
import com.screenly.jd.entity.JobApplication;
import com.screenly.jd.enums.ApplicationSource;
import com.screenly.jd.enums.JobApplicationStatus;
import com.screenly.jd.service.ApplicationPipelineService;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.enums.SkillRequirementType;
import com.screenly.jd.service.JobDescriptionService;
import com.screenly.matching.dto.response.MatchBreakdownDto;
import com.screenly.matching.dto.response.PartialMatch;
import com.screenly.matching.dto.response.ScoreBreakdown;
import com.screenly.matching.entity.MatchResult;
import com.screenly.matching.service.MatchLookupService;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.resume.service.ResumeLookupService;
import com.screenly.screening.dto.request.CreateScreeningRequest;
import com.screenly.screening.dto.request.UpdateScreeningItemRequest;
import com.screenly.screening.dto.response.BatchResumeItemDto;
import com.screenly.screening.dto.response.BatchUploadResponse;
import com.screenly.screening.dto.response.ScreeningCompareResponse;
import com.screenly.screening.dto.response.ScreeningItemResponse;
import com.screenly.screening.dto.response.ScreeningResponse;
import com.screenly.screening.entity.Screening;
import com.screenly.screening.entity.ScreeningItem;
import com.screenly.screening.enums.ScreeningDecision;
import com.screenly.screening.enums.ScreeningStatus;
import com.screenly.screening.repository.ScreeningItemRepository;
import com.screenly.screening.repository.ScreeningRepository;
import com.screenly.skill.entity.Skill;
import com.screenly.skill.service.SkillService;
import com.screenly.storage.FileStorage;
import com.screenly.storage.FileValidator;
import com.screenly.task.entity.ProcessingTask;
import com.screenly.task.enums.TaskType;
import com.screenly.task.service.TaskTrackingService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayOutputStream;
import java.io.OutputStreamWriter;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ScreeningServiceImpl implements ScreeningService {

    /** Giới hạn kích thước trang để tránh request kéo toàn bộ dữ liệu (P4). */
    static final int MAX_PAGE_SIZE = 100;

    private final ScreeningRepository screeningRepository;
    private final ScreeningItemRepository screeningItemRepository;
    private final JdLookupService jdLookupService;
    private final JobDescriptionService jobDescriptionService;
    private final ResumeLookupService resumeLookupService;
    private final MatchLookupService matchLookupService;
    private final FileStorage fileStorage;
    private final FileValidator fileValidator;
    private final TaskTrackingService taskTrackingService;
    private final ScreeningBatchAsyncProcessor screeningBatchAsyncProcessor;
    private final FindAuthenticatedUser securityUtils;
    private final AuditLogService auditLogService;
    private final ObjectMapper objectMapper;
    private final UserLookupService userLookupService;
    private final SkillService skillService;
    private final ApplicationPipelineService pipelineService;

    /** N4a: số ứng viên so sánh cùng lúc. */
    static final int MIN_COMPARE_ITEMS = 2;
    static final int MAX_COMPARE_ITEMS = 3;

    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")
            .withZone(ZoneId.of("Asia/Ho_Chi_Minh"));

    @Override
    @Transactional
    public ScreeningResponse createScreening(CreateScreeningRequest request) {
        User currentUser = securityUtils.getAuthenticatedUser();
        verifyRecruiterOrAdmin(currentUser);

        Long jdId = resolveJobDescriptionId(request);

        Screening screening = Screening.builder()
                .recruiterId(currentUser.getId())
                .jdId(jdId)
                .name(request.getName().trim())
                .status(ScreeningStatus.PENDING)
                .build();

        screening = screeningRepository.save(screening);
        log.info("Created new screening campaign: id={}, name='{}', recruiterId={}, jdId={}",
                screening.getId(), screening.getName(), currentUser.getId(), jdId);

        return toScreeningResponse(screening);
    }

    @Override
    @Transactional(readOnly = true)
    public ScreeningResponse getScreeningById(Long id) {
        Screening screening = getScreeningAndCheckOwnership(id);
        return toScreeningResponse(screening);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ScreeningResponse> getMyScreenings() {
        User currentUser = securityUtils.getAuthenticatedUser();
        List<Screening> screenings;
        if (currentUser.getRole() == Role.ADMIN) {
            screenings = screeningRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt"));
        } else {
            screenings = screeningRepository.findByRecruiterIdOrderByCreatedAtDesc(currentUser.getId());
        }
        return screenings.stream().map(this::toScreeningResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<ScreeningResponse> getMyScreenings(int page, int size) {
        User currentUser = securityUtils.getAuthenticatedUser();
        int safePage = Math.max(page - 1, 0);
        int safeSize = Math.max(size, 1);
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt"));

        Page<Screening> screeningPage;
        if (currentUser.getRole() == Role.ADMIN) {
            screeningPage = screeningRepository.findAll(pageable);
        } else {
            screeningPage = screeningRepository.findByRecruiterIdOrderByCreatedAtDesc(currentUser.getId(), pageable);
        }

        List<ScreeningResponse> items = screeningPage.getContent().stream()
                .map(this::toScreeningResponse)
                .toList();

        return PageResponse.<ScreeningResponse>builder()
                .page(page)
                .size(safeSize)
                .totalElements(screeningPage.getTotalElements())
                .totalPages(screeningPage.getTotalPages())
                .items(items)
                .build();
    }

    @Override
    @Transactional
    public BatchUploadResponse uploadBatchResumes(Long screeningId, List<MultipartFile> files) {
        Screening screening = getScreeningAndCheckOwnership(screeningId);
        User currentUser = securityUtils.getAuthenticatedUser();

        if (files == null || files.isEmpty()) {
            throw new AppException(ErrorCode.INVALID_INPUT, "At least one resume file must be uploaded");
        }

        if (files.size() > 50) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Maximum 50 files allowed per batch upload");
        }

        List<BatchResumeItemDto> itemResults = new ArrayList<>();
        List<Long> acceptedResumeIds = new ArrayList<>();

        for (MultipartFile file : files) {
            String originalFilename = file.getOriginalFilename();
            try {
                // 1. Validate file
                fileValidator.validate(file);

                // 2. Store physical file
                String storageKey = fileStorage.store(file);

                // 3. Save Resume record
                Resume resume = Resume.builder()
                        .ownerId(currentUser.getId())
                        .originalFilename(originalFilename)
                        .storageKey(storageKey)
                        .contentType(StringUtils.hasText(file.getContentType()) ? file.getContentType() : "application/pdf")
                        .sizeBytes(file.getSize())
                        .status(ResumeStatus.UPLOADED)
                        .build();

                Resume savedResume = resumeLookupService.save(resume);

                // 4. Create or reuse ScreeningItem linking screening and resume (Idempotency)
                ScreeningItem screeningItem = screeningItemRepository.findByScreeningIdAndResumeId(screening.getId(), savedResume.getId())
                        .orElseGet(() -> ScreeningItem.builder()
                                .screeningId(screening.getId())
                                .resumeId(savedResume.getId())
                                .decision(ScreeningDecision.PENDING)
                                .build());

                screeningItemRepository.save(screeningItem);

                acceptedResumeIds.add(savedResume.getId());
                itemResults.add(BatchResumeItemDto.builder()
                        .resumeId(savedResume.getId())
                        .originalFilename(originalFilename)
                        .status(ResumeStatus.UPLOADED)
                        .build());

            } catch (Exception ex) {
                log.warn("Batch upload: failed to process file '{}': {}", originalFilename, ex.getMessage());
                itemResults.add(BatchResumeItemDto.builder()
                        .originalFilename(originalFilename)
                        .status(ResumeStatus.FAILED)
                        .errorMessage(ex.getMessage())
                        .build());
            }
        }

        Long batchTaskId = null;
        if (!acceptedResumeIds.isEmpty()) {
            // Khởi tạo ProcessingTask cho cả batch
            ProcessingTask task = taskTrackingService.createTask(
                    TaskType.SCREENING_BATCH,
                    screening.getId(),
                    currentUser.getId()
            );
            batchTaskId = task.getId();

            Long finalScreeningId = screening.getId();
            Long finalJdId = screening.getJdId();
            Long finalBatchTaskId = batchTaskId;

            // Kích hoạt worker bất đồng bộ sau khi commit transaction đảm bảo DB đã lưu dữ liệu hoàn tất
            if (TransactionSynchronizationManager.isActualTransactionActive()) {
                TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                    @Override
                    public void afterCommit() {
                        screeningBatchAsyncProcessor.processBatch(
                                finalScreeningId,
                                finalJdId,
                                acceptedResumeIds,
                                finalBatchTaskId
                        );
                    }
                });
            } else {
                screeningBatchAsyncProcessor.processBatch(
                        finalScreeningId,
                        finalJdId,
                        acceptedResumeIds,
                        finalBatchTaskId
                );
            }
        }

        int acceptedCount = acceptedResumeIds.size();
        int failedCount = files.size() - acceptedCount;

        log.info("Batch upload completed for screeningId={}: submitted={}, accepted={}, failed={}, batchTaskId={}",
                screeningId, files.size(), acceptedCount, failedCount, batchTaskId);
        auditLogService.record(AuditAction.SCREENING_BATCH_UPLOADED, "SCREENING", screening.getId(),
                Map.of("source", "UPLOAD", "submitted", files.size(), "accepted", acceptedCount));

        return BatchUploadResponse.builder()
                .screeningId(screening.getId())
                .totalSubmitted(files.size())
                .acceptedFiles(acceptedCount)
                .failedFiles(failedCount)
                .batchTaskId(batchTaskId)
                .items(itemResults)
                .build();
    }

    @Override
    @Transactional
    public BatchUploadResponse importResumesFromTalentPool(Long screeningId, List<Long> resumeIds) {
        Screening screening = getScreeningAndCheckOwnership(screeningId);
        User currentUser = securityUtils.getAuthenticatedUser();

        if (resumeIds == null || resumeIds.isEmpty()) {
            throw new AppException(ErrorCode.INVALID_INPUT, "At least one resume must be selected");
        }

        List<Resume> resumes = resumeLookupService.findAllById(resumeIds);
        Map<Long, Resume> resumeMap = resumes.stream()
                .collect(Collectors.toMap(Resume::getId, Function.identity()));

        List<BatchResumeItemDto> itemResults = new ArrayList<>();
        List<Long> acceptedResumeIds = new ArrayList<>();

        for (Long resumeId : resumeIds) {
            Resume resume = resumeMap.get(resumeId);
            if (resume == null) {
                log.warn("Resume id={} not found during talent pool import", resumeId);
                itemResults.add(BatchResumeItemDto.builder()
                        .resumeId(resumeId)
                        .originalFilename("Unknown")
                        .status(ResumeStatus.FAILED)
                        .errorMessage("Resume not found with id: " + resumeId)
                        .build());
                continue;
            }

            // F22: cùng phạm vi với Kho ứng viên: CV của mình hoặc CV ứng viên đã ứng tuyển vào JD của mình
            // N31: hoặc CV ứng viên đã công khai cho nhà tuyển dụng (từ Ứng viên gợi ý): chỉ đánh giá nội bộ, không báo ứng viên
            boolean canImport = currentUser.getRole() == Role.ADMIN
                    || resume.getOwnerId().equals(currentUser.getId())
                    || jobDescriptionService.hasApplicationWithResumeToOwner(resume.getId(), currentUser.getId())
                    || (resume.isOpenToRecruiters() && resume.getStatus() == ResumeStatus.READY);
            if (!canImport) {
                log.warn("Access denied for user {} to import resume {}", currentUser.getId(), resumeId);
                itemResults.add(BatchResumeItemDto.builder()
                        .resumeId(resumeId)
                        .originalFilename(resume.getOriginalFilename())
                        .status(ResumeStatus.FAILED)
                        .errorMessage("Unauthorized access to resume")
                        .build());
                continue;
            }

            // Create or reuse ScreeningItem linking screening and resume (Idempotent)
            ScreeningItem screeningItem = screeningItemRepository.findByScreeningIdAndResumeId(screening.getId(), resume.getId())
                    .orElseGet(() -> ScreeningItem.builder()
                            .screeningId(screening.getId())
                            .resumeId(resume.getId())
                            .decision(ScreeningDecision.PENDING)
                            .build());

            screeningItemRepository.save(screeningItem);
            acceptedResumeIds.add(resume.getId());

            itemResults.add(BatchResumeItemDto.builder()
                    .resumeId(resume.getId())
                    .originalFilename(resume.getOriginalFilename())
                    .status(resume.getStatus())
                    .build());
        }

        Long batchTaskId = null;
        if (!acceptedResumeIds.isEmpty()) {
            screening.setStatus(ScreeningStatus.PENDING);
            screeningRepository.save(screening);

            ProcessingTask task = taskTrackingService.createTask(
                    TaskType.SCREENING_BATCH,
                    screening.getId(),
                    currentUser.getId()
            );
            batchTaskId = task.getId();

            Long finalScreeningId = screening.getId();
            Long finalJdId = screening.getJdId();
            Long finalBatchTaskId = batchTaskId;

            if (TransactionSynchronizationManager.isActualTransactionActive()) {
                TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                    @Override
                    public void afterCommit() {
                        screeningBatchAsyncProcessor.processBatch(
                                finalScreeningId,
                                finalJdId,
                                acceptedResumeIds,
                                finalBatchTaskId
                        );
                    }
                });
            } else {
                screeningBatchAsyncProcessor.processBatch(
                        finalScreeningId,
                        finalJdId,
                        acceptedResumeIds,
                        finalBatchTaskId
                );
            }
        }

        int acceptedCount = acceptedResumeIds.size();
        int failedCount = resumeIds.size() - acceptedCount;

        log.info("Import from talent pool completed for screeningId={}: submitted={}, accepted={}, failed={}, batchTaskId={}",
                screeningId, resumeIds.size(), acceptedCount, failedCount, batchTaskId);
        auditLogService.record(AuditAction.SCREENING_BATCH_UPLOADED, "SCREENING", screening.getId(),
                Map.of("source", "TALENT_POOL", "submitted", resumeIds.size(), "accepted", acceptedCount));

        return BatchUploadResponse.builder()
                .screeningId(screening.getId())
                .totalSubmitted(resumeIds.size())
                .acceptedFiles(acceptedCount)
                .failedFiles(failedCount)
                .batchTaskId(batchTaskId)
                .items(itemResults)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<ScreeningItemResponse> getScreeningResults(
            Long screeningId,
            int page,
            int size,
            String sort,
            String direction,
            ScreeningDecision decision,
            Integer minScore,
            Integer maxScore
    ) {
        Screening screening = getScreeningAndCheckOwnership(screeningId);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        int safePage = Math.max(page, 1);

        // Chế độ ẩn danh (N11): bỏ qua sort theo tên (thứ tự theo tên cũng làm lộ tên), dùng mặc định: điểm giảm dần.
        if ("candidateName".equalsIgnoreCase(sort) && screening.isBlindMode()) {
            sort = "score";
            direction = "desc";
        }

        // Sắp xếp theo tên ứng viên: tên nằm trong JSON đã parse nên không sort bằng SQL được -> xử lý trong bộ nhớ
        if ("candidateName".equalsIgnoreCase(sort)) {
            return getScreeningResultsInMemory(screening, safePage, safeSize, sort, direction, decision, minScore, maxScore);
        }

        // P4a (G33): lọc + sắp xếp + phân trang trong DB, chỉ nạp CV/match của trang hiện tại
        boolean asc = "asc".equalsIgnoreCase(direction);
        String sortKey = ("createdAt".equalsIgnoreCase(sort) ? "created_" : "score_") + (asc ? "asc" : "desc");
        Page<ScreeningItem> itemPage = screeningItemRepository.searchResults(
                screeningId, screening.getJdId(),
                decision != null ? decision.name() : null,
                minScore, maxScore, sortKey,
                PageRequest.of(safePage - 1, safeSize));

        List<ScreeningItem> items = itemPage.getContent();
        List<Long> resumeIds = items.stream().map(ScreeningItem::getResumeId).toList();
        Map<Long, Resume> resumeMap = resumeIds.isEmpty() ? Map.of() : resumeLookupService.findAllById(resumeIds).stream()
                .collect(Collectors.toMap(Resume::getId, Function.identity()));
        Map<Long, MatchResult> matchMap = resumeIds.isEmpty() ? Map.of()
                : matchLookupService.findByResumeIdsAndJd(resumeIds, screening.getJdId()).stream()
                .collect(Collectors.toMap(MatchResult::getResumeId, Function.identity(), ScreeningServiceImpl::newerMatch));

        List<ScreeningItemResponse> pageItems = items.stream()
                .map(item -> toItemResponse(item, resumeMap.get(item.getResumeId()), matchMap.get(item.getResumeId()),
                        screening.isBlindMode()))
                .toList();
        attachPipelineStatus(screening.getJdId(), pageItems);

        return PageResponse.<ScreeningItemResponse>builder()
                .page(safePage)
                .size(safeSize)
                .totalElements(itemPage.getTotalElements())
                .totalPages(itemPage.getTotalPages())
                .items(pageItems)
                .build();
    }

    /** Đường cũ (lọc/sắp xếp trong bộ nhớ), chỉ còn dùng khi sắp xếp theo tên ứng viên. */
    private PageResponse<ScreeningItemResponse> getScreeningResultsInMemory(
            Screening screening, int page, int size, String sort, String direction,
            ScreeningDecision decision, Integer minScore, Integer maxScore) {
        Long screeningId = screening.getId();

        // 1. Lấy danh sách item theo screeningId và lọc theo decision nếu có
        List<ScreeningItem> items;
        if (decision != null) {
            items = screeningItemRepository.findByScreeningIdAndDecision(screeningId, decision, Pageable.unpaged()).getContent();
        } else {
            items = screeningItemRepository.findByScreeningIdOrderByCreatedAtDesc(screeningId);
        }

        if (items.isEmpty()) {
            return PageResponse.<ScreeningItemResponse>builder()
                    .page(page)
                    .size(size)
                    .totalElements(0)
                    .totalPages(0)
                    .items(Collections.emptyList())
                    .build();
        }

        List<Long> resumeIds = items.stream().map(ScreeningItem::getResumeId).toList();

        // 2. Fetch resumes và match results theo batch để tối ưu hiệu năng
        Map<Long, Resume> resumeMap = resumeLookupService.findAllById(resumeIds).stream()
                .collect(Collectors.toMap(Resume::getId, Function.identity()));

        Map<Long, MatchResult> matchMap = matchLookupService.findByResumeIdsAndJd(resumeIds, screening.getJdId()).stream()
                .collect(Collectors.toMap(MatchResult::getResumeId, Function.identity(), ScreeningServiceImpl::newerMatch));

        // 3. Chuyển đổi sang ScreeningItemResponse
        List<ScreeningItemResponse> responses = new ArrayList<>(items.size());
        for (ScreeningItem item : items) {
            Resume resume = resumeMap.get(item.getResumeId());
            MatchResult match = matchMap.get(item.getResumeId());
            responses.add(toItemResponse(item, resume, match, screening.isBlindMode()));
        }

        // 4. Lọc theo khoảng điểm minScore / maxScore nếu có
        List<ScreeningItemResponse> filtered = responses.stream()
                .filter(res -> {
                    if (minScore != null && (res.getScore() == null || res.getScore() < minScore)) {
                        return false;
                    }
                    if (maxScore != null && (res.getScore() == null || res.getScore() > maxScore)) {
                        return false;
                    }
                    return true;
                })
                .collect(Collectors.toList());

        // 5. Sắp xếp
        Comparator<ScreeningItemResponse> comparator = getComparator(sort, direction);
        filtered.sort(comparator);

        // 6. Phân trang in-memory an toàn
        int totalElements = filtered.size();
        int safeSize = Math.max(size, 1);
        int totalPages = (int) Math.ceil((double) totalElements / safeSize);
        int safePage = Math.max(page, 1);
        int fromIndex = (safePage - 1) * safeSize;
        int toIndex = Math.min(fromIndex + safeSize, totalElements);

        List<ScreeningItemResponse> pagedList = (fromIndex < totalElements && fromIndex >= 0)
                ? filtered.subList(fromIndex, toIndex)
                : Collections.emptyList();
        attachPipelineStatus(screening.getJdId(), pagedList);

        return PageResponse.<ScreeningItemResponse>builder()
                .page(safePage)
                .size(safeSize)
                .totalElements(totalElements)
                .totalPages(totalPages)
                .items(pagedList)
                .build();
    }

    @Override
    @Transactional
    public ScreeningItemResponse updateItemDecision(Long screeningId, Long itemId, UpdateScreeningItemRequest request) {
        Screening screening = getScreeningAndCheckOwnership(screeningId);

        ScreeningItem item = screeningItemRepository.findByIdAndScreeningId(itemId, screening.getId())
                .orElseThrow(() -> new AppException(ErrorCode.SCREENING_ITEM_NOT_FOUND, "Screening item not found"));

        // N33: đã vào bảng Tuyển dụng thì bảng là nơi quyết định duy nhất (tránh phiên lọc ghi "Shortlist" khi bảng là "Đã loại")
        if (request.getDecision() != null && request.getDecision() != item.getDecision()
                && !jdLookupService.findApplications(screening.getJdId(), List.of(item.getResumeId())).isEmpty()) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Ứng viên đã ở bảng Tuyển dụng: đổi bước trên bảng.");
        }
        boolean newlyShortlisted = false;
        if (request.getDecision() != null) {
            ScreeningDecision previousDecision = item.getDecision();
            newlyShortlisted = request.getDecision() == ScreeningDecision.SHORTLISTED
                    && previousDecision != ScreeningDecision.SHORTLISTED;
            item.setDecision(request.getDecision());
            item.setDecidedAt(Instant.now());
            if (previousDecision != request.getDecision()) {
                auditLogService.record(AuditAction.SCREENING_DECISION_CHANGED, "SCREENING_ITEM", item.getId(),
                        Map.of("screeningId", screening.getId(), "resumeId", item.getResumeId(),
                                "from", String.valueOf(previousDecision), "to", request.getDecision().name()));
            }
        }

        if (request.getNote() != null) {
            item.setNote(request.getNote().trim());
        }

        item = screeningItemRepository.save(item);
        log.info("Updated screening item decision: itemId={}, decision={}, screeningId={}",
                item.getId(), item.getDecision(), screening.getId());
        // N30A: Shortlist = vào bảng Tuyển dụng của tin luôn (cột Vào vòng trong). Phiên ẩn danh thì không tự động vì
        // đưa vào bảng sẽ lộ danh tính: vẫn dùng nút "Đưa vào tuyển dụng" có xác nhận. Đã có trong bảng thì bỏ qua.
        if (newlyShortlisted && !screening.isBlindMode()) {
            pipelineService.addResumes(screening.getJdId(), List.of(item.getResumeId()), ApplicationSource.SCREENING,
                    JobApplicationStatus.SHORTLISTED);
        }

        Resume resume = resumeLookupService.findById(item.getResumeId()).orElse(null);
        MatchResult match = matchLookupService.findByResumeIdsAndJd(
                List.of(item.getResumeId()), screening.getJdId()
        ).stream().reduce(ScreeningServiceImpl::newerMatch).orElse(null);

        ScreeningItemResponse response = toItemResponse(item, resume, match, screening.isBlindMode());
        attachPipelineStatus(screening.getJdId(), List.of(response));
        return response;
    }

    @Override
    @Transactional
    public List<AddToPipelineResult> moveToPipeline(Long screeningId, List<Long> itemIds) {
        Screening screening = getScreeningAndCheckOwnership(screeningId);
        List<Long> ids = itemIds == null ? List.of() : itemIds.stream().filter(Objects::nonNull).distinct().toList();
        if (ids.isEmpty()) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Select at least one candidate");
        }

        // Chỉ người đã Shortlist; item phải thuộc đúng phiên này
        List<AddToPipelineResult> results = new ArrayList<>();
        List<Long> shortlistedResumeIds = new ArrayList<>();
        for (Long itemId : ids) {
            ScreeningItem item = screeningItemRepository.findByIdAndScreeningId(itemId, screening.getId())
                    .orElseThrow(() -> new AppException(ErrorCode.SCREENING_ITEM_NOT_FOUND, "Screening item not found"));
            if (item.getDecision() == ScreeningDecision.SHORTLISTED) {
                shortlistedResumeIds.add(item.getResumeId());
            } else {
                results.add(AddToPipelineResult.builder()
                        .resumeId(item.getResumeId())
                        .outcome(AddToPipelineResult.Outcome.NOT_SHORTLISTED)
                        .build());
            }
        }
        if (!shortlistedResumeIds.isEmpty()) {
            results.addAll(0, pipelineService.addResumes(screening.getJdId(), shortlistedResumeIds,
                    ApplicationSource.SCREENING, JobApplicationStatus.SHORTLISTED));
            if (screening.isBlindMode()) {
                // N18 (Q5): người dùng đã xác nhận ở giao diện; ghi lại việc danh tính được lộ trong pipeline
                auditLogService.record(AuditAction.SCREENING_IDENTITY_REVEALED, "SCREENING", screening.getId(),
                        Map.of("jdId", screening.getJdId(), "count", shortlistedResumeIds.size()));
            }
        }
        return results;
    }

    @Override
    @Transactional
    public List<AddToPipelineResult> moveTopToPipeline(Long screeningId, int count) {
        Screening screening = getScreeningAndCheckOwnership(screeningId);
        if (count < 1 || count > 50) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Choose between 1 and 50 candidates");
        }
        List<ScreeningItem> items = screeningItemRepository.findByScreeningIdOrderByCreatedAtDesc(screening.getId());
        Map<Long, Integer> scoreByResume = new HashMap<>();
        matchLookupService.findByResumeIdsAndJd(items.stream().map(ScreeningItem::getResumeId).toList(), screening.getJdId())
                .forEach(m -> scoreByResume.merge(m.getResumeId(), m.getScore(), Math::max));
        // N30B: người điểm cao nhất (đã chấm xong, chưa bị loại) → Shortlist + đưa vào bảng Tuyển dụng
        List<ScreeningItem> top = items.stream()
                .filter(i -> scoreByResume.containsKey(i.getResumeId()) && i.getDecision() != ScreeningDecision.REJECTED)
                .sorted((a, b) -> Integer.compare(scoreByResume.get(b.getResumeId()), scoreByResume.get(a.getResumeId())))
                .limit(count)
                .toList();
        if (top.isEmpty()) {
            return List.of();
        }
        for (ScreeningItem item : top) {
            if (item.getDecision() != ScreeningDecision.SHORTLISTED) {
                auditLogService.record(AuditAction.SCREENING_DECISION_CHANGED, "SCREENING_ITEM", item.getId(),
                        Map.of("screeningId", screening.getId(), "resumeId", item.getResumeId(),
                                "from", String.valueOf(item.getDecision()), "to", ScreeningDecision.SHORTLISTED.name()));
                item.setDecision(ScreeningDecision.SHORTLISTED);
                item.setDecidedAt(Instant.now());
                screeningItemRepository.save(item);
            }
        }
        return moveToPipeline(screeningId, top.stream().map(ScreeningItem::getId).toList());
    }

    /** N18: bước pipeline hiện tại của từng CV trong tin của phiên (null = chưa có trong pipeline). */
    private void attachPipelineStatus(Long jdId, List<ScreeningItemResponse> responses) {
        List<Long> resumeIds = responses.stream().map(ScreeningItemResponse::getResumeId).filter(Objects::nonNull).toList();
        if (jdId == null || resumeIds.isEmpty()) {
            return;
        }
        Map<Long, JobApplication> cards = jdLookupService.findApplications(jdId, resumeIds).stream()
                .collect(Collectors.toMap(JobApplication::getResumeId, Function.identity(), (a, b) -> a));
        responses.forEach(r -> {
            JobApplication card = cards.get(r.getResumeId());
            if (card != null) {
                r.setPipelineApplicationId(card.getId());
                r.setPipelineStatus(card.getStatus());
            }
        });
    }

    @Override
    @Transactional(readOnly = true)
    public ScreeningCompareResponse compareItems(Long screeningId, List<Long> itemIds) {
        Screening screening = getScreeningAndCheckOwnership(screeningId);

        List<Long> ids = itemIds == null ? List.of() : itemIds.stream().filter(Objects::nonNull).distinct().toList();
        if (ids.size() < MIN_COMPARE_ITEMS || ids.size() > MAX_COMPARE_ITEMS) {
            throw new AppException(ErrorCode.INVALID_INPUT,
                    "Select " + MIN_COMPARE_ITEMS + " to " + MAX_COMPARE_ITEMS + " different candidates to compare");
        }

        // Mọi item phải thuộc đúng phiên này (không so sánh chéo phiên, không dò id của phiên khác)
        List<ScreeningItem> items = new ArrayList<>(ids.size());
        for (Long id : ids) {
            items.add(screeningItemRepository.findByIdAndScreeningId(id, screening.getId())
                    .orElseThrow(() -> new AppException(ErrorCode.SCREENING_ITEM_NOT_FOUND, "Screening item not found")));
        }

        List<Long> resumeIds = items.stream().map(ScreeningItem::getResumeId).toList();
        Map<Long, Resume> resumeMap = resumeLookupService.findAllById(resumeIds).stream()
                .collect(Collectors.toMap(Resume::getId, Function.identity()));
        Map<Long, MatchResult> matchMap = matchLookupService.findByResumeIdsAndJd(resumeIds, screening.getJdId()).stream()
                .collect(Collectors.toMap(MatchResult::getResumeId, Function.identity(), ScreeningServiceImpl::newerMatch));

        List<ScreeningItemResponse> candidates = items.stream()
                .map(item -> {
                    ScreeningItemResponse response = toItemResponse(item, resumeMap.get(item.getResumeId()),
                            matchMap.get(item.getResumeId()), screening.isBlindMode());
                    // Màn so sánh không cần text CV gốc (nặng, và là dữ liệu cá nhân)
                    response.setRawText(null);
                    return response;
                })
                .toList();

        return ScreeningCompareResponse.builder()
                .screeningId(screening.getId())
                .blindMode(screening.isBlindMode())
                .candidates(candidates)
                .skills(buildSkillRows(screening.getJdId(), candidates))
                .build();
    }

    /** Một dòng cho mỗi skill của JD (bắt buộc trước, rồi theo tên); trạng thái lấy từ breakdown đã lưu của từng người. */
    private List<ScreeningCompareResponse.SkillRow> buildSkillRows(Long jdId, List<ScreeningItemResponse> candidates) {
        List<JdSkill> jdSkills = jdLookupService.findSkills(jdId);
        Map<Long, String> names = skillService.findAllById(jdSkills.stream().map(JdSkill::getSkillId).toList()).stream()
                .collect(Collectors.toMap(Skill::getId, Skill::getCanonicalName));

        return jdSkills.stream()
                .filter(js -> names.containsKey(js.getSkillId()))
                .sorted(Comparator.comparing((JdSkill js) -> js.getType() == SkillRequirementType.REQUIRED ? 0 : 1)
                        .thenComparing(js -> names.get(js.getSkillId()), String.CASE_INSENSITIVE_ORDER))
                .map(js -> {
                    String skill = names.get(js.getSkillId());
                    List<ScreeningCompareResponse.SkillCell> cells = candidates.stream()
                            .map(c -> skillCell(skill, c))
                            .toList();
                    return ScreeningCompareResponse.SkillRow.builder()
                            .skill(skill)
                            .type(js.getType())
                            .cells(cells)
                            .build();
                })
                .toList();
    }

    private static ScreeningCompareResponse.SkillCell skillCell(String skill, ScreeningItemResponse candidate) {
        if (candidate.getBreakdown() == null) {
            return null;
        }
        if (candidate.getMatchedSkills() != null
                && candidate.getMatchedSkills().stream().anyMatch(skill::equalsIgnoreCase)) {
            return new ScreeningCompareResponse.SkillCell(ScreeningCompareResponse.SkillStatus.MATCHED, null);
        }
        if (candidate.getPartialSkills() != null) {
            for (PartialMatch partial : candidate.getPartialSkills()) {
                if (skill.equalsIgnoreCase(partial.getJd())) {
                    return new ScreeningCompareResponse.SkillCell(
                            ScreeningCompareResponse.SkillStatus.PARTIAL, partial.getCandidateHas());
                }
            }
        }
        return new ScreeningCompareResponse.SkillCell(ScreeningCompareResponse.SkillStatus.MISSING, null);
    }

    @Override
    @Transactional(readOnly = true)
    public byte[] exportScreeningCsv(Long screeningId) {
        Screening screening = getScreeningAndCheckOwnership(screeningId);

        List<ScreeningItem> items = screeningItemRepository.findByScreeningIdOrderByCreatedAtDesc(screeningId);
        List<Long> resumeIds = items.stream().map(ScreeningItem::getResumeId).toList();

        Map<Long, Resume> resumeMap = resumeLookupService.findAllById(resumeIds).stream()
                .collect(Collectors.toMap(Resume::getId, Function.identity()));

        Map<Long, MatchResult> matchMap = matchLookupService.findByResumeIdsAndJd(resumeIds, screening.getJdId()).stream()
                .collect(Collectors.toMap(MatchResult::getResumeId, Function.identity(), ScreeningServiceImpl::newerMatch));

        List<ScreeningItemResponse> itemResponses = new ArrayList<>();
        for (ScreeningItem item : items) {
            Resume resume = resumeMap.get(item.getResumeId());
            MatchResult match = matchMap.get(item.getResumeId());
            itemResponses.add(toItemResponse(item, resume, match, screening.isBlindMode()));
        }

        // Sắp xếp mặc định theo điểm từ cao đến thấp
        itemResponses.sort(Comparator.comparing(
                (ScreeningItemResponse r) -> r.getScore() != null ? r.getScore() : -1
        ).reversed());

        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            // Ghi UTF-8 BOM (\uFEFF) để Excel hiển thị tiếng Việt có dấu chuẩn xác 100%
            baos.write(new byte[]{(byte) 0xEF, (byte) 0xBB, (byte) 0xBF});

            try (OutputStreamWriter writer = new OutputStreamWriter(baos, StandardCharsets.UTF_8);
                 CSVWriter csvWriter = new CSVWriter(writer)) {

                // Header CSV
                String[] headers = {
                        "Rank",
                        "Candidate Name",
                        "Email",
                        "Original Filename",
                        "Total Score",
                        "Skill Score",
                        "Semantic Score",
                        "Experience Score",
                        "Education Score",
                        "Matched Skills",
                        "Missing Skills",
                        "Decision",
                        "Recruiter Note",
                        "Decided At"
                };
                csvWriter.writeNext(headers);

                int rank = 1;
                for (ScreeningItemResponse r : itemResponses) {
                    MatchBreakdownDto bd = r.getBreakdown();
                    ScoreBreakdown sb = bd != null ? bd.getScoreBreakdown() : null;
                    String skillScore = (sb != null && sb.getSkill() != null) ? String.valueOf(sb.getSkill()) : "-";
                    String semanticScore = (sb != null && sb.getSemantic() != null) ? String.valueOf(sb.getSemantic()) : "-";
                    String expScore = (sb != null && sb.getExperience() != null) ? String.valueOf(sb.getExperience()) : "-";
                    String eduScore = (sb != null && sb.getEducation() != null) ? String.valueOf(sb.getEducation()) : "-";

                    String matchedSkills = r.getMatchedSkills() != null ? String.join(", ", r.getMatchedSkills()) : "";
                    String missingSkills = r.getMissingSkills() != null ? String.join(", ", r.getMissingSkills()) : "";

                    String decidedAtStr = r.getDecidedAt() != null ? DATE_FORMATTER.format(r.getDecidedAt()) : "";

                    String[] row = {
                            String.valueOf(rank++),
                            StringUtils.hasText(r.getCandidateName()) ? r.getCandidateName() : "N/A",
                            StringUtils.hasText(r.getCandidateEmail()) ? r.getCandidateEmail() : "N/A",
                            StringUtils.hasText(r.getOriginalFilename()) ? r.getOriginalFilename() : "N/A",
                            r.getScore() != null ? String.valueOf(r.getScore()) : "Pending",
                            skillScore,
                            semanticScore,
                            expScore,
                            eduScore,
                            matchedSkills,
                            missingSkills,
                            r.getDecision() != null ? r.getDecision().name() : ScreeningDecision.PENDING.name(),
                            StringUtils.hasText(r.getNote()) ? r.getNote() : "",
                            decidedAtStr
                    };
                    csvWriter.writeNext(row);
                }
                csvWriter.flush();
            }

            auditLogService.record(AuditAction.SCREENING_EXPORTED, "SCREENING", screeningId,
                    Map.of("format", "CSV"));
            return baos.toByteArray();
        } catch (Exception e) {
            log.error("Failed to generate screening CSV for screeningId={}: {}", screeningId, e.getMessage(), e);
            throw new AppException(ErrorCode.UNCATEGORIZED_EXCEPTION, "Failed to generate CSV export");
        }
    }

    @Override
    @Transactional
    public void deleteScreening(Long id) {
        Screening screening = getScreeningAndCheckOwnership(id);
        screeningItemRepository.deleteByScreeningId(screening.getId());
        screeningRepository.delete(screening);
        auditLogService.record(AuditAction.SCREENING_DELETED, "SCREENING", screening.getId(),
                Map.of("jdId", screening.getJdId()));
        log.info("Deleted screening campaign id={} and all associated screening items", id);
    }

    @Override
    @Transactional
    public ScreeningResponse updateBlindMode(Long id, boolean enabled) {
        Screening screening = getScreeningAndCheckOwnership(id);
        if (screening.isBlindMode() != enabled) {
            screening.setBlindMode(enabled);
            screening = screeningRepository.save(screening);
            auditLogService.record(AuditAction.SCREENING_BLIND_MODE_CHANGED, "SCREENING", screening.getId(),
                    Map.of("enabled", enabled));
            log.info("Screening id={} blind mode set to {}", id, enabled);
        }
        return toScreeningResponse(screening);
    }

    // =========================================================================
    // Helper Methods
    // =========================================================================

    private Long resolveJobDescriptionId(CreateScreeningRequest request) {
        if (request.getJdId() != null) {
            JobDescription jd = jdLookupService.findById(request.getJdId())
                    .orElseThrow(() -> new AppException(ErrorCode.JD_NOT_FOUND, "Job description not found"));
            return jd.getId();
        }

        if (request.getSampleJdId() != null) {
            JdResponse sampleJd = jobDescriptionService.createJobDescription(
                    JdCreateRequest.builder().sampleId(request.getSampleJdId()).build()
            );
            return sampleJd.getId();
        }

        if (StringUtils.hasText(request.getJdRawText())) {
            JdResponse createdJd = jobDescriptionService.createJobDescription(
                    JdCreateRequest.builder()
                            .text(request.getJdRawText())
                            .title(request.getJdTitle())
                            .build()
            );
            return createdJd.getId();
        }

        throw new AppException(ErrorCode.INVALID_INPUT, "A valid Job Description or JD text/sample must be provided");
    }

    private Screening getScreeningAndCheckOwnership(Long id) {
        Screening screening = screeningRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.SCREENING_NOT_FOUND, "Screening campaign not found"));

        User currentUser = securityUtils.getAuthenticatedUser();
        if (currentUser.getRole() != Role.ADMIN && !screening.getRecruiterId().equals(currentUser.getId())) {
            throw new AppException(ErrorCode.UNAUTHORIZED, "You are not authorized to access this screening session");
        }

        return screening;
    }

    private void verifyRecruiterOrAdmin(User user) {
        if (user.getRole() != Role.RECRUITER && user.getRole() != Role.ADMIN) {
            throw new AppException(ErrorCode.UNAUTHORIZED, "Only recruiters or administrators can perform this action");
        }
    }

    private ScreeningResponse toScreeningResponse(Screening s) {
        String jdTitle = jdLookupService.findById(s.getJdId())
                .map(JobDescription::getTitle)
                .orElse("Untitled Job Description");

        long totalResumes = screeningItemRepository.countByScreeningId(s.getId());
        long shortlistedCount = screeningItemRepository.countByScreeningIdAndDecision(s.getId(), ScreeningDecision.SHORTLISTED);
        long rejectedCount = screeningItemRepository.countByScreeningIdAndDecision(s.getId(), ScreeningDecision.REJECTED);
        long pendingCount = screeningItemRepository.countByScreeningIdAndDecision(s.getId(), ScreeningDecision.PENDING);

        return ScreeningResponse.builder()
                .id(s.getId())
                .recruiterId(s.getRecruiterId())
                .jdId(s.getJdId())
                .jdTitle(jdTitle)
                .name(s.getName())
                .status(s.getStatus())
                .blindMode(s.isBlindMode())
                .totalResumes(totalResumes)
                .shortlistedCount(shortlistedCount)
                .rejectedCount(rejectedCount)
                .pendingCount(pendingCount)
                .createdAt(s.getCreatedAt())
                .updatedAt(s.getUpdatedAt())
                .build();
    }

    private ScreeningItemResponse toItemResponse(ScreeningItem item, Resume resume, MatchResult match, boolean blind) {
        ScreeningItemResponse.ScreeningItemResponseBuilder builder = ScreeningItemResponse.builder()
                .id(item.getId())
                .screeningId(item.getScreeningId())
                .resumeId(item.getResumeId())
                .decision(item.getDecision())
                .note(item.getNote())
                .decidedAt(item.getDecidedAt())
                .createdAt(item.getCreatedAt());

        if (resume != null) {
            // N14a: ảnh của chủ CV (ứng viên) nếu họ cho xem; phiên ẩn danh thì không bao giờ có ảnh
            if (!blind && resume.getOwnerId() != null) {
                builder.candidateAvatarUrl(userLookupService.findById(resume.getOwnerId())
                        .filter(owner -> owner.getRole() == Role.CANDIDATE)
                        .map(owner -> AvatarUrls.forRecruiter(owner, false))
                        .orElse(null));
            }
            builder.originalFilename(resume.getOriginalFilename())
                    .resumeStatus(resume.getStatus())
                    .rawText(resume.getRawText());

            if (StringUtils.hasText(resume.getParsedJson())) {
                try {
                    ResumeStructuredData data = objectMapper.readValue(unwrapJson(resume.getParsedJson()), ResumeStructuredData.class);
                    builder.candidateName(data.fullName());
                    builder.candidateEmail(data.email());
                    builder.parsedData(data);
                } catch (Exception ignored) {
                    // Fallback to null name and email
                }
            }
        }

        if (match != null) {
            builder.matchId(match.getId())
                    .score(match.getScore());

            if (StringUtils.hasText(match.getBreakdown())) {
                try {
                    MatchBreakdownDto breakdownDto = objectMapper.readValue(unwrapJson(match.getBreakdown()), MatchBreakdownDto.class);
                    builder.breakdown(breakdownDto);
                    builder.matchedSkills(breakdownDto.getMatched());
                    builder.missingSkills(breakdownDto.getMissing());
                    builder.partialSkills(breakdownDto.getPartial());
                } catch (Exception ignored) {
                }
            }

            if (StringUtils.hasText(match.getExplanation())) {
                try {
                    MatchExplanationDto explanation = objectMapper.readValue(unwrapJson(match.getExplanation()), MatchExplanationDto.class);
                    builder.summary(explanation.summary());
                } catch (Exception ignored) {
                }
            }
        }

        ScreeningItemResponse response = builder.build();
        if (blind) {
            CandidateRedactor.redact(response);
        }
        return response;
    }

    private Comparator<ScreeningItemResponse> getComparator(String sort, String direction) {
        boolean asc = "asc".equalsIgnoreCase(direction);

        Comparator<ScreeningItemResponse> comparator;
        if ("candidateName".equalsIgnoreCase(sort)) {
            comparator = Comparator.comparing(
                    r -> r.getCandidateName() != null ? r.getCandidateName().toLowerCase() : "",
                    Comparator.nullsLast(Comparator.naturalOrder())
            );
        } else if ("createdAt".equalsIgnoreCase(sort)) {
            comparator = Comparator.comparing(
                    ScreeningItemResponse::getCreatedAt,
                    Comparator.nullsLast(Comparator.naturalOrder())
            );
        } else {
            // Default sort: score
            comparator = Comparator.comparing(
                    (ScreeningItemResponse r) -> r.getScore() != null ? r.getScore() : -1,
                    Comparator.nullsLast(Comparator.naturalOrder())
            );
            if (!asc) {
                comparator = comparator.reversed();
            }
            return comparator;
        }

        return asc ? comparator : comparator.reversed();
    }

    /**
     * Một cặp (CV, JD) có thể có nhiều MatchResult khi công thức đổi phiên bản (v1 -> v2, F17).
     * Luôn lấy kết quả mới nhất (id lớn hơn).
     */
    /** Ngưỡng các khoảng điểm của thống kê (N15), cùng thang với giao diện. */
    private static final int[][] SCORE_BRACKETS = {{0, 50}, {50, 70}, {70, 80}, {80, 90}, {90, 101}};
    private static final String[] SCORE_BRACKET_LABELS = {"<50", "50-69", "70-79", "80-89", "90+"};

    @Override
    @Transactional(readOnly = true)
    public ScreeningStatsResponse getScreeningStats(Long id) {
        Screening screening = getScreeningAndCheckOwnership(id);
        List<ScreeningItem> items = screeningItemRepository.findByScreeningIdOrderByCreatedAtDesc(screening.getId());
        List<Long> resumeIds = items.stream().map(ScreeningItem::getResumeId).toList();
        // Kết quả match mới nhất của từng CV với JD của phiên (cùng quy tắc với bảng xếp hạng)
        Map<Long, MatchResult> latest = resumeIds.isEmpty() ? Map.of()
                : matchLookupService.findByResumeIdsAndJd(resumeIds, screening.getJdId()).stream()
                .collect(Collectors.toMap(MatchResult::getResumeId, Function.identity(), ScreeningServiceImpl::newerMatch));

        List<Integer> scores = new ArrayList<>();
        List<Integer> skill = new ArrayList<>();
        List<Integer> semantic = new ArrayList<>();
        List<Integer> experience = new ArrayList<>();
        List<Integer> education = new ArrayList<>();
        for (Long resumeId : resumeIds) {
            MatchResult match = latest.get(resumeId);
            if (match == null || match.getScore() == null) {
                continue;
            }
            scores.add(match.getScore());
            ScoreBreakdown breakdown = readBreakdown(match);
            if (breakdown != null) {
                addIfPresent(skill, breakdown.getSkill());
                addIfPresent(semantic, breakdown.getSemantic());
                addIfPresent(experience, breakdown.getExperience());
                addIfPresent(education, breakdown.getEducation());
            }
        }

        List<ScreeningStatsResponse.Bracket> brackets = new ArrayList<>();
        for (int b = 0; b < SCORE_BRACKETS.length; b++) {
            int lo = SCORE_BRACKETS[b][0];
            int hi = SCORE_BRACKETS[b][1];
            int count = (int) scores.stream().filter(sc -> sc >= lo && sc < hi).count();
            brackets.add(new ScreeningStatsResponse.Bracket(SCORE_BRACKET_LABELS[b], count));
        }

        return ScreeningStatsResponse.builder()
                .totalItems(items.size())
                .scoredCount(scores.size())
                .avgScore(average(scores))
                .maxScore(scores.stream().max(Integer::compare).orElse(null))
                .minScore(scores.stream().min(Integer::compare).orElse(null))
                .scoreBrackets(brackets)
                .avgSkill(average(skill))
                .avgSemantic(average(semantic))
                .avgExperience(average(experience))
                .avgEducation(average(education))
                .shortlisted((int) items.stream().filter(i -> i.getDecision() == ScreeningDecision.SHORTLISTED).count())
                .rejected((int) items.stream().filter(i -> i.getDecision() == ScreeningDecision.REJECTED).count())
                .pending((int) items.stream().filter(i -> i.getDecision() == null || i.getDecision() == ScreeningDecision.PENDING).count())
                .build();
    }

    private ScoreBreakdown readBreakdown(MatchResult match) {
        if (!StringUtils.hasText(match.getBreakdown())) {
            return null;
        }
        try {
            MatchBreakdownDto dto = objectMapper.readValue(unwrapJson(match.getBreakdown()), MatchBreakdownDto.class);
            return dto != null ? dto.getScoreBreakdown() : null;
        } catch (Exception e) {
            log.warn("Failed to parse breakdown of match id={}", match.getId());
            return null;
        }
    }

    /** Cột kiểu JSON map vào String: một số DB (H2 trong test) trả về chuỗi JSON có nháy bao ngoài. */
    private String unwrapJson(String json) throws JsonProcessingException {
        String trimmed = json.trim();
        return trimmed.startsWith("\"") ? objectMapper.readValue(trimmed, String.class) : trimmed;
    }

    private static void addIfPresent(List<Integer> values, Integer value) {
        if (value != null) {
            values.add(value);
        }
    }

    private static Integer average(List<Integer> values) {
        return values.isEmpty() ? null : (int) Math.round(values.stream().mapToInt(Integer::intValue).average().orElse(0));
    }

    private static MatchResult newerMatch(MatchResult a, MatchResult b) {
        return a.getId() >= b.getId() ? a : b;
    }

    @Override
    public void retryBatch(Long screeningId, Long taskId) {
        Screening screening = screeningRepository.findById(screeningId).orElse(null);
        if (screening == null) {
            log.error("Cannot retry screening batch: Screening id={} not found", screeningId);
            return;
        }
        List<Long> resumeIds = screeningItemRepository.findByScreeningIdOrderByCreatedAtDesc(screening.getId()).stream()
                .map(ScreeningItem::getResumeId)
                .toList();
        log.info("Retrying screening batch for screeningId={}, total resumes={}", screening.getId(), resumeIds.size());
        screeningBatchAsyncProcessor.processBatch(screening.getId(), screening.getJdId(), resumeIds, taskId);
    }
}
