package com.screenly.jd.dto.request;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/** N18b: thêm CV từ Kho ứng viên vào pipeline của một tin. Nguồn do server đặt, không nhận từ client. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AddToPipelineRequest {

    @NotEmpty(message = "resumeIds must not be empty")
    @Size(max = 50, message = "At most 50 resumes per request")
    private List<Long> resumeIds;
}
