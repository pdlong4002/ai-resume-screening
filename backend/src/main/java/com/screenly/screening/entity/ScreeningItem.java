package com.screenly.screening.entity;

import com.screenly.common.entity.BaseEntity;
import com.screenly.screening.enums.ScreeningDecision;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "screening_items", uniqueConstraints = {
        @UniqueConstraint(name = "uq_screening_resume", columnNames = {"screening_id", "resume_id"})
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ScreeningItem extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "screening_id", nullable = false)
    private Long screeningId;

    @Column(name = "resume_id", nullable = false)
    private Long resumeId;

    @Enumerated(EnumType.STRING)
    @Column(name = "decision", nullable = false, length = 50)
    @Builder.Default
    private ScreeningDecision decision = ScreeningDecision.PENDING;

    @Column(name = "note", columnDefinition = "TEXT")
    private String note;

    @Column(name = "decided_at")
    private Instant decidedAt;
}
