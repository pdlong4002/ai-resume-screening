package com.screenly.jd.service;

import com.screenly.jd.dto.response.RecruitmentReportResponse;
import com.screenly.jd.dto.response.RecruitmentReportResponse.OfferStats;
import com.screenly.jd.dto.response.RecruitmentReportResponse.StageCount;
import com.screenly.jd.entity.ApplicationStageEvent;
import com.screenly.jd.entity.JobApplication;
import com.screenly.jd.entity.Offer;
import com.screenly.jd.enums.JobApplicationStatus;
import com.screenly.jd.enums.OfferStatus;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

/**
 * N24 (G126): tính báo cáo tuyển dụng từ thẻ, lịch sử bước và offer. Hàm thuần (không đọc DB) để test được.
 * <ul>
 *   <li>Phễu: thẻ "tới" một bước khi bước xa nhất nó từng vào (không tính Đã loại) bằng hoặc sau bước đó.</li>
 *   <li>Thời gian ở bước: khoảng giữa hai lần đổi bước liên tiếp; bước đang đứng chưa rời thì chưa tính.</li>
 * </ul>
 */
final class RecruitmentReportCalculator {

    /** Thứ tự các bước đang chạy của phễu. */
    static final List<JobApplicationStatus> FUNNEL = List.of(JobApplicationStatus.APPLIED, JobApplicationStatus.REVIEWING,
            JobApplicationStatus.SHORTLISTED, JobApplicationStatus.INTERVIEW, JobApplicationStatus.OFFER,
            JobApplicationStatus.HIRED);

    private static final double SECONDS_PER_DAY = 86_400.0;

    private RecruitmentReportCalculator() {
    }

    static RecruitmentReportResponse compute(List<JobApplication> apps, Collection<ApplicationStageEvent> events,
                                             Collection<Offer> offers) {
        Map<Long, List<ApplicationStageEvent>> byApp = events.stream()
                .sorted((a, b) -> {
                    int c = a.getCreatedAt().compareTo(b.getCreatedAt());
                    return c != 0 ? c : Long.compare(a.getId(), b.getId());
                })
                .collect(Collectors.groupingBy(ApplicationStageEvent::getApplicationId, LinkedHashMap::new, Collectors.toList()));

        int[] reached = new int[FUNNEL.size()];
        Map<JobApplicationStatus, List<Double>> stays = new EnumMap<>(JobApplicationStatus.class);
        List<Double> toHire = new ArrayList<>();

        for (JobApplication app : apps) {
            List<ApplicationStageEvent> history = byApp.getOrDefault(app.getId(), List.of());
            int furthest = rank(app.getStatus());
            for (ApplicationStageEvent e : history) {
                furthest = Math.max(furthest, rank(e.getToStatus()));
            }
            for (int i = 0; i <= furthest; i++) {
                reached[i]++;
            }
            for (int i = 0; i + 1 < history.size(); i++) {
                JobApplicationStatus stage = history.get(i).getToStatus();
                if (rank(stage) >= 0 && stage != JobApplicationStatus.HIRED) {
                    stays.computeIfAbsent(stage, k -> new ArrayList<>())
                            .add(days(history.get(i).getCreatedAt(), history.get(i + 1).getCreatedAt()));
                }
            }
            history.stream().filter(e -> e.getToStatus() == JobApplicationStatus.HIRED).findFirst()
                    .ifPresent(hired -> toHire.add(days(history.getFirst().getCreatedAt(), hired.getCreatedAt())));
        }

        List<StageCount> funnel = new ArrayList<>();
        for (int i = 0; i < FUNNEL.size(); i++) {
            JobApplicationStatus stage = FUNNEL.get(i);
            int current = (int) apps.stream().filter(a -> a.getStatus() == stage).count();
            funnel.add(new StageCount(stage, reached[i], current));
        }
        Map<JobApplicationStatus, Double> avgStay = new EnumMap<>(JobApplicationStatus.class);
        stays.forEach((stage, list) -> avgStay.put(stage, round1(list.stream().mapToDouble(Double::doubleValue).average().orElse(0))));

        Map<String, Long> bySource = apps.stream().collect(Collectors.groupingBy(
                a -> a.getSource() != null ? a.getSource().name() : "APPLICATION", TreeMap::new, Collectors.counting()));
        Map<String, Long> reasons = apps.stream()
                .filter(a -> a.getStatus() == JobApplicationStatus.REJECTED)
                .collect(Collectors.groupingBy(a -> a.getRejectionReason() != null ? a.getRejectionReason().name() : "NOT_FIT",
                        TreeMap::new, Collectors.counting()));

        OfferStats offerStats = new OfferStats(offers.size(),
                count(offers, OfferStatus.ACCEPTED), count(offers, OfferStatus.DECLINED), count(offers, OfferStatus.SENT),
                count(offers, OfferStatus.WITHDRAWN) + count(offers, OfferStatus.EXPIRED));

        return new RecruitmentReportResponse(apps.size(), funnel,
                (int) apps.stream().filter(a -> a.getStatus() == JobApplicationStatus.REJECTED).count(),
                avgStay,
                toHire.isEmpty() ? null : round1(toHire.stream().mapToDouble(Double::doubleValue).average().orElse(0)),
                bySource, reasons, offerStats);
    }

    /** Vị trí trong phễu; Đã loại (hoặc null) = -1. */
    static int rank(JobApplicationStatus status) {
        return status == null ? -1 : FUNNEL.indexOf(status);
    }

    private static double days(Instant from, Instant to) {
        return Duration.between(from, to).toSeconds() / SECONDS_PER_DAY;
    }

    private static double round1(double v) {
        return Math.round(v * 10) / 10.0;
    }

    private static int count(Collection<Offer> offers, OfferStatus status) {
        return (int) offers.stream().filter(o -> o.getStatus() == status).count();
    }
}
