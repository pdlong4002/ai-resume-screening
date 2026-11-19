package com.screenly.jd.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * N18d: trả lời một offer. Ứng viên dùng {@code reason} khi từ chối; recruiter dùng {@code accepted}
 * khi đánh dấu thay cho CV không có tài khoản ứng viên.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OfferResponseRequest {

    @NotNull(message = "accepted must not be null")
    private Boolean accepted;

    @Size(max = 500, message = "Reason must be at most 500 characters")
    private String reason;
}
