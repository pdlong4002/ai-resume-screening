package com.screenly.resume.service;

import java.util.function.Function;
import com.screenly.auth.service.AvatarUrls;
import com.screenly.auth.service.UserLookupService;
import com.screenly.audit.service.AuditLogService;
import com.screenly.audit.enums.AuditAction;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.screenly.ai.dto.ResumeStructuredData;
import com.screenly.ai.service.VectorStoreService;
import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.common.utils.FindAuthenticatedUser;
import com.screenly.resume.dto.response.ResumeResponse;
import com.screenly.resume.dto.response.ResumeUploadResponse;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.resume.listener.ResumeAsyncListener;
import com.screenly.resume.repository.ResumeRepository;
import com.screenly.screening.service.BlindScreeningGuard;
import com.screenly.storage.FileStorage;
import com.screenly.storage.FileValidator;
import com.screenly.task.entity.ProcessingTask;
import com.screenly.task.enums.TaskType;
import com.screenly.task.service.TaskTrackingService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Sort;
import com.screenly.common.dto.PageResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.Locale;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import com.screenly.matching.dto.response.SemanticSearchResultDto;

import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import com.screenly.jd.service.JobDescriptionService;
import com.screenly.matching.service.MatchCacheService;
import java.util.Map;
import org.springframework.core.io.Resource;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Slf4j
@Service
@RequiredArgsConstructor
public class ResumeServiceImpl implements ResumeService {

    private final ResumeRepository resumeRepository;
    private final FileStorage fileStorage;
    private final FileValidator fileValidator;
    private final TaskTrackingService taskTrackingService;
    private final ResumeAsyncListener resumeAsyncListener;
    private final VectorStoreService vectorStoreService;
    private final FindAuthenticatedUser securityUtils;
    private final ObjectMapper objectMapper;
    private final MatchCacheService matchCacheService;
    private final JobDescriptionService jobDescriptionService;
    private final AuditLogService auditLogService;
    private final BlindScreeningGuard blindScreeningGuard;
    private final UserLookupService userLookupService;

    @Override
    public ResumeUploadResponse uploadResume(MultipartFile file, Long previousResumeId) {
        // 1. Kiểm tra tính hợp lệ của file (MIME, Magic bytes, kích thước <= 5MB)
        fileValidator.validate(file);

        User currentUser = securityUtils.getAuthenticatedUser();
        // N10a: kiểm tra bản cũ trước khi lưu file, để không để lại file mồ côi khi bản cũ không hợp lệ
        validatePreviousVersion(previousResumeId, currentUser);

        // 2. Lưu file vật lý với tên UUID ngẫu nhiên
        String storageKey = fileStorage.store(file);

        // 3. Tạo bản ghi resumes với trạng thái UPLOADED
        Resume resume = Resume.builder()
                .ownerId(currentUser.getId())
                .previousResumeId(previousResumeId)
                .originalFilename(file.getOriginalFilename())
                .storageKey(storageKey)
                .contentType(StringUtils.hasText(file.getContentType()) ? file.getContentType() : "application/pdf")
                .sizeBytes(file.getSize())
                .status(ResumeStatus.UPLOADED)
                .build();

        resume = resumeRepository.save(resume);
        log.info("Saved resume record: id={}, ownerId={}, filename='{}'", resume.getId(), currentUser.getId(), resume.getOriginalFilename());
        auditLogService.record(AuditAction.RESUME_UPLOADED, "RESUME", resume.getId(),
                Map.of("sizeBytes", resume.getSizeBytes(), "contentType", resume.getContentType()));

        // 4. Tạo tác vụ nền tracking tiến trình
        ProcessingTask task = taskTrackingService.createTask(TaskType.PARSE_RESUME, resume.getId(), currentUser.getId());

        Long resumeId = resume.getId();
        Long taskId = task.getId();

        // 5. Kích hoạt xử lý bất đồng bộ sau khi commit transaction đảm bảo DB đã lưu dữ liệu hoàn tất
        if (TransactionSynchronizationManager.isActualTransactionActive()) {
            TransactionSynchronizationManager.registerSynchronization(
                    new TransactionSynchronization() {
                        @Override
                        public void afterCommit() {
                            resumeAsyncListener.processResume(resumeId, taskId);
                        }
                    }
            );
        } else {
            resumeAsyncListener.processResume(resumeId, taskId);
        }

        return ResumeUploadResponse.builder()
                .resumeId(resume.getId())
                .taskId(task.getId())
                .status(ResumeStatus.UPLOADED)
                .originalFilename(resume.getOriginalFilename())
                .previousResumeId(resume.getPreviousResumeId())
                .build();
    }

