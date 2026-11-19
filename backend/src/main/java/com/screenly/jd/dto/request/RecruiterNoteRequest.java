package com.screenly.jd.dto.request;

import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/** N18b: ghi chú nội bộ của bên tuyển dụng trên một thẻ (rỗng = xóa ghi chú). */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RecruiterNoteRequest {

    @Size(max = 5000, message = "Note must be at most 5000 characters")
    private String note;
}
