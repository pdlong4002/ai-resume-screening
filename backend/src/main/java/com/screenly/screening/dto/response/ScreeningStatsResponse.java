package com.screenly.screening.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Thống kê cho cả phiên lọc hồ sơ (N15, G99), không phụ thuộc trang đang xem.
 * Chỉ là số tổng hợp (không có tên, email), nên dùng được cả khi phiên bật ẩn danh.
 */
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ScreeningStatsResponse {

    /** Tổng số ứng viên trong phiên. */
    private int totalItems;
    /** Số ứng viên đã có điểm (CV đang xử lý hoặc lỗi chưa có). */
    private int scoredCount;
    /** null khi chưa ai có điểm. */
    private Integer avgScore;
    private Integer maxScore;
    private Integer minScore;

    /** Số ứng viên theo khoảng điểm: <50, 50–69, 70–79, 80–89, 90+ (theo thứ tự). */
    private List<Bracket> scoreBrackets;

    /** Điểm trung bình từng thành phần; chỉ tính trên CV có thành phần đó (null = không áp dụng). */
    private Integer avgSkill;
    private Integer avgSemantic;
    private Integer avgExperience;
    private Integer avgEducation;

    private int shortlisted;
    private int rejected;
    private int pending;

    @Getter
    @AllArgsConstructor
    @NoArgsConstructor
    public static class Bracket {
        private String label;
        private int count;
    }
}