    /** Bản cũ phải là CV của chính người upload; không tồn tại và không phải của mình trả cùng một lỗi. */
    private void validatePreviousVersion(Long previousResumeId, User currentUser) {
        if (previousResumeId == null) {
            return;
        }
        resumeRepository.findByIdAndOwnerId(previousResumeId, currentUser.getId())
                .orElseThrow(() -> new AppException(ErrorCode.INVALID_INPUT,
                        "previousResumeId must refer to one of your own resumes"));
    }

    @Override
    @Transactional(readOnly = true)
    public List<Resume> getReadyResumesForIndexing(int page, int size) {
        return resumeRepository.findByStatusOrderByIdAsc(ResumeStatus.READY, PageRequest.of(page, size)).getContent();
    }

    @Override
    @Transactional(readOnly = true)
    public long countReadyResumes() {
        return resumeRepository.countByStatus(ResumeStatus.READY);
    }

    /** Giới hạn độ dài chuỗi phiên bản khi duyệt, phòng dữ liệu vòng lặp. */
    private static final int MAX_VERSION_CHAIN = 50;

    @Override
    @Transactional(readOnly = true)
    public List<Resume> getVersionChain(Long id) {
        Resume current = getResumeAndCheckViewPermission(id);
        Long ownerId = current.getOwnerId();
        Set<Long> seen = new HashSet<>();
        seen.add(current.getId());

        // Lùi về các bản cũ hơn
        List<Resume> older = new ArrayList<>();
        Long prevId = current.getPreviousResumeId();
        while (prevId != null && seen.size() < MAX_VERSION_CHAIN && seen.add(prevId)) {
            Resume prev = resumeRepository.findById(prevId).orElse(null);
            if (prev == null || !ownerId.equals(prev.getOwnerId())) {
                break;
            }
            older.add(0, prev);
            prevId = prev.getPreviousResumeId();
        }

        // Tiến tới các bản mới hơn (nếu một bản có nhiều bản kế tiếp thì đi theo bản mới nhất)
        List<Resume> newer = new ArrayList<>();
        Resume cursor = current;
        while (seen.size() < MAX_VERSION_CHAIN) {
            Resume next = resumeRepository.findByPreviousResumeIdOrderByIdDesc(cursor.getId()).stream()
                    .filter(r -> ownerId.equals(r.getOwnerId()) && !seen.contains(r.getId()))
                    .findFirst().orElse(null);
            if (next == null) {
                break;
            }
            seen.add(next.getId());
            newer.add(next);
            cursor = next;
        }

        List<Resume> chain = new ArrayList<>(older);
        chain.add(current);
        chain.addAll(newer);
        return chain;
    }

