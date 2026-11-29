package com.screenly.jd.entity;

import com.screenly.jd.enums.CvLinkStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;

/** N19: hỏi ứng viên "CV này có phải của bạn?" trước khi gắn thẻ vào tài khoản. */
@Entity
@Table(name = "cv_link_requests", uniqueConstraints = @UniqueConstraint(
        name = "uk_cv_link_requests_app_candidate", columnNames = {"application_id", "candidate_id"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CvLinkRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "application_id", nullable = false)
    private Long applicationId;

    @Column(name = "candidate_id", nullable = false)
    private Long candidateId;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    @Builder.Default
    private CvLinkStatus status = CvLinkStatus.PENDING;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "responded_at")
    private Instant respondedAt;
}
