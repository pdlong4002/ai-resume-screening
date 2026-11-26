package com.screenly.jd.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/**
 * N3: trọng số chấm điểm riêng của một JD, theo phần trăm, tổng phải bằng 100. Dùng cho cả request và response
 * (response trả null khi JD dùng trọng số mặc định).
 */
public record JdWeights(
        @NotNull @Min(0) @Max(100) Integer skill,
        @NotNull @Min(0) @Max(100) Integer semantic,
        @NotNull @Min(0) @Max(100) Integer experience,
        @NotNull @Min(0) @Max(100) Integer education
) {
    public int total() {
        return skill + semantic + experience + education;
    }
}