    @Override
    @Transactional(readOnly = true)
    public List<ResumeResponse> getMyResumes() {
        User currentUser = securityUtils.getAuthenticatedUser();
        List<Resume> resumes = resumeRepository.findByOwnerIdOrderByCreatedAtDesc(currentUser.getId());
        return resumes.stream().map(this::toResumeResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public ResumeResponse getResumeById(Long id) {
        Resume resume = getResumeAndCheckViewPermission(id);
        assertNotBlindedForRecruiter(resume);
        return toResumeResponse(resume);
    }

    @Override
    @Transactional(readOnly = true)
    public Resource getResumeResource(Long id) {
        Resume resume = getResumeAndCheckViewPermission(id);
        assertNotBlindedForRecruiter(resume);
        return fileStorage.loadAsResource(resume.getStorageKey());
    }

    @Override
    @Transactional(readOnly = true)
    public Resume getResumeEntity(Long id) {
        return getResumeAndCheckViewPermission(id);
    }

    /** Hệ số lấy dư kết quả từ VectorStore trước khi lọc theo quyền sở hữu. */
    private static final int SEMANTIC_SEARCH_OVERSAMPLE = 5;
    private static final int SEMANTIC_SEARCH_MAX_CANDIDATES = 100;

    @Override
    @Transactional(readOnly = true)
    public List<SemanticSearchResultDto> semanticSearch(String query, int topK, double threshold) {
        User currentUser = securityUtils.getAuthenticatedUser();
        if (currentUser.getRole() != Role.RECRUITER && currentUser.getRole() != Role.ADMIN) {
            throw new AppException(ErrorCode.UNAUTHORIZED, "Semantic search is only available to recruiters");
        }

        if (currentUser.getRole() == Role.ADMIN) {
            return vectorStoreService.searchSimilar(query, topK, threshold);
        }

        // VectorStore tìm trên toàn bộ CV, nên lấy dư rồi lọc theo quyền sở hữu thật trong DB
        int candidateCount = Math.min(topK * SEMANTIC_SEARCH_OVERSAMPLE, SEMANTIC_SEARCH_MAX_CANDIDATES);
        List<SemanticSearchResultDto> candidates = vectorStoreService.searchSimilar(query, candidateCount, threshold);

        Set<Long> candidateIds = candidates.stream()
                .map(SemanticSearchResultDto::getResumeId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        if (candidateIds.isEmpty()) {
            return List.of();
        }

        Set<Long> ownedIds = resumeRepository.findAllById(candidateIds).stream()
                .filter(r -> Objects.equals(r.getOwnerId(), currentUser.getId()))
                .map(Resume::getId)
                .collect(Collectors.toSet());

        return candidates.stream()
                .filter(r -> r.getResumeId() != null && ownedIds.contains(r.getResumeId()))
                .limit(topK)
                .toList();
    }

    @Override
    @Transactional
    public ResumeResponse updateOpenToRecruiters(Long id, boolean open) {
        Resume resume = getResumeAndCheckDeletePermission(id);
        if (open && resume.getStatus() != ResumeStatus.READY) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Chỉ công khai được CV đã phân tích xong.");
        }
        resume.setOpenToRecruiters(open);
        log.info("Resume {} openToRecruiters={}", id, open);
        return toResumeResponse(resumeRepository.save(resume));
    }

    @Override
    @Transactional
    public void deleteResume(Long id) {
        Resume resume = getResumeAndCheckDeletePermission(id);

        // 1. Xóa file vật lý trên đĩa
        fileStorage.delete(resume.getStorageKey());

        // 2. Xóa vector trong VectorStore
        vectorStoreService.deleteResume(id);

        // 3. Cache Invalidation: Xóa toàn bộ match cache liên quan đến Resume này
        matchCacheService.evictByResumeId(id);

        // 4. Xóa bản ghi trong DB
        resumeRepository.delete(resume);
        log.info("Deleted resume successfully: id={}", id);
        auditLogService.record(AuditAction.RESUME_DELETED, "RESUME", id, Map.of("ownerId", resume.getOwnerId()));
    }

    /** Giới hạn kích thước trang và số kết quả semantic được xét (P4b, G35). */
    static final int MAX_PAGE_SIZE = 100;
    static final int SEMANTIC_CANDIDATES = 200;
    static final double SEMANTIC_THRESHOLD = 0.2;

    @Override
    @Transactional(readOnly = true)
    public PageResponse<ResumeResponse> searchTalentPool(String query, String skill, Integer minYears, int page, int size) {
        User currentUser = securityUtils.getAuthenticatedUser();
        boolean allAccess = currentUser.getRole() == Role.ADMIN;
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        int safePage = Math.max(page, 1);
        String skillPattern = StringUtils.hasText(skill) ? "%" + skill.trim().toLowerCase(Locale.ROOT) + "%" : null;
        Double minYearsValue = (minYears != null && minYears > 0) ? minYears.doubleValue() : null;

        if (!StringUtils.hasText(query)) {
            // F5a: lọc phạm vi / skill / số năm và phân trang ngay trong DB
            Page<Resume> result = resumeRepository.searchTalentPool(allAccess, currentUser.getId(),
                    skillPattern, minYearsValue, false, NO_IDS, PageRequest.of(safePage - 1, safeSize));
            return PageResponse.<ResumeResponse>builder()
                    .page(safePage)
                    .size(safeSize)
                    .totalElements(result.getTotalElements())
                    .totalPages(result.getTotalPages())
                    .items(toTalentPoolResponses(result.getContent()))
                    .build();
        }

        // Semantic search: lấy tối đa SEMANTIC_CANDIDATES CV gần nhất, rồi để SQL lọc theo quyền / skill / số năm
        Map<Long, Double> scoreByResumeId = new LinkedHashMap<>();
        for (SemanticSearchResultDto hit : vectorStoreService.searchSimilar(query.trim(), SEMANTIC_CANDIDATES, SEMANTIC_THRESHOLD)) {
            if (hit.getResumeId() != null) {
                scoreByResumeId.merge(hit.getResumeId(), hit.getSimilarityScore(), Math::max);
            }
        }
        if (scoreByResumeId.isEmpty()) {
            return PageResponse.<ResumeResponse>builder()
                    .page(safePage).size(safeSize).totalElements(0).totalPages(0).items(List.of()).build();
        }

        List<Resume> allowed = resumeRepository.searchTalentPool(allAccess, currentUser.getId(), skillPattern,
                minYearsValue, true, new ArrayList<>(scoreByResumeId.keySet()), Pageable.unpaged()).getContent();
        List<Resume> ranked = allowed.stream()
                .sorted(Comparator.comparing((Resume r) -> scoreByResumeId.getOrDefault(r.getId(), 0.0)).reversed())
                .toList();

        int from = Math.min((safePage - 1) * safeSize, ranked.size());
        int to = Math.min(from + safeSize, ranked.size());
        return PageResponse.<ResumeResponse>builder()
                .page(safePage)
                .size(safeSize)
                .totalElements(ranked.size())
                .totalPages((int) Math.ceil((double) ranked.size() / safeSize))
                .items(toTalentPoolResponses(ranked.subList(from, to)))
                .build();
    }

    /**
     * N14c: DTO của Kho ứng viên kèm ảnh chủ CV. Chỉ ứng viên đã bật "cho nhà tuyển dụng xem ảnh" mới có URL;
     * CV recruiter tự tải lên không có ảnh (người trong CV không phải chủ tài khoản).
     */
    private List<ResumeResponse> toTalentPoolResponses(List<Resume> resumes) {
        Set<Long> ownerIds = resumes.stream().map(Resume::getOwnerId).filter(Objects::nonNull).collect(Collectors.toSet());
        Map<Long, User> owners = ownerIds.isEmpty() ? Map.of() : userLookupService.findAllById(ownerIds).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));
        return resumes.stream().map(r -> {
            ResumeResponse response = toResumeResponse(r);
            User owner = owners.get(r.getOwnerId());
            if (owner != null && owner.getRole() == Role.CANDIDATE) {
                response.setOwnerAvatarUrl(AvatarUrls.forRecruiter(owner, false));
            }
            return response;
        }).toList();
    }

