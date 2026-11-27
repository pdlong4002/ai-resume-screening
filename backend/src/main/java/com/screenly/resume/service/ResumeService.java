package com.screenly.resume.service;

import com.screenly.resume.dto.response.ResumeResponse;
import com.screenly.resume.dto.response.ResumeUploadResponse;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import com.screenly.common.dto.PageResponse;
import com.screenly.matching.dto.response.SemanticSearchResultDto;
import com.screenly.resume.entity.Resume;
import org.springframework.core.io.Resource;

public interface ResumeService {

    /**
     * Upload CV, validate file, lưu trữ file vật lý và khởi tạo tác vụ nền trích xuất text + LLM JSON.
     *
     * @param file File tải lên (PDF / DOCX, <= 5MB)
     * @return Thông tin tiếp nhận kèm taskId để frontend polling
     */
    ResumeUploadResponse uploadResume(MultipartFile file, Long previousResumeId);

    /**
     * Lấy danh sách toàn bộ CV của người dùng đang đăng nhập.
     */
    List<ResumeResponse> getMyResumes();

    /**
     * Lấy thông tin chi tiết một CV (kèm dữ liệu đã bóc tách).
     * Kiểm tra quyền sở hữu (chỉ chủ sở hữu hoặc ADMIN).
     */
    ResumeResponse getResumeById(Long id);

    /**
     * Xóa CV, xóa file vật lý trên đĩa và xóa vector trong VectorStore.
     * Kiểm tra quyền sở hữu.
     */
    void deleteResume(Long id);

    /** N28: chủ CV bật / tắt công khai CV cho nhà tuyển dụng (chỉ bật khi CV đã READY). */
    ResumeResponse updateOpenToRecruiters(Long id, boolean open);

    /**
     * Tìm kiếm ứng viên trong kho hồ sơ (Talent Pool) với Semantic Search hoặc bộ lọc kỹ năng, số năm kinh nghiệm.
     */
    PageResponse<ResumeResponse> searchTalentPool(String query, String skill, Integer minYears, int page, int size);

    /**
     * Semantic search trên VectorStore, chỉ dành cho RECRUITER/ADMIN.
     * RECRUITER chỉ nhận về CV do chính mình sở hữu; ADMIN thấy toàn bộ.
     * CANDIDATE bị từ chối (403).
     */
    List<SemanticSearchResultDto> semanticSearch(String query, int topK, double threshold);

    /**
     * Lấy tệp vật lý (Resource) của Resume để tải xuống hoặc xem trực tiếp (inline).
     */
    Resource getResumeResource(Long id);

    /**
     * Lấy thực thể Resume theo ID sau khi kiểm tra quyền truy cập.
     */
    Resume getResumeEntity(Long id);

    /**
     * N10: chuỗi phiên bản chứa CV này, từ bản cũ nhất tới bản mới nhất (gồm cả chính nó).
     * Kiểm tra quyền xem CV như {@link #getResumeEntity}; chỉ đi theo các bản cùng chủ sở hữu.
     */
    List<Resume> getVersionChain(Long id);

    /**
     * F1c: một trang CV đã xử lý xong (READY), để index lại vào vector store. Không kiểm tra quyền:
     * chỉ dùng cho tác vụ nền do ADMIN kích hoạt.
     */
    List<Resume> getReadyResumesForIndexing(int page, int size);

    long countReadyResumes();
}
