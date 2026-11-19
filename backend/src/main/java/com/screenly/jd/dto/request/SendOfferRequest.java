package com.screenly.jd.dto.request;

import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.time.LocalDate;

/** N18d: nội dung offer. Mọi trường đều không bắt buộc; hạn trả lời (nếu có) phải ở tương lai. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SendOfferRequest {

    private LocalDate startDate;

    @Size(max = 100, message = "Salary must be at most 100 characters")
    private String salaryText;

    @Size(max = 5000, message = "Note must be at most 5000 characters")
    private String note;

    private Instant expiresAt;
}
