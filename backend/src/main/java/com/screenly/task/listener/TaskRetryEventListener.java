package com.screenly.task.listener;

import com.screenly.resume.listener.ResumeAsyncListener;
import com.screenly.screening.entity.Screening;
import com.screenly.screening.entity.ScreeningItem;
import com.screenly.screening.repository.ScreeningItemRepository;
import com.screenly.screening.repository.ScreeningRepository;
import com.screenly.screening.service.ScreeningBatchAsyncProcessor;
import com.screenly.task.event.TaskRetryEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class TaskRetryEventListener {

    private final ResumeAsyncListener resumeAsyncListener;
    private final ScreeningBatchAsyncProcessor screeningBatchAsyncProcessor;
    private final ScreeningRepository screeningRepository;
    private final ScreeningItemRepository screeningItemRepository;

    @Async("taskExecutor")
    @EventListener
    public void onTaskRetry(TaskRetryEvent event) {
        log.info("Received TaskRetryEvent: taskId={}, refId={}, type={}", event.taskId(), event.refId(), event.type());

        switch (event.type()) {
            case PARSE_RESUME -> {
                resumeAsyncListener.processResume(event.refId(), event.taskId());
            }
            case SCREENING_BATCH -> {
                Screening screening = screeningRepository.findById(event.refId()).orElse(null);
                if (screening != null) {
                    List<Long> resumeIds = screeningItemRepository.findByScreeningIdOrderByCreatedAtDesc(screening.getId())
                            .stream()
                            .map(ScreeningItem::getResumeId)
                            .toList();
                    log.info("Retrying screening batch for screeningId={}, total resumes={}", screening.getId(), resumeIds.size());
                    screeningBatchAsyncProcessor.processBatch(screening.getId(), screening.getJdId(), resumeIds, event.taskId());
                } else {
                    log.error("Cannot retry screening batch: Screening id={} not found", event.refId());
                }
            }
            default -> log.warn("No specific retry handler configured for TaskType: {}", event.type());
        }
    }
}
