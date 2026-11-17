package com.screenly.matching.service;

import com.screenly.ai.service.VectorStoreService;
import com.screenly.audit.enums.AuditAction;
import com.screenly.audit.service.AuditLogService;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.service.JobDescriptionService;
import com.screenly.matching.dto.response.ReindexResponse;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.service.ResumeService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.List;
import java.util.Map;
import java.util.concurrent.Executor;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * F1c (G07): index lại mọi CV READY và mọi JD vào vector store (Redis).
 * Dùng khi dữ liệu có trước lúc bật Redis VectorStore, hoặc sau khi xóa index. Ghi đè theo id tài liệu
 * ({@code resume:{id}}, {@code jd:{id}}) nên chạy lại nhiều lần vẫn an toàn. Chạy nền, mỗi lúc chỉ một lượt.
 */
@Slf4j
@Service
public class VectorReindexService {

    static final int PAGE_SIZE = 50;

    private final ResumeService resumeService;
    private final JobDescriptionService jobDescriptionService;
    private final VectorStoreService vectorStoreService;
    private final AuditLogService auditLogService;
    private final Executor taskExecutor;
    private final AtomicBoolean running = new AtomicBoolean(false);

    public VectorReindexService(ResumeService resumeService,
                                JobDescriptionService jobDescriptionService,
                                VectorStoreService vectorStoreService,
                                AuditLogService auditLogService,
                                @Qualifier("taskExecutor") Executor taskExecutor) {
        this.resumeService = resumeService;
        this.jobDescriptionService = jobDescriptionService;
        this.vectorStoreService = vectorStoreService;
        this.auditLogService = auditLogService;
        this.taskExecutor = taskExecutor;
    }

    /** Bắt đầu index lại ở nền; trả về số CV/JD sẽ được xử lý. Đang chạy thì từ chối. */
    public ReindexResponse startReindex() {
        if (!running.compareAndSet(false, true)) {
            throw new AppException(ErrorCode.INVALID_INPUT, "A vector store reindex is already running");
        }
        try {
            long resumes = resumeService.countReadyResumes();
            long jds = jobDescriptionService.countJobDescriptions();
            auditLogService.record(AuditAction.VECTOR_REINDEX_STARTED, "VECTOR_STORE", null,
                    Map.of("resumes", resumes, "jds", jds));
            taskExecutor.execute(this::runGuarded);
            return ReindexResponse.builder().resumes(resumes).jds(jds).build();
        } catch (RuntimeException e) {
            running.set(false);
            throw e;
        }
    }

    boolean isRunning() {
        return running.get();
    }

    private void runGuarded() {
        try {
            reindexAll();
        } catch (Exception e) {
            log.error("Vector store reindex failed", e);
        } finally {
            running.set(false);
        }
    }

    /** Index lại toàn bộ, từng trang. Package-private để test chạy đồng bộ. */
    int[] reindexAll() {
        int resumes = 0;
        for (int page = 0; ; page++) {
            List<Resume> batch = resumeService.getReadyResumesForIndexing(page, PAGE_SIZE);
            for (Resume r : batch) {
                if (StringUtils.hasText(r.getRawText())) {
                    vectorStoreService.saveResume(r.getId(), r.getRawText(),
                            Map.of("ownerId", r.getOwnerId(), "originalFilename", r.getOriginalFilename()));
                    resumes++;
                }
            }
            if (batch.size() < PAGE_SIZE) {
                break;
            }
        }

        int jds = 0;
        for (int page = 0; ; page++) {
            List<JobDescription> batch = jobDescriptionService.getJobDescriptionsForIndexing(page, PAGE_SIZE);
            for (JobDescription jd : batch) {
                if (StringUtils.hasText(jd.getRawText())) {
                    vectorStoreService.saveJobDescription(jd.getId(), jd.getRawText(),
                            Map.of("ownerId", jd.getOwnerId(), "title", jd.getTitle()));
                    jds++;
                }
            }
            if (batch.size() < PAGE_SIZE) {
                break;
            }
        }
        log.info("Vector store reindex finished: resumes={}, jds={}", resumes, jds);
        return new int[]{resumes, jds};
    }
}
