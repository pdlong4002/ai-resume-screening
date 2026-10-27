package com.screenly.task.controller;

import com.screenly.common.dto.ApiResponse;
import com.screenly.task.dto.response.TaskResponse;
import com.screenly.task.service.TaskTrackingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/tasks")
@RequiredArgsConstructor
@Tag(name = "Processing Task", description = "Asynchronous background task tracking APIs")
public class TaskController {

    private final TaskTrackingService taskTrackingService;

    @GetMapping("/{id}")
    @Operation(summary = "Get background task status and details by task ID (Frontend polling)")
    public ResponseEntity<ApiResponse<TaskResponse>> getTask(@PathVariable("id") Long id) {
        TaskResponse response = taskTrackingService.getTaskResponse(id);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @org.springframework.web.bind.annotation.PostMapping("/{id}/retry")
    @Operation(summary = "Retry a background processing task with exponential backoff and idempotency")
    public ResponseEntity<ApiResponse<TaskResponse>> retryTask(@PathVariable("id") Long id) {
        TaskResponse response = taskTrackingService.retryTask(id);
        return ResponseEntity.ok(ApiResponse.success("Task queued for retry successfully", response));
    }
}
