package com.screenly.screening.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import lombok.*;

/** N11: bật/tắt sàng lọc ẩn danh cho một screening. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateBlindModeRequest {

    @NotNull
    @Schema(description = "true = che thông tin nhận dạng ứng viên trong kết quả", example = "true")
    private Boolean enabled;
}
