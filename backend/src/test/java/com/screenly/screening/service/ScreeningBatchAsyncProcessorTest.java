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
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Batch screening (G29/G30): trạng thái COMPLETED / PARTIAL / FAILED, tiến độ, và giới hạn số CV chạy song song.
 * processBatch được gọi trực tiếp (không qua proxy @Async) nên chạy đồng bộ trong test.
 */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class ScreeningBatchAsyncProcessorTest {

    private static final long SCREENING_ID = 1L;
    private static final long JD_ID = 2L;
    private static final long TASK_ID = 3L;

    @Mock private ScreeningRepository screeningRepository;
    @Mock private ResumeRepository resumeRepository;
    @Mock private ResumeAsyncListener resumeAsyncListener;
    @Mock private MatchingService matchingService;
    @Mock private TaskTrackingService taskTrackingService;

    private ThreadPoolTaskExecutor executor;
    private ScreeningBatchAsyncProcessor processor;
    private Screening screening;

    @BeforeEach
    void setUp() {
        executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(2);
        executor.setMaxPoolSize(2);
        executor.initialize();
        processor = new ScreeningBatchAsyncProcessor(screeningRepository, resumeRepository,
                resumeAsyncListener, matchingService, taskTrackingService, executor);

        screening = Screening.builder().id(SCREENING_ID).status(ScreeningStatus.PENDING).build();
        when(screeningRepository.findById(SCREENING_ID)).thenReturn(Optional.of(screening));
        // Mọi CV đều đã READY (không cần bóc tách lại)
        when(resumeRepository.findById(anyLong())).thenAnswer(inv -> Optional.of(
                Resume.builder().id(inv.getArgument(0)).status(ResumeStatus.READY).build()));
    }

    @AfterEach
    void tearDown() {
        executor.shutdown();
    }

    @Test
    void allItemsSucceed_ScreeningCompleted_TaskDone_ProgressComplete() {
        processor.processBatch(SCREENING_ID, JD_ID, List.of(10L, 11L, 12L), TASK_ID);

        assertThat(screening.getStatus()).isEqualTo(ScreeningStatus.COMPLETED);
        verify(taskTrackingService).updateCompleted(TASK_ID);
        verify(taskTrackingService, never()).updateFailed(anyLong(), anyString());
        verify(taskTrackingService).updateProgress(TASK_ID, 0, 0, 3);
        verify(taskTrackingService).updateProgress(TASK_ID, 3, 0, 3);
    }

    @Test
    void someItemsFail_ScreeningPartial_FailedCountReported() {
        when(matchingService.matchResumeWithJdInternal(eq(11L), eq(JD_ID)))
                .thenThrow(new IllegalStateException("LLM down"));

        processor.processBatch(SCREENING_ID, JD_ID, List.of(10L, 11L, 12L), TASK_ID);

        assertThat(screening.getStatus()).isEqualTo(ScreeningStatus.PARTIAL);
        verify(taskTrackingService).updateCompleted(TASK_ID);
        verify(taskTrackingService).updateProgress(TASK_ID, 3, 1, 3);
        // CV lỗi được thử lại đúng MAX_ITEM_ATTEMPTS lần
        verify(matchingService, times(ScreeningBatchAsyncProcessor.MAX_ITEM_ATTEMPTS))
                .matchResumeWithJdInternal(11L, JD_ID);
    }

    @Test
    void allItemsFail_ScreeningFailed_TaskFailed() {
        when(matchingService.matchResumeWithJdInternal(anyLong(), eq(JD_ID)))
                .thenThrow(new IllegalStateException("LLM down"));

        processor.processBatch(SCREENING_ID, JD_ID, List.of(10L, 11L), TASK_ID);

        assertThat(screening.getStatus()).isEqualTo(ScreeningStatus.FAILED);
        verify(taskTrackingService).updateFailed(eq(TASK_ID), anyString());
        verify(taskTrackingService, never()).updateCompleted(anyLong());
        verify(taskTrackingService).updateProgress(TASK_ID, 2, 2, 2);
    }

    @Test
    void itemsRunInParallel_ButNeverMoreThanPoolSize() {
        AtomicInteger running = new AtomicInteger();
        AtomicInteger maxRunning = new AtomicInteger();
        when(matchingService.matchResumeWithJdInternal(anyLong(), eq(JD_ID))).thenAnswer(inv -> {
            int now = running.incrementAndGet();
            maxRunning.accumulateAndGet(now, Math::max);
            Thread.sleep(50);
            running.decrementAndGet();
            return null;
        });

        processor.processBatch(SCREENING_ID, JD_ID, List.of(10L, 11L, 12L, 13L, 14L, 15L), TASK_ID);

        assertThat(maxRunning.get()).isEqualTo(2);
        assertThat(screening.getStatus()).isEqualTo(ScreeningStatus.COMPLETED);
    }

    @Test
    void progressNeverGoesBackwards() {
        processor.processBatch(SCREENING_ID, JD_ID, List.of(10L, 11L, 12L, 13L), TASK_ID);

        ArgumentCaptor<Integer> done = ArgumentCaptor.forClass(Integer.class);
        verify(taskTrackingService, atLeastOnce()).updateProgress(eq(TASK_ID), done.capture(), anyInt(), eq(4));
        assertThat(done.getAllValues()).isSorted().containsExactly(0, 1, 2, 3, 4);
    }

    @Test
    void resumeNotReady_IsParsedFirst() {
        when(resumeRepository.findById(10L))
                .thenReturn(Optional.of(Resume.builder().id(10L).status(ResumeStatus.UPLOADED).build()))
                .thenReturn(Optional.of(Resume.builder().id(10L).status(ResumeStatus.READY).build()));

        processor.processBatch(SCREENING_ID, JD_ID, List.of(10L), TASK_ID);

        verify(resumeAsyncListener).processResumeDirect(10L, null);
        verify(matchingService).matchResumeWithJdInternal(10L, JD_ID);
        assertThat(screening.getStatus()).isEqualTo(ScreeningStatus.COMPLETED);
        verify(screeningRepository, atLeastOnce()).save(any(Screening.class));
    }
}
