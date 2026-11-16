package com.screenly.task.service;

import com.screenly.task.dto.response.TaskResponse;
import com.screenly.task.entity.ProcessingTask;
import com.screenly.task.enums.TaskStatus;
import com.screenly.task.enums.TaskType;

public interface TaskTrackingService {

    ProcessingTask createTask(TaskType type, Long refId, Long ownerId);

    void updateStatus(Long taskId, TaskStatus status);

    void updateRunning(Long taskId);

    void updateCompleted(Long taskId);

    void updateFailed(Long taskId, String errorMessage);

    void incrementAttempts(Long taskId);

    /** Cập nhật tiến độ batch (transaction riêng để frontend polling thấy ngay). */
    void updateProgress(Long taskId, int done, int failed, int total);

    ProcessingTask getTask(Long taskId);

    TaskResponse getTaskResponse(Long taskId);

    TaskResponse retryTask(Long taskId);
}
