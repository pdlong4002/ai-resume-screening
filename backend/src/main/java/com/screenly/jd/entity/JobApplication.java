package com.screenly.jd.entity;

import com.screenly.common.entity.BaseEntity;
import com.screenly.jd.enums.ApplicationSource;
import com.screenly.jd.enums.JobApplicationStatus;
import com.screenly.jd.enums.RejectionReason;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

/**
 * Một hồ sơ ứng tuyển = một thẻ trong pipeline của một tin tuyển dụng (N18, V13).
 * candidateId chỉ có khi ứng viên tự nộp (source APPLICATION); thẻ do recruiter thêm từ phiên lọc / Kho ứng viên để null.
 */
@Entity
@Table(name = "job_applications", indexes = {
        @Index(name = "idx_job_app_jd", columnList = "jd_id"),
        @Index(name = "idx_job_app_candidate", columnList = "candidate_id"),
        @Index(name = "idx_job_app_resume", columnList = "resume_id")
}, uniqueConstraints = {
        // Khai báo ở entity để H2 (test) cũng có ràng buộc; MySQL lấy từ V13
        @UniqueConstraint(name = "uq_job_app_jd_resume", columnNames = {"jd_id", "resume_id"})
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

    @Column(name = "candidate_id")
    private Long candidateId;

    @Column(name = "resume_id", nullable = false)
    private Long resumeId;

    /** Lời nhắn của ứng viên khi nộp. */
    @Column(name = "note", columnDefinition = "TEXT")
    private String note;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 30)
    @Builder.Default
    private JobApplicationStatus status = JobApplicationStatus.APPLIED;

    // Hibernate ghi NULL tường minh nên DEFAULT của DB không dùng tới: giá trị mặc định đặt ở đây
    @Enumerated(EnumType.STRING)
    @Column(name = "source", nullable = false, length = 20)
    @Builder.Default
    private ApplicationSource source = ApplicationSource.APPLICATION;

    @Column(name = "stage_changed_at")
    @Builder.Default
    private Instant stageChangedAt = Instant.now();

    /** Chỉ khi status = REJECTED. Chỉ recruiter thấy. */
    @Enumerated(EnumType.STRING)
    @Column(name = "rejection_reason", length = 30)
    private RejectionReason rejectionReason;

    /** Ghi chú nội bộ của bên tuyển dụng (khác note của ứng viên). Chỉ recruiter thấy. */
    @Column(name = "recruiter_note", columnDefinition = "TEXT")
    private String recruiterNote;

    /** Người thêm thẻ (recruiter) khi nguồn không phải APPLICATION. */
    @Column(name = "added_by")
    private Long addedBy;
}
