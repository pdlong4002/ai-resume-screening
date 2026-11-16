package com.screenly.task.dto.response;

import com.screenly.task.enums.TaskStatus;
import com.screenly.task.enums.TaskType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TaskResponse {
    private Long id;
    private TaskType type;
    private Long refId;
    private Long ownerId;
    private TaskStatus status;
    private int attempts;
    private String errorMessage;
    /** Tiến độ batch: tổng / đã xử lý / lỗi (null với task đơn lẻ) */
    private Integer progressTotal;
    private Integer progressDone;
    private Integer progressFailed;
    private Instant createdAt;
    private Instant updatedAt;
}
