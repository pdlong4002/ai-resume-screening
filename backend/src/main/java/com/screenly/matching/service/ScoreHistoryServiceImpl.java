package com.screenly.matching.service;

import com.screenly.jd.service.JobDescriptionService;
import com.screenly.matching.config.MatchingProperties;
import com.screenly.matching.dto.response.ScoreHistoryResponse;
import com.screenly.matching.dto.response.ScoreHistoryResponse.JdSeries;
import com.screenly.matching.dto.response.ScoreHistoryResponse.Point;
import com.screenly.matching.dto.response.ScoreHistoryResponse.Version;
import com.screenly.matching.entity.MatchResult;
import com.screenly.matching.repository.MatchResultRepository;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.service.ResumeService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class ScoreHistoryServiceImpl implements ScoreHistoryService {

    private final ResumeService resumeService;
    private final JobDescriptionService jobDescriptionService;
    private final MatchResultRepository matchResultRepository;
    private final MatchingService matchingService;
    private final MatchingProperties properties;

    /*
     * Cố ý không có @Transactional: getVersionChain/getTitles tự mở transaction ngắn,
     * còn rematchNewVersion gọi LLM nên không được nằm trong transaction (P1a).
     */
    @Override
    public ScoreHistoryResponse getHistory(Long resumeId) {
        List<Resume> chain = resumeService.getVersionChain(resumeId);

        Map<Long, Integer> versionOf = new HashMap<>();
        List<Version> versions = new ArrayList<>(chain.size());
        for (int i = 0; i < chain.size(); i++) {
            Resume r = chain.get(i);
            versionOf.put(r.getId(), i + 1);
            versions.add(Version.builder()
                    .resumeId(r.getId()).version(i + 1)
                    .originalFilename(r.getOriginalFilename()).uploadedAt(r.getCreatedAt())
                    .build());
        }

        // Mỗi cặp (CV, JD) có thể có nhiều dòng khi công thức đổi phiên bản: lấy dòng mới nhất (id lớn nhất)
        Map<String, MatchResult> latest = new HashMap<>();
        for (MatchResult m : matchResultRepository.findByResumeIdIn(versionOf.keySet())) {
            latest.merge(m.getResumeId() + ":" + m.getJdId(), m, (a, b) -> a.getId() >= b.getId() ? a : b);
        }

        Map<Long, List<Point>> pointsByJd = new LinkedHashMap<>();
        latest.values().stream()
                .sorted(Comparator.comparing((MatchResult m) -> versionOf.get(m.getResumeId())))
                .forEach(m -> pointsByJd.computeIfAbsent(m.getJdId(), k -> new ArrayList<>()).add(Point.builder()
                        .resumeId(m.getResumeId()).version(versionOf.get(m.getResumeId()))
                        .matchId(m.getId()).score(m.getScore()).matchedAt(m.getCreatedAt())
                        .build()));

        Map<Long, String> titles = jobDescriptionService.getTitles(pointsByJd.keySet());
        Comparator<JdSeries> order = Comparator
                // JD được chấm qua nhiều phiên bản nhất lên trước, rồi tới JD match gần nhất
                .comparing((JdSeries s) -> s.getPoints().size(), Comparator.reverseOrder())
                .thenComparing(s -> s.getPoints().getLast().getMatchedAt(),
                        Comparator.nullsLast(Comparator.<Instant>reverseOrder()));
        List<JdSeries> series = pointsByJd.entrySet().stream()
                .filter(e -> titles.containsKey(e.getKey()))
                .map(e -> JdSeries.builder().jdId(e.getKey()).jdTitle(titles.get(e.getKey())).points(e.getValue()).build())
                .sorted(order)
                .toList();

        return ScoreHistoryResponse.builder().versions(versions).series(series).build();
    }

    @Override
    public int rematchNewVersion(Long resumeId, Long previousResumeId) {
        int limit = Math.max(0, properties.getRematchLimit());
        if (limit == 0 || previousResumeId == null) {
            return 0;
        }
        List<Long> jdIds = matchResultRepository.findRecentJdIdsByResumeId(previousResumeId, PageRequest.of(0, limit));
        int done = 0;
        for (Long jdId : jdIds) {
            try {
                matchingService.matchResumeWithJdInternal(resumeId, jdId);
                done++;
            } catch (Exception e) {
                log.warn("Re-match of new resume version failed: resumeId={}, jdId={}: {}",
                        resumeId, jdId, e.getClass().getSimpleName());
            }
        }
        log.info("Re-matched new resume version: resumeId={}, previousResumeId={}, jds={}/{}",
                resumeId, previousResumeId, done, jdIds.size());
        return done;
    }
}
