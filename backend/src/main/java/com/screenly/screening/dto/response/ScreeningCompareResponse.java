package com.screenly.screening.dto.response;

import com.screenly.jd.enums.SkillRequirementType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

/**
 * N4a (G81): so sánh 2–3 ứng viên của cùng một phiên lọc, chỉ dùng điểm/breakdown đã lưu (không gọi LLM, không tính lại).
 * Phiên ẩn danh thì {@link #candidates} đã bị che như ở bảng xếp hạng.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ScreeningCompareResponse {

    private Long screeningId;
    private boolean blindMode;
    /** Đúng thứ tự itemIds trong request. */
    private List<ScreeningItemResponse> candidates;
    /** Mỗi skill của JD một dòng: bắt buộc trước, ưu tiên sau. */
    private List<SkillRow> skills;

    public enum SkillStatus { MATCHED, PARTIAL, MISSING }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SkillRow {
        private String skill;
        private SkillRequirementType type;
        /** Cùng thứ tự với {@link #candidates}; null = ứng viên đó chưa có kết quả match. */
        private List<SkillCell> cells;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SkillCell {
        private SkillStatus status;
        /** Khi PARTIAL: skill liên quan mà ứng viên có (ví dụ JD cần PostgreSQL, ứng viên có MySQL). */
        private String candidateHas;
    }
}
