package com.screenly.task.listener;

import com.screenly.resume.listener.ResumeAsyncListener;
import com.screenly.screening.service.ScreeningService;
import com.screenly.task.event.TaskRetryEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;


@Slf4j
@Component
@RequiredArgsConstructor
public class TaskRetryEventListener {

    private final ResumeAsyncListener resumeAsyncListener;
    private final ScreeningService screeningService;

    @Async("taskExecutor")
    @EventListener
    public void onTaskRetry(TaskRetryEvent event) {
        log.info("Received TaskRetryEvent: taskId={}, refId={}, type={}", event.taskId(), event.refId(), event.type());

        switch (event.type()) {
            case PARSE_RESUME -> {
                resumeAsyncListener.processResume(event.refId(), event.taskId());
            }
            case SCREENING_BATCH -> screeningService.retryBatch(event.refId(), event.taskId());
            default -> log.warn("No specific retry handler configured for TaskType: {}", event.type());
        }
    }
}
