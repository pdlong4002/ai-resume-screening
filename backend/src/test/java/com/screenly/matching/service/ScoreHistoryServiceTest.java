package com.screenly.matching.service;

import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.jd.service.JobDescriptionService;
import com.screenly.matching.config.MatchingProperties;
import com.screenly.matching.dto.response.ScoreHistoryResponse;
import com.screenly.matching.dto.response.ScoreHistoryResponse.JdSeries;
import com.screenly.matching.dto.response.ScoreHistoryResponse.Point;
import com.screenly.matching.entity.MatchResult;
import com.screenly.matching.repository.MatchResultRepository;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.service.ResumeService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ScoreHistoryServiceTest {

    @Mock private ResumeService resumeService;
    @Mock private JobDescriptionService jobDescriptionService;
    @Mock private MatchResultRepository matchResultRepository;
    @Mock private MatchingService matchingService;

    private final MatchingProperties properties = new MatchingProperties();
    private ScoreHistoryServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new ScoreHistoryServiceImpl(resumeService, jobDescriptionService, matchResultRepository,
                matchingService, properties);
    }

    private static Resume resume(long id) {
        return Resume.builder().id(id).ownerId(1L).originalFilename("v" + id + ".pdf").build();
    }

    private static MatchResult match(long id, long resumeId, long jdId, int score) {
        return MatchResult.builder().id(id).resumeId(resumeId).jdId(jdId).score(score).formulaVersion("v2").build();
    }

    @Test
    void getHistory_GroupsByJd_OrdersByVersion_UsesNewestRowPerPair_DropsDeletedJds() {
        when(resumeService.getVersionChain(11L)).thenReturn(List.of(resume(10L), resume(11L)));
        when(matchResultRepository.findByResumeIdIn(any())).thenReturn(List.of(
                match(3L, 11L, 100L, 78),
                match(1L, 10L, 100L, 52),
                match(2L, 10L, 100L, 40),  // dòng mới hơn của cặp (v1, JD 100) -> dùng dòng này
                match(4L, 10L, 200L, 60),
                match(5L, 11L, 300L, 90))); // JD 300 đã bị xóa
        when(jobDescriptionService.getTitles(any())).thenReturn(Map.of(100L, "Backend", 200L, "Data"));

        ScoreHistoryResponse history = service.getHistory(11L);

        assertThat(history.getVersions()).extracting(ScoreHistoryResponse.Version::getVersion).containsExactly(1, 2);
        assertThat(history.getSeries()).extracting(JdSeries::getJdId).containsExactly(100L, 200L);
        JdSeries backend = history.getSeries().getFirst();
        assertThat(backend.getJdTitle()).isEqualTo("Backend");
        assertThat(backend.getPoints()).extracting(Point::getVersion).containsExactly(1, 2);
        assertThat(backend.getPoints()).extracting(Point::getScore).containsExactly(40, 78);
    }

    @Test
    void getHistory_PermissionErrorFromResumeService_Propagates() {
        when(resumeService.getVersionChain(5L)).thenThrow(new AppException(ErrorCode.UNAUTHORIZED, "no"));

        assertThatThrownBy(() -> service.getHistory(5L))
                .isInstanceOf(AppException.class);
    }

    @Test
    void rematchNewVersion_MatchesRecentJdsWithinLimit_SkipsFailures() {
        properties.setRematchLimit(10);
        when(matchResultRepository.findRecentJdIdsByResumeId(eq(10L), argThat((Pageable p) -> p.getPageSize() == 10)))
                .thenReturn(List.of(100L, 200L, 300L));
        // lenient: gọi với JD khác không bị strict stubs coi là lỗi (code nuốt exception như một lần match lỗi)
        lenient().when(matchingService.matchResumeWithJdInternal(11L, 200L)).thenThrow(new RuntimeException("LLM down"));

        int done = service.rematchNewVersion(11L, 10L);

        assertThat(done).isEqualTo(2);
        verify(matchingService).matchResumeWithJdInternal(11L, 100L);
        verify(matchingService).matchResumeWithJdInternal(11L, 300L);
    }

    @Test
    void rematchNewVersion_LimitZero_DoesNothing() {
        properties.setRematchLimit(0);

        assertThat(service.rematchNewVersion(11L, 10L)).isZero();
        verify(matchingService, never()).matchResumeWithJdInternal(anyLong(), anyLong());
    }
}
