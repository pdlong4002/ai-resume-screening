package com.screenly.jd.service;

import com.screenly.jd.dto.response.RecruitmentReportResponse;
import com.screenly.jd.dto.request.InterviewFeedbackRequest;
import com.screenly.jd.dto.request.ScheduleInterviewRequest;
import com.screenly.jd.dto.response.AddToPipelineResult;
import com.screenly.jd.dto.response.JobApplicationResponse;
import com.screenly.jd.dto.response.PipelineBoardResponse;
import com.screenly.jd.dto.response.StageEventResponse;
import com.screenly.jd.entity.JobApplication;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.enums.ApplicationSource;
import com.screenly.jd.enums.JobApplicationStatus;
import com.screenly.jd.enums.RejectionReason;

import java.util.List;

/**
 * N18: pipeline tuyển dụng (docs/pipeline.md). Mọi lần đổi bước của một thẻ đều đi qua service này để
 * trạng thái, lịch sử bước, audit và thông báo không lệch nhau.
 */
public interface ApplicationPipelineService {

    /**
     * Recruiter chủ tin (hoặc ADMIN) chuyển thẻ sang bước khác. Đặt lại đúng bước hiện tại thì không làm gì.
     * Vào REJECTED không kèm lý do thì lấy NOT_FIT. Thẻ có tài khoản ứng viên chỉ vào HIRED qua việc ứng viên nhận offer.
     * F23: thẻ HIRED chỉ chuyển được sang REJECTED (không lý do thì CANCELLED_AFTER_HIRE); thẻ có tài khoản đang
     * REJECTED được đưa lại HIRED nếu offer gần nhất đã được nhận (sửa loại nhầm).
     */
    default JobApplicationResponse moveStage(Long applicationId, JobApplicationStatus status, RejectionReason reason) {
        return moveStage(applicationId, status, reason, null);
    }

    /** N38: như trên, kèm lời nhắn cho ứng viên khi chuyển sang Đã loại (null = không có). */
    JobApplicationResponse moveStage(Long applicationId, JobApplicationStatus status, RejectionReason reason, String rejectionMessage);

    /** N18b: bảng của một tin (chủ tin / ADMIN), mỗi bước một cột, thẻ nằm lâu nhất ở trên. */
    PipelineBoardResponse getBoard(Long jdId);

    /** N24: báo cáo tuyển dụng của tin (chủ tin / ADMIN): phễu, thời gian mỗi bước, nguồn, lý do loại, offer. */
    RecruitmentReportResponse getReport(Long jdId);

    /**
     * N18b/N18c: thêm CV vào pipeline của tin (chủ tin / ADMIN). Chỉ CV người gọi được xem: CV của chính họ hoặc CV
     * đã ứng tuyển vào tin của họ (cùng luật với nhập từ Kho ứng viên vào phiên lọc, F22). F25: CV thuộc tài khoản
     * ứng viên thì thẻ gắn người đó và họ nhận thông báo mời; ứng viên đã có thẻ trong tin thì trả ALREADY_IN_PIPELINE.
     */
    List<AddToPipelineResult> addResumes(Long jdId, List<Long> resumeIds, ApplicationSource source,
                                         JobApplicationStatus initialStatus);

    /** N18b: ghi chú nội bộ (chủ tin / ADMIN); rỗng = xóa. */
    JobApplicationResponse updateRecruiterNote(Long applicationId, String note);

    /**
     * N20: đặt / sửa lịch phỏng vấn (chủ tin / ADMIN). Thẻ đã tuyển / đã loại thì không được. Thẻ chưa ở INTERVIEW thì
     * chuyển sang (không kèm thông báo đổi bước); ứng viên có tài khoản nhận một thông báo INTERVIEW_SCHEDULED.
     */
    JobApplicationResponse scheduleInterview(Long applicationId, ScheduleInterviewRequest request);

    /** N25: lưu / sửa phiếu đánh giá phỏng vấn (chủ tin / ADMIN). Chỉ bên tuyển dụng thấy; không đổi bước, không thông báo. */
    JobApplicationResponse saveInterviewFeedback(Long applicationId, InterviewFeedbackRequest request);

    /** N18b: lịch sử bước. Chủ tin / ADMIN thấy người chuyển và lý do; ứng viên của thẻ thì không. */
    List<StageEventResponse> getHistory(Long applicationId);

    /** N18b (Q6): ứng viên rút đơn → REJECTED, lý do WITHDRAWN (thay cho xóa hẳn; FE chuyển sang ở G110). */
    JobApplicationResponse withdraw(Long applicationId);

    /** Ghi bước đầu tiên (null → bước hiện tại) cho một thẻ vừa tạo. Gọi trong transaction tạo thẻ. */
    void recordCreated(JobApplication application, Long actorId);

    /**
     * Điểm duy nhất đổi bước (dùng nội bộ module jd: ứng tuyển, offer…; quyền do nơi gọi kiểm tra):
     * trạng thái, thời điểm vào bước, lý do loại, lịch sử, audit và (tùy) thông báo cho ứng viên.
     * notifyCandidate = false khi nơi gọi tự gửi thông báo riêng (ví dụ gửi offer). F27: kể cả khi true, chỉ báo khi vào
     * INTERVIEW hoặc REJECTED lần đầu.
     *
     * @return false nếu thẻ đã ở đúng bước (và đúng lý do) đó, không làm gì
     */
    boolean transition(JobApplication application, JobDescription jd, JobApplicationStatus to, RejectionReason reason,
                       Long actorId, boolean notifyCandidate);
}
