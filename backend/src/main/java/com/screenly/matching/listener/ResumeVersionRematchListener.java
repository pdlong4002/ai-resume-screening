package com.screenly.matching.listener;

import com.screenly.matching.service.ScoreHistoryService;
import com.screenly.resume.listener.ResumeVersionReadyEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

/** N10a: bản CV mới đã READY -> match lại với các JD bản cũ đã match, chạy nền để không chặn pipeline CV. */
@Slf4j
@Component
@RequiredArgsConstructor
public class ResumeVersionRematchListener {

    private final ScoreHistoryService scoreHistoryService;

    @Async("taskExecutor")
    @EventListener
    public void onResumeVersionReady(ResumeVersionReadyEvent event) {
        try {
            scoreHistoryService.rematchNewVersion(event.resumeId(), event.previousResumeId());
        } catch (Exception e) {
            log.error("Re-match for new resume version failed: resumeId={}", event.resumeId(), e);
        }
    }
}
