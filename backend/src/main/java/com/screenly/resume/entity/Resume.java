package com.screenly.resume.entity;

import com.screenly.common.entity.BaseEntity;
import com.screenly.resume.enums.ResumeStatus;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "resumes", indexes = {
        @Index(name = "idx_resumes_owner_id", columnList = "owner_id"),
        @Index(name = "idx_resumes_screening_id", columnList = "screening_id"),
        @Index(name = "idx_resumes_previous_resume_id", columnList = "previous_resume_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Resume extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "owner_id", nullable = false)
    private Long ownerId;

    @Column(name = "screening_id")
    private Long screeningId;

    /** N10: bản CV cũ hơn của cùng ứng viên (chuỗi phiên bản v1 -> v2 -> ...), null nếu là bản đầu. */
    @Column(name = "previous_resume_id")
    private Long previousResumeId;

    @Column(name = "original_filename", nullable = false, length = 255)
    private String originalFilename;

    @Column(name = "storage_key", nullable = false, length = 255)
    private String storageKey;

    @Column(name = "content_type", nullable = false, length = 100)
    private String contentType;

    @Column(name = "size_bytes", nullable = false)
    private Long sizeBytes;

    @Column(name = "raw_text", columnDefinition = "LONGTEXT")
    private String rawText;

    @Column(name = "parsed_json", columnDefinition = "JSON")
    private String parsedJson;

    /** Số năm kinh nghiệm lấy từ parsed_json, tách cột riêng để lọc Talent Pool bằng SQL (V7, G34). */
    @Column(name = "total_years_experience")
    private Double totalYearsExperience;

    /** N28: ứng viên cho phép mọi nhà tuyển dụng tìm thấy CV này trong Ứng viên gợi ý. */
    @Column(name = "open_to_recruiters", nullable = false)
    @Builder.Default
    private boolean openToRecruiters = false;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 50)
    @Builder.Default
    private ResumeStatus status = ResumeStatus.UPLOADED;
}
