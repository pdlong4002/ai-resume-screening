package com.screenly.jd.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** N21: link tin tuyển dụng cần lấy nội dung. */
public record JdUrlRequest(@NotBlank(message = "URL is required") @Size(max = 2000, message = "URL is too long") String url) {
}
