package com.screenly.jd.dto.request;

import com.screenly.jd.dto.JdPostingDetails;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** N36: sửa tiêu đề + thông tin tin tuyển dụng (nội dung JD không đổi, nên không cần AI phân tích lại). */
public record JdUpdateRequest(
        @NotBlank @Size(max = 255) String title,
        @NotNull @Valid JdPostingDetails posting
) {
}
