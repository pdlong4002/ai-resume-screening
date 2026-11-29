package com.screenly.eval;

import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.repository.JobDescriptionRepository;
import com.screenly.matching.dto.ScoringInput;
import com.screenly.matching.service.MatchScoringInputLoader;
import com.screenly.matching.service.ScoringEngine;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.resume.repository.ResumeRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * G73 (R5): đo tốc độ phần chấm điểm (không gọi AI) trên dữ liệu demo: 30 CV đã phân tích sẵn × 10 tin.
 * Chạy: {@code ./mvnw test -Dtest=ScoringMetricsRunner -Dmetrics=true}; báo cáo ở {@code target/metrics/scoring.md}.
 * Không đo phần gọi Gemini (phụ thuộc mạng và hạn mức), xem docs/experiment.md.
 */
@SpringBootTest
@ActiveProfiles({"test", "demo"})
@EnabledIfSystemProperty(named = "metrics", matches = "true")
class ScoringMetricsRunner {

    private static final int ROUNDS = 20;

    @Autowired private ResumeRepository resumeRepository;
    @Autowired private JobDescriptionRepository jdRepository;
    @Autowired private MatchScoringInputLoader inputLoader;
    @Autowired private ScoringEngine scoringEngine;

    @Test
    void measure() throws Exception {
        List<Resume> resumes = resumeRepository.findAll().stream().filter(r -> r.getStatus() == ResumeStatus.READY).toList();
        List<JobDescription> jds = jdRepository.findAll();
        assertThat(resumes).hasSizeGreaterThanOrEqualTo(30);
        assertThat(jds).hasSizeGreaterThanOrEqualTo(10);
        int pairs = resumes.size() * jds.size();

        // Có đọc DB (skill của CV / JD): gần với chấm một batch thật, trừ phần semantic + giải thích AI
        long[] withLoad = new long[ROUNDS];
        for (int round = -3; round < ROUNDS; round++) { // 3 vòng khởi động JIT, không tính
            long start = System.nanoTime();
            for (JobDescription jd : jds) {
                for (Resume r : resumes) {
                    scoringEngine.calculateScore(inputLoader.load(r, jd, null));
                }
            }
            if (round >= 0) withLoad[round] = System.nanoTime() - start;
        }

        // Chỉ công thức (đầu vào đã nạp sẵn)
        List<ScoringInput> inputs = new ArrayList<>(pairs);
        for (JobDescription jd : jds) {
            for (Resume r : resumes) {
                inputs.add(inputLoader.load(r, jd, null));
            }
        }
        long[] engineOnly = new long[ROUNDS];
        for (int round = -3; round < ROUNDS; round++) {
            long start = System.nanoTime();
            inputs.forEach(scoringEngine::calculateScore);
            if (round >= 0) engineOnly[round] = System.nanoTime() - start;
        }

        String report = """
                # Đo tốc độ chấm điểm (G73)

                - Dữ liệu: %d CV × %d tin = %d cặp (profile demo, H2 trong bộ nhớ, không semantic, không gọi AI)
                - %d vòng đo sau 3 vòng khởi động; số là trung vị

                | Phần đo | Cả batch (ms) | Mỗi cặp (µs) |
                | --- | --- | --- |
                | Nạp đầu vào (đọc DB) + chấm | %.1f | %.1f |
                | Chỉ công thức chấm | %.2f | %.2f |
                """.formatted(resumes.size(), jds.size(), pairs, ROUNDS,
                median(withLoad) / 1e6, median(withLoad) / 1e3 / pairs,
                median(engineOnly) / 1e6, median(engineOnly) / 1e3 / pairs);
        Path out = Path.of("target", "metrics", "scoring.md");
        Files.createDirectories(out.getParent());
        Files.writeString(out, report);
        System.out.println(report);
    }

    private static double median(long[] values) {
        long[] sorted = values.clone();
        Arrays.sort(sorted);
        return sorted[sorted.length / 2];
    }
}
