package com.screenly.jd.entity;

import com.screenly.common.entity.BaseEntity;
import com.screenly.jd.enums.ApplicationSource;
import com.screenly.jd.enums.InterviewMode;
import com.screenly.jd.enums.InterviewRecommendation;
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

    // N20: lịch phỏng vấn hiện hành (NULL = chưa đặt); ứng viên thấy được cả lời nhắn
    @Column(name = "interview_at")
    private Instant interviewAt;

    @Enumerated(EnumType.STRING)
    @Column(name = "interview_mode", length = 20)
    private InterviewMode interviewMode;

    @Column(name = "interview_location", length = 500)
    private String interviewLocation;

    @Column(name = "interview_message", length = 1000)
    private String interviewMessage;

    /** N38: lời nhắn ứng viên thấy khi bị loại; rời Đã loại thì xóa. */
    @Column(name = "rejection_message", length = 1000)
    private String rejectionMessage;

    // N25: phiếu đánh giá phỏng vấn (chỉ bên tuyển dụng thấy; NULL = chưa đánh giá)
    @Column(name = "feedback_technical")
    private Integer feedbackTechnical;

    @Column(name = "feedback_problem_solving")
    private Integer feedbackProblemSolving;

    @Column(name = "feedback_communication")
    private Integer feedbackCommunication;

    @Column(name = "feedback_attitude")
    private Integer feedbackAttitude;

    @Enumerated(EnumType.STRING)
    @Column(name = "feedback_recommendation", length = 20)
    private InterviewRecommendation feedbackRecommendation;

    @Column(name = "feedback_comment", columnDefinition = "TEXT")
    private String feedbackComment;

    @Column(name = "feedback_at")
    private Instant feedbackAt;

    @Column(name = "feedback_by")
    private Long feedbackBy;

    /** Người thêm thẻ (recruiter) khi nguồn không phải APPLICATION. */
    @Column(name = "added_by")
    private Long addedBy;
}
