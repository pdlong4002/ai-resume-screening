package com.screenly.jd.service;

import com.screenly.auth.entity.User;
import com.screenly.jd.dto.request.JdCreateRequest;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.dto.response.JdResponse;
import com.screenly.jd.dto.response.JdSampleResponse;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import com.screenly.jd.dto.request.JdApplyRequest;
import com.screenly.jd.dto.response.JobApplicationResponse;
import com.screenly.jd.enums.JdStatus;
import com.screenly.jd.enums.JobApplicationStatus;

public interface JobDescriptionService {

    /**
     * Tạo JD từ văn bản dán vào hoặc sao chép từ JD mẫu.
     * Tự động gọi LLM trích xuất cấu trúc dữ liệu theo schema và index vào VectorStore.
     */
    JdResponse createJobDescription(JdCreateRequest request);

    /**
     * Như {@link #createJobDescription} nhưng chủ JD truyền vào trực tiếp, vì luồng nền (P3a) không có
     * SecurityContext. Chỉ gọi từ code nội bộ đã kiểm tra người gửi.
     */
    JdResponse createJobDescriptionAs(User owner, JdCreateRequest request);

    /**
     * Lấy danh sách các JD mẫu có sẵn trong hệ thống (Public endpoint).
     */
    List<JdSampleResponse> getSampleJds();

    /**
     * Lấy chi tiết thông tin JD theo ID.
     */
    JdResponse getJobDescription(Long id);

    /**
     * Lấy danh sách JD do người dùng hiện tại tạo.
     */
    List<JdResponse> getMyJobDescriptions();

    /**
     * Kiểm tra CV có được dùng để ứng tuyển vào JD hay không (dùng cho phân quyền xem match của recruiter).
     */
    boolean hasApplicationWithResume(Long jdId, Long resumeId);

    /**
     * Kiểm tra CV đã apply vào ít nhất một JD do recruiter này sở hữu hay chưa (dùng cho quyền xem CV, F14).
     */
    boolean hasApplicationWithResumeToOwner(Long resumeId, Long jdOwnerId);

    /**
     * Xóa một JD do người dùng hiện tại tạo (kèm xóa vector trong Redis).
     */
    void deleteJobDescription(Long id);

    /**
     * N10: tiêu đề của các JD theo id (JD không còn thì bỏ qua). Không kiểm tra quyền: chỉ dùng cho JD
     * mà người gọi đã có match hợp lệ.
     */
    Map<Long, String> getTitles(Collection<Long> ids);

    /** F1c: một trang JD (mọi chủ sở hữu) để index lại vào vector store. Chỉ dùng cho tác vụ nền của ADMIN. */
    List<JobDescription> getJobDescriptionsForIndexing(int page, int size);

    long countJobDescriptions();

    /**
     * Khám phá danh sách việc làm đang tuyển dụng (dành cho cả ứng viên và HR).
     */
    List<JdResponse> getExploreJobs(String keyword);

    /**
     * Bật / tắt trạng thái tuyển dụng của JD (OPEN / CLOSED).
     */
    JdResponse updateJdStatus(Long id, JdStatus status);

    /**
     * Ứng viên nộp hồ sơ ứng tuyển vào một JD.
     */
    JobApplicationResponse applyToJob(Long jdId, JdApplyRequest request);

    /**
     * Lấy danh sách hồ sơ ứng tuyển vào JD của HR.
     */
    List<JobApplicationResponse> getJdApplications(Long jdId);

    /**
     * Lấy danh sách việc làm mà ứng viên hiện tại đã nộp đơn.
     */
    List<JobApplicationResponse> getMyApplications();

    /**
     * Xóa hồ sơ ứng tuyển của ứng viên (HR sở hữu JD, ứng viên đã nộp, hoặc Admin).
     */
    void deleteJobApplication(Long applicationId);

    /**
     * N5a: recruiter sở hữu JD (hoặc Admin) đổi trạng thái hồ sơ ứng tuyển; ghi audit và báo cho ứng viên.
     * Đặt lại đúng trạng thái hiện tại thì không làm gì.
     */
    JobApplicationResponse updateApplicationStatus(Long applicationId, JobApplicationStatus status);
}
