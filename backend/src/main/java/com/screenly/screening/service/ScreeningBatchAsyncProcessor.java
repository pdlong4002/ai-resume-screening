package com.screenly.screening.service;

import com.screenly.matching.service.MatchingService;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.resume.listener.ResumeAsyncListener;
import com.screenly.resume.service.ResumeLookupService;
import com.screenly.screening.enums.ScreeningStatus;
import com.screenly.screening.repository.ScreeningRepository;
import com.screenly.task.service.TaskTrackingService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executor;

/**
 * Xử lý batch screening ở background (F6 + P5, G29/G30):
 * <ol>
 *   <li>Mỗi CV được bóc tách (Tika + LLM + VectorStore) nếu chưa READY, rồi chấm điểm với JD của phiên.</li>
 *   <li>Các CV chạy <b>song song có giới hạn</b> trên {@code screeningItemExecutor} (mặc định 3 luồng).</li>
 *   <li>Sau mỗi CV, tiến độ (đã xử lý / lỗi / tổng) được ghi vào processing_tasks để frontend polling.</li>
 *   <li>Kết thúc: COMPLETED nếu không CV nào lỗi, PARTIAL nếu có CV lỗi, FAILED nếu tất cả đều lỗi.</li>
 * </ol>
 */
@Slf4j
@Component
public class ScreeningBatchAsyncProcessor {

    static final int MAX_ITEM_ATTEMPTS = 2;
    static final long RETRY_BACKOFF_MS = 1500L;

    private final ScreeningRepository screeningRepository;
    private final ResumeLookupService resumeLookupService;
    private final ResumeAsyncListener resumeAsyncListener;
    private final MatchingService matchingService;
    private final TaskTrackingService taskTrackingService;
    private final Executor itemExecutor;

    public ScreeningBatchAsyncProcessor(ScreeningRepository screeningRepository,
                                        ResumeLookupService resumeLookupService,
                                        ResumeAsyncListener resumeAsyncListener,
                                        MatchingService matchingService,
                                        TaskTrackingService taskTrackingService,
                                        @Qualifier("screeningItemExecutor") Executor itemExecutor) {
        this.screeningRepository = screeningRepository;
        this.resumeLookupService = resumeLookupService;
        this.resumeAsyncListener = resumeAsyncListener;
        this.matchingService = matchingService;
        this.taskTrackingService = taskTrackingService;
        this.itemExecutor = itemExecutor;
    }

    /** Bộ đếm tiến độ dùng chung giữa các luồng; ghi tiến độ theo thứ tự nên số liệu không bao giờ lùi. */
    private final class Progress {
        private final Long taskId;
        private final int total;
        private int done;
        private int failed;

        Progress(Long taskId, int total) {
            this.taskId = taskId;
            this.total = total;
        }

        synchronized void record(boolean success) {
            done++;
            if (!success) {
                failed++;
            }
            publish();
        }

        synchronized void publish() {
            if (taskId == null) {
                return;
            }
            try {
                taskTrackingService.updateProgress(taskId, done, failed, total);
            } catch (Exception e) {
                // Tiến độ chỉ để hiển thị: lỗi ghi tiến độ không được làm hỏng batch
                log.warn("Failed to update progress for task {}: {}", taskId, e.getClass().getSimpleName());
            }
        }

        synchronized int done() {
            return done;
        }

        synchronized int failed() {
            return failed;
        }
    }

    @Async("taskExecutor")
    public void processBatch(Long screeningId, Long jdId, List<Long> resumeIds, Long parentTaskId) {
        int total = resumeIds.size();
        log.info("Starting screening batch: screeningId={}, jdId={}, totalResumes={}, parentTaskId={}",
                screeningId, jdId, total, parentTaskId);

        Progress progress = new Progress(parentTaskId, total);
        try {
            if (parentTaskId != null) {
                taskTrackingService.updateRunning(parentTaskId);
            }
            progress.publish();

            CompletableFuture<?>[] futures = resumeIds.stream()
                    .map(resumeId -> CompletableFuture.runAsync(
                            () -> progress.record(processItem(resumeId, jdId)), itemExecutor))
                    .toArray(CompletableFuture[]::new);
            CompletableFuture.allOf(futures).join();

            finish(screeningId, parentTaskId, progress.done() - progress.failed(), progress.failed(), total);
        } catch (Exception e) {
            log.error("Catastrophic error in batch processor for screeningId={}", screeningId, e);
            updateScreeningStatus(screeningId, ScreeningStatus.FAILED);
            if (parentTaskId != null) {
                taskTrackingService.updateFailed(parentTaskId,
                        "Batch screening failed (" + e.getClass().getSimpleName() + ")");
            }
        }
    }

    /**
     * Bóc tách (nếu cần) và chấm điểm một CV, thử lại tối đa {@link #MAX_ITEM_ATTEMPTS} lần.
     * Idempotent: CV đã READY thì không bóc tách lại; matching trả về kết quả cũ nếu đã có.
     *
     * @return true nếu CV đã được chấm điểm thành công
     */
    boolean processItem(Long resumeId, Long jdId) {
        for (int attempt = 1; attempt <= MAX_ITEM_ATTEMPTS; attempt++) {
            try {
                Resume resume = resumeLookupService.findById(resumeId).orElse(null);
                if (resume != null && resume.getStatus() != ResumeStatus.READY) {
                    resumeAsyncListener.processResumeDirect(resumeId, null);
                    resume = resumeLookupService.findById(resumeId).orElse(null);
                }
                if (resume != null && resume.getStatus() == ResumeStatus.READY) {
                    matchingService.matchResumeWithJdInternal(resumeId, jdId);
                    return true;
                }
                log.warn("Batch item resumeId={} did not reach READY (status={}, attempt {}/{})",
                        resumeId, resume != null ? resume.getStatus() : "not found", attempt, MAX_ITEM_ATTEMPTS);
            } catch (Exception e) {
                log.warn("Batch item resumeId={} failed (attempt {}/{}): {}",
                        resumeId, attempt, MAX_ITEM_ATTEMPTS, e.getClass().getSimpleName());
            }
            if (attempt < MAX_ITEM_ATTEMPTS && !sleepBeforeRetry(attempt)) {
                return false;
            }
        }
        return false;
    }

    private boolean sleepBeforeRetry(int attempt) {
        try {
            Thread.sleep(RETRY_BACKOFF_MS * attempt);
            return true;
        } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
            return false;
        }
    }

    private void finish(Long screeningId, Long parentTaskId, int success, int failed, int total) {
        ScreeningStatus status = failed == 0 ? ScreeningStatus.COMPLETED
                : success == 0 ? ScreeningStatus.FAILED
                : ScreeningStatus.PARTIAL;
        updateScreeningStatus(screeningId, status);

        if (parentTaskId != null) {
            if (status == ScreeningStatus.FAILED) {
                taskTrackingService.updateFailed(parentTaskId, "All " + total + " resume(s) failed to process");
            } else {
                // PARTIAL vẫn là DONE ở mức task; số CV lỗi nằm trong progressFailed
                taskTrackingService.updateCompleted(parentTaskId);
            }
        }
        log.info("Completed screening batch: screeningId={}, status={}, success={}, failed={}, total={}",
                screeningId, status, success, failed, total);
    }

    private void updateScreeningStatus(Long screeningId, ScreeningStatus status) {
        screeningRepository.findById(screeningId).ifPresent(screening -> {
            screening.setStatus(status);
            screeningRepository.save(screening);
        });
    }
}
