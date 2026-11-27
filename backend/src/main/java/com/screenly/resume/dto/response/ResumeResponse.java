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

    /** N28: ứng viên công khai CV cho nhà tuyển dụng. */
    private boolean openToRecruiters;
    /** N14c: ảnh chủ CV trong Kho ứng viên, chỉ khi chủ CV là ứng viên cho nhà tuyển dụng xem ảnh. */
    private String ownerAvatarUrl;
    private Instant createdAt;
    private Instant updatedAt;
}
