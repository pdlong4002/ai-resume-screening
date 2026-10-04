package com.screenly.screening.dto.response;

import com.screenly.resume.enums.ResumeStatus;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BatchResumeItemDto {

    private Long resumeId;
    private String originalFilename;
    private ResumeStatus status;
    private String errorMessage;
}
