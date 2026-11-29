package com.screenly.jd.dto.request;

import com.screenly.jd.dto.JdPostingDetails;
import jakarta.validation.Valid;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JdCreateRequest {

    /**
     * Nội dung mô tả công việc bằng văn bản (dán trực tiếp).
     * Bắt buộc nếu không chọn sampleId.
     */
    private String text;

    /**
     * ID của JD mẫu có sẵn trong hệ thống (nếu chọn mẫu).
     */
    private Long sampleId;

    /**
     * Tiêu đề công việc tùy chỉnh (nếu muốn ghi đè tiêu đề tự động trích xuất).
     */
    private String title;

    /** N36: thông tin tin tuyển dụng (công ty, địa điểm, lương, hạn nộp…); null = không điền. */
    @Valid
    private JdPostingDetails posting;
}
