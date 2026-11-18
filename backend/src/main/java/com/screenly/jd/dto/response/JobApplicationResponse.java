package com.screenly.jd.dto.response;

import com.screenly.matching.dto.response.FitSummary;
import com.screenly.jd.enums.JobApplicationStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JobApplicationResponse {
    private Long id;
    private Long jdId;
    private String jdTitle;
    private Long candidateId;
    private String candidateName;
    private String candidateEmail;
    /** N14a: chỉ có khi ứng viên cho nhà tuyển dụng xem ảnh. */
    private String candidateAvatarUrl;
    private Long resumeId;
    private String resumeFilename;
    private Integer resumeExperienceYears;
    private String resumeEducationLevel;
    private List<String> resumeSkills;
    private String note;
    private JobApplicationStatus status;
    private Instant createdAt;

    /** Fit Report (N8): điểm + tóm tắt match của CV này với JD; null nếu CV chưa được match. */
    private FitSummary fit;
}
