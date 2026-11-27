package com.screenly.jd.dto.request;

import com.screenly.jd.enums.InterviewRecommendation;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** N25: phiếu đánh giá phỏng vấn, mỗi tiêu chí thang 1–5. */
public record InterviewFeedbackRequest(
        @NotNull @Min(1) @Max(5) Integer technical,
        @NotNull @Min(1) @Max(5) Integer problemSolving,
        @NotNull @Min(1) @Max(5) Integer communication,
        @NotNull @Min(1) @Max(5) Integer attitude,
        @NotNull InterviewRecommendation recommendation,
        @Size(max = 2000, message = "Comment must be at most 2000 characters") String comment
) {
}
