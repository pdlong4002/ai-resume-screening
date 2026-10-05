package com.screenly.resume.service;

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
import com.screenly.storage.FileStorage;
import com.screenly.storage.FileValidator;
import com.screenly.task.entity.ProcessingTask;
import com.screenly.task.enums.TaskType;
import com.screenly.task.service.TaskTrackingService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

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
    private final com.screenly.matching.service.MatchCacheService matchCacheService;

    @Override
    public ResumeUploadResponse uploadResume(MultipartFile file) {
        // 1. Kiểm tra tính hợp lệ của file (MIME, Magic bytes, kích thước <= 5MB)
        fileValidator.validate(file);

        User currentUser = securityUtils.getAuthenticatedUser();

        // 2. Lưu file vật lý với tên UUID ngẫu nhiên
        String storageKey = fileStorage.store(file);

        // 3. Tạo bản ghi resumes với trạng thái UPLOADED
        Resume resume = Resume.builder()
                .ownerId(currentUser.getId())
                .originalFilename(file.getOriginalFilename())
                .storageKey(storageKey)
                .contentType(StringUtils.hasText(file.getContentType()) ? file.getContentType() : "application/pdf")
                .sizeBytes(file.getSize())
                .status(ResumeStatus.UPLOADED)
                .build();

        resume = resumeRepository.save(resume);
        log.info("Saved resume record: id={}, ownerId={}, filename='{}'", resume.getId(), currentUser.getId(), resume.getOriginalFilename());

        // 4. Tạo tác vụ nền tracking tiến trình
        ProcessingTask task = taskTrackingService.createTask(TaskType.PARSE_RESUME, resume.getId(), currentUser.getId());

        // 5. Kích hoạt xử lý bất đồng bộ (Tika extract + LLM parse + VectorStore indexing)
        resumeAsyncListener.processResume(resume.getId(), task.getId());

        return ResumeUploadResponse.builder()
                .resumeId(resume.getId())
                .taskId(task.getId())
                .status(ResumeStatus.UPLOADED)
                .originalFilename(resume.getOriginalFilename())
                .build();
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
        Resume resume = getResumeAndCheckOwnership(id);
        return toResumeResponse(resume);
    }

    @Override
    @Transactional
    public void deleteResume(Long id) {
        Resume resume = getResumeAndCheckOwnership(id);

        // 1. Xóa file vật lý trên đĩa
        fileStorage.delete(resume.getStorageKey());

        // 2. Xóa vector trong VectorStore
        vectorStoreService.deleteDocument("resume:" + id);

        // 3. Cache Invalidation: Xóa toàn bộ match cache liên quan đến Resume này
        matchCacheService.evictByResumeId(id);

        // 4. Xóa bản ghi trong DB
        resumeRepository.delete(resume);
        log.info("Deleted resume successfully: id={}", id);
    }

    private Resume getResumeAndCheckOwnership(Long id) {
        Resume resume = resumeRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.RESUME_NOT_FOUND, "Resume not found with id: " + id));

        User currentUser = securityUtils.getAuthenticatedUser();
        if (!resume.getOwnerId().equals(currentUser.getId()) && currentUser.getRole() != Role.ADMIN) {
            log.warn("Access denied for resume {}: requested by user {}", id, currentUser.getId());
            throw new AppException(ErrorCode.UNAUTHORIZED);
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
                .originalFilename(resume.getOriginalFilename())
                .contentType(resume.getContentType())
                .sizeBytes(resume.getSizeBytes())
                .rawText(resume.getRawText())
                .parsedData(parsedData)
                .status(resume.getStatus())
                .createdAt(resume.getCreatedAt())
                .updatedAt(resume.getUpdatedAt())
                .build();
    }
}
