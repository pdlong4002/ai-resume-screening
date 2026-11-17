package com.screenly.task.service;

import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.common.utils.FindAuthenticatedUserImpl;
import com.screenly.task.dto.response.TaskResponse;
import com.screenly.task.entity.ProcessingTask;
import com.screenly.task.enums.TaskStatus;
import com.screenly.task.enums.TaskType;
import com.screenly.task.mapper.TaskMapper;
import com.screenly.task.repository.ProcessingTaskRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import com.screenly.task.event.TaskRetryEvent;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
public class TaskTrackingServiceImpl implements TaskTrackingService {

    private final ProcessingTaskRepository taskRepository;
    private final TaskMapper taskMapper;
    private final FindAuthenticatedUserImpl securityUtils;
    private final ApplicationEventPublisher eventPublisher;

    @Override
    @Transactional
    public ProcessingTask createTask(TaskType type, Long refId, Long ownerId) {
        ProcessingTask task = ProcessingTask.builder()
                .type(type)
                .refId(refId)
                .ownerId(ownerId)
                .status(TaskStatus.PENDING)
                .attempts(0)
                .build();

        task = taskRepository.save(task);
        log.info("Created processing task: id={}, type={}, refId={}, ownerId={}", task.getId(), type, refId, ownerId);
        return task;
    }

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void updateStatus(Long taskId, TaskStatus status) {
        ProcessingTask task = getTask(taskId);
        task.setStatus(status);
        taskRepository.save(task);
        log.info("Updated task status: id={}, status={}", taskId, status);
    }

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void updateRunning(Long taskId) {
        ProcessingTask task = getTask(taskId);
        task.setStatus(TaskStatus.RUNNING);
        taskRepository.save(task);
        log.info("Task is now running: id={}", taskId);
    }

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void updateCompleted(Long taskId) {
        ProcessingTask task = getTask(taskId);
        task.setStatus(TaskStatus.DONE);
        taskRepository.save(task);
        log.info("Task completed successfully: id={}", taskId);
    }

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void updateCompletedWithRef(Long taskId, Long refId) {
        ProcessingTask task = getTask(taskId);
        task.setRefId(refId);
        task.setStatus(TaskStatus.DONE);
        taskRepository.save(task);
        log.info("Task completed successfully: id={}, refId={}", taskId, refId);
    }

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void updateFailed(Long taskId, String errorMessage) {
        ProcessingTask task = getTask(taskId);
        task.setStatus(TaskStatus.FAILED);
        task.setErrorMessage(errorMessage);
        taskRepository.save(task);
        log.error("Task failed: id={}, error={}", taskId, errorMessage);
    }

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void updateProgress(Long taskId, int done, int failed, int total) {
        ProcessingTask task = getTask(taskId);
        task.setProgressTotal(total);
        task.setProgressDone(done);
        task.setProgressFailed(failed);
        taskRepository.save(task);
    }

    @Override
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void incrementAttempts(Long taskId) {
        ProcessingTask task = getTask(taskId);
        task.setAttempts(task.getAttempts() + 1);
        taskRepository.save(task);
        log.info("Incremented task attempts: id={}, attempts={}", taskId, task.getAttempts());
    }

    @Override
    @Transactional(readOnly = true)
    public ProcessingTask getTask(Long taskId) {
        return taskRepository.findById(taskId)
                .orElseThrow(() -> new AppException(ErrorCode.TASK_NOT_FOUND, "Task not found with id: " + taskId));
    }

    @Override
    @Transactional(readOnly = true)
    public TaskResponse getTaskResponse(Long taskId) {
        ProcessingTask task = getTask(taskId);

        // Kiểm tra quyền sở hữu (Ownership Authorization): chỉ chủ sở hữu hoặc ADMIN được phép xem
        User currentUser = securityUtils.getAuthenticatedUser();
        if (!task.getOwnerId().equals(currentUser.getId()) && currentUser.getRole() != Role.ADMIN) {
            log.warn("Access denied: User {} tried to access task {} owned by {}",
                    currentUser.getId(), taskId, task.getOwnerId());
            throw new AppException(ErrorCode.UNAUTHORIZED);
        }

        return taskMapper.toTaskResponse(task);
    }

    @Override
    @Transactional
    public TaskResponse retryTask(Long taskId) {
        ProcessingTask task = getTask(taskId);

        // Kiểm tra quyền sở hữu: chỉ chủ sở hữu hoặc ADMIN được phép retry task
        User currentUser = securityUtils.getAuthenticatedUser();
        if (!task.getOwnerId().equals(currentUser.getId()) && currentUser.getRole() != Role.ADMIN) {
            log.warn("Access denied: User {} tried to retry task {} owned by {}",
                    currentUser.getId(), taskId, task.getOwnerId());
            throw new AppException(ErrorCode.UNAUTHORIZED);
        }

        // P3a: text JD không được lưu lại khi tạo ở nền, nên không có gì để chạy lại; người dùng gửi lại JD
        if (task.getType() == TaskType.PARSE_JD) {
            throw new AppException(ErrorCode.INVALID_INPUT,
                    "Job description tasks cannot be retried. Please submit the job description again.");
        }

        task.setStatus(TaskStatus.PENDING);
        task.setErrorMessage(null);
        task.setAttempts(task.getAttempts() + 1);
        task = taskRepository.save(task);

        log.info("Task id={} marked for retry (new attempt={}). Publishing TaskRetryEvent...",
                task.getId(), task.getAttempts());

        eventPublisher.publishEvent(new TaskRetryEvent(task.getId(), task.getRefId(), task.getType()));

        return taskMapper.toTaskResponse(task);
    }
}