    /** IN () rỗng không hợp lệ trong SQL: dùng một id không tồn tại khi không lọc theo id. */
    private static final List<Long> NO_IDS = List.of(-1L);

    /**
     * F19: CV nằm trong screening ẩn danh của recruiter thì recruiter đó không xem được dữ liệu CV / file gốc
     * (kể cả khi chính họ upload), vì tên, email, ảnh nằm ngay trong đó. Tắt ẩn danh thì xem lại được.
     */
    private void assertNotBlindedForRecruiter(Resume resume) {
        User currentUser = securityUtils.getAuthenticatedUser();
        if (currentUser.getRole() == Role.RECRUITER && blindScreeningGuard.isHiddenFrom(resume.getId(), currentUser.getId())) {
            log.info("Blocked resume view in blind screening: resumeId={}, recruiterId={}", resume.getId(), currentUser.getId());
            throw new AppException(ErrorCode.UNAUTHORIZED,
                    "Hồ sơ đang nằm trong phiên sàng lọc ẩn danh. Tắt chế độ ẩn danh để xem.");
        }
    }

    private Resume getResumeAndCheckViewPermission(Long id) {
        Resume resume = resumeRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.RESUME_NOT_FOUND, "Resume not found with id: " + id));

        // Quy tắc xem CV (F14): chủ sở hữu, ADMIN, hoặc RECRUITER có JD mà CV này đã apply vào.
        // Trước đây mọi recruiter đều xem/tải được mọi CV.
        User currentUser = securityUtils.getAuthenticatedUser();
        boolean isOwner = Objects.equals(resume.getOwnerId(), currentUser.getId());
        boolean isAdmin = currentUser.getRole() == Role.ADMIN;
        boolean isRecruiterOfAppliedJd = currentUser.getRole() == Role.RECRUITER
                && jobDescriptionService.hasApplicationWithResumeToOwner(resume.getId(), currentUser.getId());
        // N28b: ứng viên đã công khai CV (đã phân tích xong) cho nhà tuyển dụng → recruiter xem được toàn bộ CV
        boolean isOpenToRecruiter = currentUser.getRole() == Role.RECRUITER
                && resume.isOpenToRecruiters() && resume.getStatus() == ResumeStatus.READY;

        if (!isOwner && !isAdmin && !isRecruiterOfAppliedJd && !isOpenToRecruiter) {
            log.warn("Access denied for viewing resume {}: requested by user {}", id, currentUser.getId());
            throw new AppException(ErrorCode.UNAUTHORIZED, "Bạn không có quyền xem thông tin hồ sơ này");
        }

        return resume;
    }

    private Resume getResumeAndCheckDeletePermission(Long id) {
        Resume resume = resumeRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.RESUME_NOT_FOUND, "Resume not found with id: " + id));

        User currentUser = securityUtils.getAuthenticatedUser();
        if (!Objects.equals(resume.getOwnerId(), currentUser.getId()) && currentUser.getRole() != Role.ADMIN) {
            log.warn("Access denied for deleting resume {}: requested by user {}", id, currentUser.getId());
            throw new AppException(ErrorCode.UNAUTHORIZED, "Bạn không có quyền xóa hồ sơ này");
        }

        return resume;
    }

    private ResumeResponse toResumeResponse(Resume resume) {
        ResumeStructuredData parsedData = null;
        if (StringUtils.hasText(resume.getParsedJson())) {
            try {
                parsedData = objectMapper.readValue(resume.getParsedJson(), ResumeStructuredData.class);
            } catch (JsonProcessingException e) {
                log.warn("Failed to parse parsedJson for resume id: {}", resume.getId(), e);
            }
        }

        return ResumeResponse.builder()
                .id(resume.getId())
                .ownerId(resume.getOwnerId())
                .screeningId(resume.getScreeningId())
                .previousResumeId(resume.getPreviousResumeId())
                .originalFilename(resume.getOriginalFilename())
                .contentType(resume.getContentType())
                .sizeBytes(resume.getSizeBytes())
                .rawText(resume.getRawText())
                .parsedData(parsedData)
                .status(resume.getStatus())
                .openToRecruiters(resume.isOpenToRecruiters())
                .createdAt(resume.getCreatedAt())
                .updatedAt(resume.getUpdatedAt())
                .build();
    }
}
