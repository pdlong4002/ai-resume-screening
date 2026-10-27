package com.screenly.jd.entity;

import com.screenly.common.entity.BaseEntity;
import com.screenly.jd.enums.JobApplicationStatus;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "job_applications", indexes = {
        @Index(name = "idx_job_app_jd", columnList = "jd_id"),
        @Index(name = "idx_job_app_candidate", columnList = "candidate_id"),
        @Index(name = "idx_job_app_resume", columnList = "resume_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class JobApplication extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "jd_id", nullable = false)
    private Long jdId;

    @Column(name = "candidate_id", nullable = false)
    private Long candidateId;

    @Column(name = "resume_id", nullable = false)
    private Long resumeId;

    @Column(name = "note", columnDefinition = "TEXT")
    private String note;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 30)
    @Builder.Default
    private JobApplicationStatus status = JobApplicationStatus.APPLIED;
}
