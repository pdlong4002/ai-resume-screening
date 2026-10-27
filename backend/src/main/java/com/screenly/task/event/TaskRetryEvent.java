package com.screenly.task.event;

import com.screenly.task.enums.TaskType;

public record TaskRetryEvent(Long taskId, Long refId, TaskType type) {
}
