package com.screenly.screening.dto.response;

import lombok.*;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BatchUploadResponse {

    private Long screeningId;
    private int totalSubmitted;
    private int acceptedFiles;
    private int failedFiles;
    private Long batchTaskId;
    private List<BatchResumeItemDto> items;
}
