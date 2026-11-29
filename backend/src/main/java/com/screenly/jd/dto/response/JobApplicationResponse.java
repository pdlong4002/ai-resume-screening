package com.screenly.jd.dto.response;

import com.screenly.matching.dto.response.FitSummary;
import com.screenly.jd.enums.ApplicationSource;
import com.screenly.jd.enums.JobApplicationStatus;
import com.screenly.jd.enums.RejectionReason;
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
    /** N18: lúc vào bước hiện tại (để tính "x ngày ở bước này"). */
    private Instant stageChangedAt;

    // N18: chỉ có ở góc nhìn recruiter (JobApplicationMapper.View.RECRUITER); ứng viên luôn nhận null
    private ApplicationSource source;
    private RejectionReason rejectionReason;
    /** N38: lời nhắn khi loại (ứng viên và recruiter đều thấy). */
    private String rejectionMessage;
    private String recruiterNote;

    /** N18d: offer gần nhất (mọi trạng thái), null nếu chưa từng gửi. */
    private OfferResponse offer;

    /** F25: thẻ do nhà tuyển dụng đưa vào (từ Kho / phiên lọc), không phải ứng viên tự nộp. Hiện ở cả hai phía. */
    private boolean invitedByRecruiter;

    /** N20: lịch phỏng vấn hiện hành, null nếu chưa đặt. Hiện ở cả hai phía. */
    private InterviewInfo interview;

    /** N25: phiếu đánh giá phỏng vấn; chỉ góc nhìn recruiter (ứng viên luôn null). */
    private InterviewFeedbackInfo interviewFeedback;

    /** Fit Report (N8): điểm + tóm tắt match của CV này với JD; null nếu CV chưa được match. */
    private FitSummary fit;
}
