package com.screenly.resume.dto.response;

import com.screenly.ai.dto.ResumeStructuredData;
import com.screenly.resume.enums.ResumeStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ResumeResponse {
    private Long id;
    private Long ownerId;
    private Long screeningId;
    /** N10: bản CV cũ hơn mà bản này thay thế. */
    private Long previousResumeId;
    private String originalFilename;
    private String contentType;
    private Long sizeBytes;
    private String rawText;
    private ResumeStructuredData parsedData;
    private ResumeStatus status;
    private Instant createdAt;
    private Instant updatedAt;
}
