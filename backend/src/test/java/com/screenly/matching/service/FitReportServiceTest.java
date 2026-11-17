package com.screenly.matching.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.jd.event.JobApplicationSubmittedEvent;
import com.screenly.matching.dto.response.FitSummary;
import com.screenly.matching.entity.MatchResult;
import com.screenly.matching.repository.MatchResultRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Fit Report cho hồ sơ ứng tuyển (G22). */
@ExtendWith(MockitoExtension.class)
class FitReportServiceTest {

    @Mock private MatchResultRepository matchResultRepository;
    @Mock private MatchingService matchingService;

    private FitReportServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new FitReportServiceImpl(matchResultRepository, matchingService, new ObjectMapper());
    }

    private static MatchResult match(long id, long resumeId, int score, String breakdown, String claimed, Integer claimedScore) {
        return MatchResult.builder().id(id).resumeId(resumeId).jdId(9L).score(score)
                .breakdown(breakdown).explanation("{}").claimedSkills(claimed).claimedScore(claimedScore)
                .formulaVersion("v2").build();
    }

    @Test
    void latestByResume_UsesNewestRowPerResume_AndSummarizesBreakdown() {
        String breakdown = "{\"matched\":[\"Java\",\"Spring Boot\"],\"missing\":[\"Kubernetes\"]}";
        when(matchResultRepository.findByResumeIdInAndJdId(anyCollection(), eq(9L))).thenReturn(List.of(
                match(1L, 100L, 40, "{}", null, null),                       // dòng cũ (v1)
                match(5L, 100L, 72, breakdown, "[\"Docker\"]", 78),            // dòng mới nhất
                match(3L, 200L, 55, "{\"matched\":[],\"missing\":[]}", null, null)));

        Map<Long, FitSummary> fits = service.latestByResume(9L, List.of(100L, 200L, 300L));

        FitSummary fit = fits.get(100L);
        assertThat(fit.getMatchId()).isEqualTo(5L);
        assertThat(fit.getScore()).isEqualTo(72);
        assertThat(fit.getScoreWithClaims()).isEqualTo(78);
        assertThat(fit.getMatchedCount()).isEqualTo(2);
        assertThat(fit.getMissingSkills()).containsExactly("Kubernetes");
        assertThat(fit.getClaimedSkills()).containsExactly("Docker");
        assertThat(fits.get(200L).getScore()).isEqualTo(55);
        assertThat(fits).doesNotContainKey(300L); // CV chưa được match
    }

    @Test
    void latestByResume_EmptyInput_ReturnsEmpty() {
        assertThat(service.latestByResume(9L, List.of())).isEmpty();
    }

    @Test
    void applicationSubmitted_CreatesMatch() {
        service.onApplicationSubmitted(new JobApplicationSubmittedEvent(1L, 100L, 9L));

        verify(matchingService).matchResumeWithJdInternal(100L, 9L);
    }

    @Test
    void ensureMatch_ResumeNotReady_IsIgnored() {
        when(matchingService.matchResumeWithJdInternal(100L, 9L))
                .thenThrow(new AppException(ErrorCode.INVALID_INPUT, "Resume must be READY"));

        assertThatCode(() -> service.ensureMatch(100L, 9L)).doesNotThrowAnyException();
    }
}
