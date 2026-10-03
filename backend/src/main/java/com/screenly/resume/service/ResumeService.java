package com.screenly.resume.service;

import com.screenly.resume.dto.response.ResumeResponse;
import com.screenly.resume.dto.response.ResumeUploadResponse;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface ResumeService {

    /**
     * Upload CV, validate file, lưu trữ file vật lý và khởi tạo tác vụ nền trích xuất text + LLM JSON.
     *
     * @param file File tải lên (PDF / DOCX, <= 5MB)
     * @return Thông tin tiếp nhận kèm taskId để frontend polling
     */
    ResumeUploadResponse uploadResume(MultipartFile file);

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
}
