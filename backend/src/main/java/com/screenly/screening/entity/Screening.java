package com.screenly.screening.entity;

import com.screenly.common.entity.BaseEntity;
import com.screenly.screening.enums.ScreeningStatus;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "screenings", indexes = {
        @Index(name = "idx_screenings_recruiter_id", columnList = "recruiter_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Screening extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "recruiter_id", nullable = false)
    private Long recruiterId;

    @Column(name = "jd_id", nullable = false)
    private Long jdId;

    @Column(name = "name", nullable = false, length = 255)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 50)
    @Builder.Default
    private ScreeningStatus status = ScreeningStatus.PENDING;

    /** N11: sàng lọc ẩn danh. Bật thì kết quả không lộ tên, email, tên file, tên trường, text CV. */
    @Column(name = "blind_mode", nullable = false)
    @Builder.Default
    private boolean blindMode = false;
}
