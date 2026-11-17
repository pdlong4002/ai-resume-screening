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
import com.screenly.task.event.TaskRetryEvent;
import com.screenly.task.mapper.TaskMapper;
import com.screenly.task.repository.ProcessingTaskRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class TaskRetryTest {

    @Mock
    private ProcessingTaskRepository taskRepository;

    @Mock
    private TaskMapper taskMapper;

    @Mock
    private FindAuthenticatedUserImpl securityUtils;

    @Mock
    private ApplicationEventPublisher eventPublisher;

    @InjectMocks
    private TaskTrackingServiceImpl taskTrackingService;

    private User testUser;
    private ProcessingTask testTask;

    @BeforeEach
    void setUp() {
        testUser = User.builder()
                .id(1L)
                .email("test@screenly.com")
                .role(Role.RECRUITER)
                .build();

        testTask = ProcessingTask.builder()
                .id(100L)
                .type(TaskType.SCREENING_BATCH)
                .refId(50L)
                .ownerId(1L)
                .status(TaskStatus.FAILED)
                .attempts(1)
                .errorMessage("API rate limit exceeded")
                .build();
    }

    @Test
    void retryTask_success_resetsStatusAndIncrementsAttemptsAndPublishesEvent() {
        when(taskRepository.findById(100L)).thenReturn(Optional.of(testTask));
        when(securityUtils.getAuthenticatedUser()).thenReturn(testUser);
        when(taskRepository.save(any(ProcessingTask.class))).thenAnswer(invocation -> invocation.getArgument(0));

        TaskResponse mockResponse = TaskResponse.builder()
                .id(100L)
                .status(TaskStatus.PENDING)
                .attempts(2)
                .build();
        when(taskMapper.toTaskResponse(any(ProcessingTask.class))).thenReturn(mockResponse);

        TaskResponse response = taskTrackingService.retryTask(100L);

        assertNotNull(response);
        assertEquals(TaskStatus.PENDING, testTask.getStatus());
        assertNull(testTask.getErrorMessage());
        assertEquals(2, testTask.getAttempts());

        ArgumentCaptor<TaskRetryEvent> eventCaptor = ArgumentCaptor.forClass(TaskRetryEvent.class);
        verify(eventPublisher).publishEvent(eventCaptor.capture());

        TaskRetryEvent captured = eventCaptor.getValue();
        assertEquals(100L, captured.taskId());
        assertEquals(50L, captured.refId());
        assertEquals(TaskType.SCREENING_BATCH, captured.type());
    }

    @Test
    void retryTask_unauthorizedUser_throwsAppException() {
        User otherUser = User.builder()
                .id(999L)
                .email("other@screenly.com")
                .role(Role.CANDIDATE)
                .build();

        when(taskRepository.findById(100L)).thenReturn(Optional.of(testTask));
        when(securityUtils.getAuthenticatedUser()).thenReturn(otherUser);

        AppException ex = assertThrows(AppException.class, () -> taskTrackingService.retryTask(100L));
        assertEquals(ErrorCode.UNAUTHORIZED, ex.getErrorCode());
        verify(eventPublisher, never()).publishEvent(any());
    }

    /** P3a: task tạo JD ở nền không giữ text JD, nên retry phải báo lỗi rõ thay vì treo ở PENDING. */
    @Test
    void retryTask_parseJd_rejectedWithoutChangingTask() {
        testTask.setType(TaskType.PARSE_JD);
        when(taskRepository.findById(100L)).thenReturn(Optional.of(testTask));
        when(securityUtils.getAuthenticatedUser()).thenReturn(testUser);

        AppException ex = assertThrows(AppException.class, () -> taskTrackingService.retryTask(100L));

        assertEquals(ErrorCode.INVALID_INPUT, ex.getErrorCode());
        assertEquals(TaskStatus.FAILED, testTask.getStatus());
        verify(eventPublisher, never()).publishEvent(any());
    }
}
