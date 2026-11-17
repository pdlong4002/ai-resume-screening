package com.screenly.screening.dto.response;

import com.screenly.screening.enums.ScreeningStatus;
import lombok.*;

import java.time.Instant;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ScreeningResponse {

    private Long id;
    private Long recruiterId;
    private Long jdId;
    private String jdTitle;
    private String name;
    private ScreeningStatus status;
    /** N11: sàng lọc ẩn danh đang bật. */
    private boolean blindMode;
    private long totalResumes;
    private long shortlistedCount;
    private long rejectedCount;
    private long pendingCount;
    private Instant createdAt;
    private Instant updatedAt;
}
