package com.screenly.task.mapper;

import com.screenly.task.dto.response.TaskResponse;
import com.screenly.task.entity.ProcessingTask;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface TaskMapper {
    TaskResponse toTaskResponse(ProcessingTask task);
}
