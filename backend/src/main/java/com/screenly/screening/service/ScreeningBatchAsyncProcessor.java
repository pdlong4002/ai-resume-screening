package com.screenly.screening.service;

import com.screenly.matching.service.MatchingService;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.resume.listener.ResumeAsyncListener;
import com.screenly.resume.repository.ResumeRepository;
import com.screenly.screening.entity.Screening;
import com.screenly.screening.enums.ScreeningStatus;
import com.screenly.screening.repository.ScreeningRepository;
import com.screenly.task.service.TaskTrackingService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class ScreeningBatchAsyncProcessor {

    private final ScreeningRepository screeningRepository;
    private final ResumeRepository resumeRepository;
    private final ResumeAsyncListener resumeAsyncListener;
    private final MatchingService matchingService;
    private final TaskTrackingService taskTrackingService;

    /**
     * Xử lý hàng loạt CV trong background:
     * 1. Phân tích bóc tách từng CV (Tika + LLM + VectorStore)
     * 2. Tự động tính điểm so khớp với JD của chiến dịch
     * 3. Cập nhật trạng thái phiên sàng lọc sang COMPLETED
     */
    @Async("taskExecutor")
    public void processBatch(Long screeningId, Long jdId, List<Long> resumeIds, Long parentTaskId) {
        log.info("Starting screening batch async processing: screeningId={}, jdId={}, totalResumes={}, parentTaskId={}",
                screeningId, jdId, resumeIds.size(), parentTaskId);

        if (parentTaskId != null) {
            taskTrackingService.updateRunning(parentTaskId);
        }

        try {
            int successCount = 0;
            int failedCount = 0;

            for (int i = 0; i < resumeIds.size(); i++) {
                Long resumeId = resumeIds.get(i);
                log.info("Batch [{}/{}]: Processing resumeId={}", i + 1, resumeIds.size(), resumeId);

                boolean itemSuccess = false;
                int itemAttempts = 0;
                int maxItemAttempts = 2;

                while (!itemSuccess && itemAttempts < maxItemAttempts) {
                    itemAttempts++;
                    try {
                        // 1. Phân tích nội dung và vector embeddings (Idempotent: chỉ chạy trích xuất nếu chưa READY)
                        Resume resume = resumeRepository.findById(resumeId).orElse(null);
                        if (resume != null && resume.getStatus() != ResumeStatus.READY) {
                            resumeAsyncListener.processResumeDirect(resumeId, null);
                            resume = resumeRepository.findById(resumeId).orElse(null);
                        }

                        // 2. Kiểm tra nếu resume đã READY thì thực hiện matching với JD (Idempotent qua MatchingService)
                        if (resume != null && resume.getStatus() == ResumeStatus.READY) {
                            matchingService.matchResumeWithJdInternal(resumeId, jdId);
                            successCount++;
                            itemSuccess = true;
                            log.info("Batch [{}/{}]: Successfully matched resumeId={} with jdId={}",
                                    i + 1, resumeIds.size(), resumeId, jdId);
                        } else {
                            log.warn("Batch [{}/{}]: ResumeId={} did not reach READY status (current: {}, attempt {}/{})",
                                    i + 1, resumeIds.size(), resumeId, resume != null ? resume.getStatus() : "null", itemAttempts, maxItemAttempts);
                            if (itemAttempts >= maxItemAttempts) {
                                failedCount++;
                            }
                        }
                    } catch (Exception itemEx) {
                        log.warn("Batch [{}/{}]: Attempt {} failed for resumeId={}: {}",
                                i + 1, resumeIds.size(), itemAttempts, resumeId, itemEx.getMessage());
                        if (itemAttempts < maxItemAttempts) {
                            try {
                                Thread.sleep(1500L * itemAttempts);
                            } catch (InterruptedException ie) {
                                Thread.currentThread().interrupt();
                                break;
                            }
                        } else {
                            failedCount++;
                            log.error("Batch [{}/{}]: Exhausted all attempts for resumeId={}: {}",
                                    i + 1, resumeIds.size(), resumeId, itemEx.getMessage(), itemEx);
                        }
                    }
                }
            }

            // Cập nhật trạng thái chiến dịch sàng lọc sang COMPLETED
            Screening screening = screeningRepository.findById(screeningId).orElse(null);
            if (screening != null) {
                screening.setStatus(ScreeningStatus.COMPLETED);
                screeningRepository.save(screening);
            }

            if (parentTaskId != null) {
                taskTrackingService.updateCompleted(parentTaskId);
            }

            log.info("Completed screening batch: screeningId={}, success={}, failed={}",
                    screeningId, successCount, failedCount);

        } catch (Exception e) {
            log.error("Catastrophic error in batch async processor for screeningId={}: {}", screeningId, e.getMessage(), e);
            if (parentTaskId != null) {
                taskTrackingService.updateFailed(parentTaskId, "Batch screening failed: " + e.getMessage());
            }
        }
    }
}
