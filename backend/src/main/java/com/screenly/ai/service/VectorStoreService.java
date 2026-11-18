package com.screenly.ai.service;

import com.screenly.matching.dto.response.SemanticSearchResultDto;
import org.springframework.ai.document.Document;

import java.util.List;
import java.util.Map;

/**
 * Service trừu tượng hóa các thao tác với Redis VectorStore thông qua Spring AI.
 * Đóng vai trò lưu trữ embedding và thực hiện tìm kiếm tương đồng ngữ nghĩa (Semantic search).
 */
public interface VectorStoreService {

    /**
     * Index văn bản CV vào VectorStore theo từng chunk section (A5b): xóa mọi vector cũ của CV (kể cả vector
     * cả-CV trước A5) rồi thêm các chunk {@code resume:{id}#{i}}, metadata gồm {@code section}, {@code chunkIndex}.
     *
     * @param resumeId ID của resume
     * @param content  Nội dung văn bản trích xuất từ CV
     * @param metadata Thuộc tính bổ sung (ownerId, fileName, skills, etc.)
     */
    void saveResume(Long resumeId, String content, Map<String, Object> metadata);

    /**
     * Index văn bản JD theo từng chunk section (A5b), tương tự {@link #saveResume}; doc id {@code jd:{id}#{i}}.
     *
     * @param jdId     ID của JD
     * @param content  Nội dung văn bản JD
     * @param metadata Thuộc tính bổ sung (title, minYears, etc.)
     */
    void saveJobDescription(Long jdId, String content, Map<String, Object> metadata);

    /**
     * Tìm kiếm top CV có ngữ nghĩa tương đồng nhất với JD.
     *
     * @param queryText Nội dung văn bản JD cần so khớp
     * @param topK      Số lượng CV tương đồng tối đa cần lấy
     * @param threshold Ngưỡng similarity score tối thiểu (0.0 - 1.0)
     * @return Danh sách các Document phù hợp kèm similarity score
     */
    List<Document> searchSimilarResumes(String queryText, int topK, double threshold);

    /**
     * Tìm kiếm ngữ nghĩa trả về DTO, mỗi CV một dòng (chunk khớp nhất của CV đó), tối đa {@code topK} CV.
     */
    List<SemanticSearchResultDto> searchSimilar(String queryText, int topK, double threshold);

    /**
     * Độ tương đồng ngữ nghĩa (cosine, 0–1) giữa CV đã index và văn bản JD (A5b): VectorStore tính cosine của
     * toàn bộ JD với từng chunk của CV, điểm là trung bình {@code topChunks} chunk cao nhất.
     *
     * @return điểm trong [0, 1], hoặc {@code null} nếu không tính được. Khi đó thành phần semantic
     *         "không áp dụng" và bị loại khỏi công thức; không bao giờ trả về điểm giả.
     */
    Double calculateSimilarity(Long resumeId, String jdContent, int topChunks);

    /** Xóa mọi vector (chunk và vector cũ) của một CV. */
    void deleteResume(Long resumeId);

    /** Xóa mọi vector (chunk và vector cũ) của một JD. */
    void deleteJobDescription(Long jdId);
}
