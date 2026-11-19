package com.screenly.jd.entity;

import com.screenly.common.entity.BaseEntity;
import com.screenly.jd.enums.OfferStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.time.LocalDate;

/** N18d: offer gửi cho một hồ sơ ứng tuyển (bảng offers, V14). */
@Entity
@Table(name = "offers")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Offer extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "application_id", nullable = false)
    private Long applicationId;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    @Builder.Default
    private OfferStatus status = OfferStatus.SENT;

    @Column(name = "start_date")
    private LocalDate startDate;

    /** Mức lương dạng chữ tự do, không bắt buộc (Q2). */
    @Column(name = "salary_text", length = 100)
    private String salaryText;

    @Column(name = "note", columnDefinition = "TEXT")
    private String note;

    @Column(name = "expires_at")
    private Instant expiresAt;

    @Column(name = "decline_reason", length = 500)
    private String declineReason;

    @Column(name = "sent_by")
    private Long sentBy;

    @Column(name = "responded_at")
    private Instant respondedAt;

    /** Đang chờ trả lời nhưng đã quá hạn (không ghi xuống DB khi đọc). */
    public boolean isExpired(Instant now) {
        return status == OfferStatus.SENT && expiresAt != null && expiresAt.isBefore(now);
    }
}
