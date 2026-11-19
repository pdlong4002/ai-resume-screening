package com.screenly.screening.dto.response;

import com.screenly.ai.dto.ResumeStructuredData;
import com.screenly.jd.enums.JobApplicationStatus;
import com.screenly.matching.dto.response.MatchBreakdownDto;
import com.screenly.matching.dto.response.PartialMatch;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.screening.enums.ScreeningDecision;
import lombok.*;

import java.time.Instant;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ScreeningItemResponse {

    private Long id;
    private Long screeningId;
    private Long resumeId;
    private String originalFilename;
    private String candidateName;
    private String candidateEmail;
    /** N14a: chỉ có khi chủ CV là ứng viên cho xem ảnh và phiên không ẩn danh. */
    private String candidateAvatarUrl;
    private ResumeStatus resumeStatus;
    private ResumeStructuredData parsedData;
    private String rawText;
    /** N11: true nếu thông tin nhận dạng ứng viên đã bị che (screening đang ở chế độ ẩn danh). */
    private boolean blinded;

    /** N18: thẻ pipeline của CV này trong tin của phiên (null = chưa đưa vào pipeline). */
    private Long pipelineApplicationId;
    private JobApplicationStatus pipelineStatus;

    // Match analysis info (populated when match is ready)
    private Long matchId;
    private Integer score;
    private MatchBreakdownDto breakdown;
    private List<String> matchedSkills;
    private List<String> missingSkills;
    private List<PartialMatch> partialSkills;
    private String summary;

    // Recruiter actions
    private ScreeningDecision decision;
    private String note;
    private Instant decidedAt;
    private Instant createdAt;
}
