package com.screenly.jd.service;

import com.screenly.jd.dto.request.JdCreateRequest;
import com.screenly.jd.dto.response.JdResponse;
import com.screenly.jd.dto.response.JdSampleResponse;

import java.util.List;

public interface JobDescriptionService {

    /**
     * Tạo JD từ văn bản dán vào hoặc sao chép từ JD mẫu.
     * Tự động gọi LLM trích xuất cấu trúc dữ liệu theo schema và index vào VectorStore.
     */
    JdResponse createJobDescription(JdCreateRequest request);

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
}
