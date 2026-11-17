package com.screenly.matching.service;

import com.screenly.ai.service.VectorStoreService;
import com.screenly.audit.service.AuditLogService;
import com.screenly.common.exception.AppException;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.service.JobDescriptionService;
import com.screenly.matching.dto.response.ReindexResponse;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.service.ResumeService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Executor;
import java.util.stream.LongStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyMap;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class VectorReindexServiceTest {

    @Mock private ResumeService resumeService;
    @Mock private JobDescriptionService jobDescriptionService;
    @Mock private VectorStoreService vectorStoreService;
    @Mock private AuditLogService auditLogService;

    /** Executor giữ lại công việc thay vì chạy, để test điều khiển thời điểm chạy. */
    private final List<Runnable> queued = new ArrayList<>();
    private final Executor executor = queued::add;
    private VectorReindexService service;

    @BeforeEach
    void setUp() {
        service = new VectorReindexService(resumeService, jobDescriptionService, vectorStoreService,
                auditLogService, executor);
    }

    private static Resume resume(long id, String text) {
        return Resume.builder().id(id).ownerId(1L).originalFilename("cv" + id + ".pdf").rawText(text).build();
    }

    @Test
    void reindexAll_PagesThroughEverything_SkipsEmptyText() {
        List<Resume> fullPage = LongStream.rangeClosed(1, VectorReindexService.PAGE_SIZE)
                .mapToObj(id -> resume(id, "text " + id)).toList();
        when(resumeService.getReadyResumesForIndexing(0, VectorReindexService.PAGE_SIZE)).thenReturn(fullPage);
        when(resumeService.getReadyResumesForIndexing(1, VectorReindexService.PAGE_SIZE))
                .thenReturn(List.of(resume(51L, "last"), resume(52L, "  ")));
        when(jobDescriptionService.getJobDescriptionsForIndexing(0, VectorReindexService.PAGE_SIZE))
                .thenReturn(List.of(JobDescription.builder().id(7L).ownerId(2L).title("Backend").rawText("Java").build()));

        int[] counts = service.reindexAll();

        assertThat(counts).containsExactly(VectorReindexService.PAGE_SIZE + 1, 1);
        verify(vectorStoreService, times(VectorReindexService.PAGE_SIZE + 1)).saveResume(anyLong(), anyString(), anyMap());
        verify(vectorStoreService, never()).saveResume(eq(52L), anyString(), anyMap());
        verify(vectorStoreService).saveJobDescription(eq(7L), eq("Java"), anyMap());
    }

    @Test
    void startReindex_ReturnsCounts_RejectsSecondRunUntilFirstFinishes() {
        when(resumeService.countReadyResumes()).thenReturn(3L);
        when(jobDescriptionService.countJobDescriptions()).thenReturn(2L);

        ReindexResponse response = service.startReindex();

        assertThat(response.getResumes()).isEqualTo(3L);
        assertThat(response.getJds()).isEqualTo(2L);
        assertThat(service.isRunning()).isTrue();
        assertThatThrownBy(service::startReindex).isInstanceOf(AppException.class);

        queued.getFirst().run();   // chạy xong (dữ liệu trống) -> mở khóa
        assertThat(service.isRunning()).isFalse();
        service.startReindex();
    }
}
