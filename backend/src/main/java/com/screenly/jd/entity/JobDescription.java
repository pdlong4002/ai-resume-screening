package com.screenly.jd.entity;

import com.screenly.common.entity.BaseEntity;
import com.screenly.jd.enums.EmploymentType;
import com.screenly.jd.enums.JdSourceType;
import com.screenly.jd.enums.JdStatus;
import com.screenly.jd.enums.JobLevel;
import com.screenly.jd.enums.WorkMode;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.ZoneId;

@Entity
@Table(name = "job_descriptions", indexes = {
        @Index(name = "idx_jds_owner_id", columnList = "owner_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class JobDescription extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "owner_id", nullable = false)
    private Long ownerId;

    @Column(name = "title", nullable = false, length = 255)
    private String title;

    @Column(name = "raw_text", nullable = false, columnDefinition = "LONGTEXT")
    private String rawText;

    @Enumerated(EnumType.STRING)
    @Column(name = "source_type", nullable = false, length = 50)
    @Builder.Default
    private JdSourceType sourceType = JdSourceType.TEXT;

    @Column(name = "parsed_json", columnDefinition = "JSON")
    private String parsedJson;

    @Column(name = "min_years")
    @Builder.Default
    private Integer minYears = 0;

    // N3: trọng số chấm điểm riêng (phần trăm, tổng 100); cả 4 null = mặc định cấu hình
    @Column(name = "weight_skill")
    private Integer weightSkill;

    @Column(name = "weight_semantic")
    private Integer weightSemantic;

    @Column(name = "weight_experience")
    private Integer weightExperience;

    @Column(name = "weight_education")
    private Integer weightEducation;

    /** N34: số người cần tuyển (NULL = không đặt). */
    @Column(name = "headcount")
    private Integer headcount;

    // N36: thông tin tin tuyển dụng (V23); NULL = chưa điền
    @Column(name = "company_name", length = 255)
    private String companyName;

    @Column(name = "location", length = 255)
    private String location;

    @Enumerated(EnumType.STRING)
    @Column(name = "work_mode", length = 20)
    private WorkMode workMode;

    @Enumerated(EnumType.STRING)
    @Column(name = "employment_type", length = 20)
    private EmploymentType employmentType;

    @Enumerated(EnumType.STRING)
    @Column(name = "job_level", length = 20)
    private JobLevel jobLevel;

    @Column(name = "salary_min")
    private Long salaryMin;

    @Column(name = "salary_max")
    private Long salaryMax;

    @Column(name = "application_deadline")
    private LocalDate applicationDeadline;

    @Column(name = "education_level", length = 50)
    private String educationLevel;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", length = 30)
    @Builder.Default
    private JdStatus status = JdStatus.OPEN;

    /** N36: đã qua hạn nộp (hạn tính cả ngày đó, giờ VN). */
    public boolean isExpired() {
        return applicationDeadline != null && applicationDeadline.isBefore(LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh")));
    }

    public JdStatus getStatus() {
        return status != null ? status : JdStatus.OPEN;
    }
}
