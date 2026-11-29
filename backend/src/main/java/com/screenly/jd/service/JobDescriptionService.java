package com.screenly.jd.service;

import com.screenly.jd.dto.JdWeights;
import com.screenly.jd.dto.request.JdUpdateRequest;
import com.screenly.jd.dto.response.JobClosePreview;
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

    /** N32: tóm tắt người còn trong quy trình trước khi đóng tin (chủ tin / ADMIN). */
    JobClosePreview getClosePreview(Long id);

    /**
     * N32: đóng tin. rejectRemaining = true thì loại mọi người còn trong quy trình (lý do JOB_CLOSED, ứng viên được báo,
     * offer đang chờ tự rút). Sau khi đóng, bảng Tuyển dụng của tin chỉ xem.
     */
    JdResponse closeJob(Long id, boolean rejectRemaining);

    /** N36: sửa tiêu đề + thông tin tin (công ty, địa điểm, lương, hạn nộp…). Chủ tin / ADMIN. */
    JdResponse updateJobDescription(Long id, JdUpdateRequest request);

    /** N39: tin người dùng đã lưu, mới lưu trước; gồm cả tin đã đóng / hết hạn. */
    List<JdResponse> getSavedJobs();

    /** N39: lưu tin (phải xem được tin); lưu lại lần nữa không lỗi. */
    void saveJob(Long id);

    /** N39: bỏ lưu tin (chưa lưu thì không làm gì). */
    void unsaveJob(Long id);

    /** N34: đặt số người cần tuyển (1–999); null = bỏ. Chủ tin / ADMIN. */
    JdResponse updateHeadcount(Long id, Integer headcount);

    /** N3: trọng số chấm điểm riêng (chủ tin / ADMIN); null = về mặc định. Tổng phải bằng 100. */
    JdResponse updateJdWeights(Long id, JdWeights weights);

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
}
