package com.screenly.resume.dto.response;

import com.screenly.resume.enums.ResumeStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ResumeUploadResponse {
    private Long resumeId;
    private Long taskId;
    private ResumeStatus status;
    private String originalFilename;
    private Long previousResumeId;
}
