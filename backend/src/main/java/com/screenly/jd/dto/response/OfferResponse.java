package com.screenly.jd.dto.response;

import com.screenly.jd.enums.OfferStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.time.LocalDate;

/** N18d: offer gần nhất của một hồ sơ, kèm cờ đã quá hạn (tính khi đọc). */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OfferResponse {
    private Long id;
    private OfferStatus status;
    /** status = SENT nhưng đã qua hạn trả lời. */
    private boolean expired;
    private LocalDate startDate;
    private String salaryText;
    private String note;
    private Instant expiresAt;
    private String declineReason;
    private Instant sentAt;
    private Instant respondedAt;
}
