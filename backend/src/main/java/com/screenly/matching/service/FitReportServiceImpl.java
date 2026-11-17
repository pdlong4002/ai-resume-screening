package com.screenly.matching.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.screenly.common.exception.AppException;
import com.screenly.common.utils.JsonColumns;
import com.screenly.jd.event.JobApplicationSubmittedEvent;
import com.screenly.matching.dto.response.FitSummary;
import com.screenly.matching.dto.response.MatchBreakdownDto;
import com.screenly.matching.entity.MatchResult;
import com.screenly.matching.repository.MatchResultRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.util.StringUtils;

import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class FitReportServiceImpl implements FitReportService {

    private final MatchResultRepository matchResultRepository;
    private final MatchingService matchingService;
    private final ObjectMapper objectMapper;

    @Override
    public Map<Long, FitSummary> latestByResume(Long jdId, Collection<Long> resumeIds) {
        if (jdId == null || resumeIds == null || resumeIds.isEmpty()) {
            return Map.of();
        }
        // Một cặp (CV, JD) có thể có nhiều dòng khi công thức đổi phiên bản: lấy dòng mới nhất (id lớn nhất)
        Map<Long, MatchResult> newest = new HashMap<>();
        for (MatchResult match : matchResultRepository.findByResumeIdInAndJdId(resumeIds, jdId)) {
            newest.merge(match.getResumeId(), match, (a, b) -> a.getId() >= b.getId() ? a : b);
        }
        Map<Long, FitSummary> result = new HashMap<>();
        newest.forEach((resumeId, match) -> result.put(resumeId, toSummary(match)));
        return result;
    }

    @Override
    public void ensureMatch(Long resumeId, Long jdId) {
        try {
            matchingService.matchResumeWithJdInternal(resumeId, jdId);
        } catch (AppException e) {
            // Thường gặp: CV chưa READY. Fit Report sẽ có khi CV parse xong và được match lại.
            log.info("Fit Report not created yet for resumeId={}, jdId={}: {}", resumeId, jdId, e.getErrorCode());
        }
    }

    /** Ứng viên vừa apply (sau khi commit): tạo match nếu chưa có, chạy nền để không làm chậm request apply. */
    @Async("taskExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void onApplicationSubmitted(JobApplicationSubmittedEvent event) {
        ensureMatch(event.resumeId(), event.jdId());
    }

    private FitSummary toSummary(MatchResult match) {
        MatchBreakdownDto breakdown = readBreakdown(match);
        return FitSummary.builder()
                .matchId(match.getId())
                .score(match.getScore())
                .scoreWithClaims(match.getClaimedScore())
                .matchedCount(breakdown != null && breakdown.getMatched() != null ? breakdown.getMatched().size() : 0)
                .missingSkills(breakdown != null && breakdown.getMissing() != null ? breakdown.getMissing() : List.of())
                .claimedSkills(readClaimedSkills(match))
                .build();
    }

    private MatchBreakdownDto readBreakdown(MatchResult match) {
        if (!StringUtils.hasText(match.getBreakdown())) {
            return null;
        }
        try {
            return JsonColumns.read(objectMapper, match.getBreakdown(), MatchBreakdownDto.class);
        } catch (Exception e) {
            log.warn("Failed to read breakdown for match {}", match.getId());
            return null;
        }
    }

    private List<String> readClaimedSkills(MatchResult match) {
        if (!StringUtils.hasText(match.getClaimedSkills())) {
            return List.of();
        }
        try {
            return JsonColumns.read(objectMapper, match.getClaimedSkills(),
                    objectMapper.getTypeFactory().constructCollectionType(List.class, String.class));
        } catch (Exception e) {
            return List.of();
        }
    }
}
