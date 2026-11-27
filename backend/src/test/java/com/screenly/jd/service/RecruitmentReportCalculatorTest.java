package com.screenly.jd.service;

import com.screenly.jd.dto.response.RecruitmentReportResponse;
import com.screenly.jd.entity.ApplicationStageEvent;
import com.screenly.jd.entity.JobApplication;
import com.screenly.jd.entity.Offer;
import com.screenly.jd.enums.ApplicationSource;
import com.screenly.jd.enums.JobApplicationStatus;
import com.screenly.jd.enums.OfferStatus;
import com.screenly.jd.enums.RejectionReason;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

import static com.screenly.jd.enums.JobApplicationStatus.APPLIED;
import static com.screenly.jd.enums.JobApplicationStatus.HIRED;
import static com.screenly.jd.enums.JobApplicationStatus.INTERVIEW;
import static com.screenly.jd.enums.JobApplicationStatus.OFFER;
import static com.screenly.jd.enums.JobApplicationStatus.REJECTED;
import static com.screenly.jd.enums.JobApplicationStatus.REVIEWING;
import static com.screenly.jd.enums.JobApplicationStatus.SHORTLISTED;
import static org.assertj.core.api.Assertions.assertThat;

/** N24: phễu, thời gian mỗi bước, thời gian tới khi tuyển, nguồn, lý do loại, offer. */
class RecruitmentReportCalculatorTest {

    private static final Instant T0 = Instant.parse("2026-11-01T00:00:00Z");
    private final List<ApplicationStageEvent> events = new ArrayList<>();
    private long eventId = 1;

    @Test
    void computesFunnelDurationsSourcesReasonsAndOffers() {
        // 1: tự nộp, APPLIED(0) → REVIEWING(2) → INTERVIEW(5) → OFFER(6) → HIRED(10)
        JobApplication hired = app(1, HIRED, ApplicationSource.APPLICATION, null);
        moves(1, APPLIED, 0, REVIEWING, 2, INTERVIEW, 5, OFFER, 6, HIRED, 10);
        // 2: từ Kho, vào thẳng REVIEWING(0) → SHORTLISTED(4), đang đứng
        JobApplication shortlisted = app(2, SHORTLISTED, ApplicationSource.TALENT_POOL, null);
        moves(2, REVIEWING, 0, SHORTLISTED, 4);
        // 3: tự nộp, APPLIED(0) → REVIEWING(1) → REJECTED(3)
        JobApplication rejected = app(3, REJECTED, ApplicationSource.APPLICATION, RejectionReason.NOT_FIT);
        moves(3, APPLIED, 0, REVIEWING, 1, REJECTED, 3);

        RecruitmentReportResponse r = RecruitmentReportCalculator.compute(List.of(hired, shortlisted, rejected), events,
                List.of(offer(OfferStatus.ACCEPTED), offer(OfferStatus.DECLINED), offer(OfferStatus.EXPIRED)));

        assertThat(r.totalCandidates()).isEqualTo(3);
        // tới ít nhất: APPLIED 3, REVIEWING 3, SHORTLISTED 2 (người 1 nhảy qua vẫn tính), INTERVIEW 1, OFFER 1, HIRED 1
        assertThat(r.funnel()).extracting(RecruitmentReportResponse.StageCount::reached).containsExactly(3, 3, 2, 1, 1, 1);
        assertThat(r.funnel()).extracting(RecruitmentReportResponse.StageCount::current).containsExactly(0, 0, 1, 0, 0, 1);
        assertThat(r.currentlyRejected()).isEqualTo(1);
        // REVIEWING: người 1 ở 3 ngày, người 2 ở 4 ngày, người 3 ở 2 ngày → 3.0; APPLIED: 2 và 1 → 1.5
        assertThat(r.avgDaysInStage()).containsEntry(REVIEWING, 3.0).containsEntry(APPLIED, 1.5)
                .containsEntry(INTERVIEW, 1.0).containsEntry(OFFER, 4.0).doesNotContainKey(SHORTLISTED);
        assertThat(r.avgDaysToHire()).isEqualTo(10.0);
        assertThat(r.bySource()).containsEntry("APPLICATION", 2L).containsEntry("TALENT_POOL", 1L);
        assertThat(r.rejectionReasons()).containsEntry("NOT_FIT", 1L);
        assertThat(r.offers()).isEqualTo(new RecruitmentReportResponse.OfferStats(3, 1, 1, 0, 1));
    }

    @Test
    void emptyJob() {
        RecruitmentReportResponse r = RecruitmentReportCalculator.compute(List.of(), List.of(), List.of());
        assertThat(r.totalCandidates()).isZero();
        assertThat(r.avgDaysToHire()).isNull();
        assertThat(r.funnel()).allSatisfy(s -> assertThat(s.reached()).isZero());
    }

    private JobApplication app(long id, JobApplicationStatus status, ApplicationSource source, RejectionReason reason) {
        return JobApplication.builder().id(id).jdId(1L).resumeId(id).status(status).source(source).rejectionReason(reason).build();
    }

    /** Cặp (bước, ngày) liên tiếp. */
    private void moves(long appId, Object... stageDayPairs) {
        JobApplicationStatus prev = null;
        for (int i = 0; i < stageDayPairs.length; i += 2) {
            JobApplicationStatus to = (JobApplicationStatus) stageDayPairs[i];
            int day = (Integer) stageDayPairs[i + 1];
            events.add(ApplicationStageEvent.builder().id(eventId++).applicationId(appId).fromStatus(prev).toStatus(to)
                    .createdAt(T0.plus(day, ChronoUnit.DAYS)).build());
            prev = to;
        }
    }

    private static Offer offer(OfferStatus status) {
        return Offer.builder().status(status).build();
    }
}
