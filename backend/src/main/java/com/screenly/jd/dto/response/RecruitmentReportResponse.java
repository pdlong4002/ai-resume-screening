package com.screenly.jd.dto.response;

import com.screenly.jd.enums.JobApplicationStatus;

import java.util.List;
import java.util.Map;

/**
 * N24: báo cáo tuyển dụng của một tin. Mọi số liệu tính từ thẻ pipeline, lịch sử bước và offer (không gọi AI).
 *
 * @param funnel            mỗi bước đang chạy (Mới ứng tuyển → Đã tuyển): số người từng tới bước đó hoặc xa hơn, và số đang ở đó
 * @param avgDaysInStage    số ngày trung bình ở mỗi bước (chỉ tính các lần đã rời bước); null nếu chưa có dữ liệu
 * @param avgDaysToHire     số ngày trung bình từ lúc vào pipeline tới lúc thành Đã tuyển; null nếu chưa ai được tuyển
 * @param bySource          số thẻ theo nguồn (APPLICATION / TALENT_POOL / SCREENING)
 * @param rejectionReasons  số thẻ đang Đã loại theo lý do
 */
public record RecruitmentReportResponse(
        int totalCandidates,
        List<StageCount> funnel,
        int currentlyRejected,
        Map<JobApplicationStatus, Double> avgDaysInStage,
        Double avgDaysToHire,
        Map<String, Long> bySource,
        Map<String, Long> rejectionReasons,
        OfferStats offers
) {
    public record StageCount(JobApplicationStatus stage, int reached, int current) {
    }

    public record OfferStats(int sent, int accepted, int declined, int pending, int withdrawnOrExpired) {
    }
}
