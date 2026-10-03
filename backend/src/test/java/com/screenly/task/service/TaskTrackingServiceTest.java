package com.screenly.task.service;

import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.repository.UserRepository;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.task.dto.response.TaskResponse;
import com.screenly.task.entity.ProcessingTask;
import com.screenly.task.enums.TaskStatus;
import com.screenly.task.enums.TaskType;
import com.screenly.task.repository.ProcessingTaskRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
public class TaskTrackingServiceTest {

    @Autowired
    private TaskTrackingService taskTrackingService;

    @Autowired
    private ProcessingTaskRepository taskRepository;

    @Autowired
    private UserRepository userRepository;

    private User owner;
    private User otherUser;

    @BeforeEach
    void setUp() {
        taskRepository.deleteAll();
        userRepository.deleteAll();

        owner = userRepository.save(User.builder()
                .email("task_owner@example.com")
                .passwordHash("hashed")
                .fullName("Task Owner")
                .role(Role.CANDIDATE)
                .build());

        otherUser = userRepository.save(User.builder()
                .email("other_user@example.com")
                .passwordHash("hashed")
                .fullName("Other User")
                .role(Role.CANDIDATE)
                .build());

        // Set security context to owner
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(owner, null, owner.getAuthorities())
        );
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
        taskRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void createTask_Success() {
        ProcessingTask task = taskTrackingService.createTask(TaskType.PARSE_RESUME, 100L, owner.getId());

        assertNotNull(task.getId());
        assertEquals(TaskType.PARSE_RESUME, task.getType());
        assertEquals(100L, task.getRefId());
        assertEquals(owner.getId(), task.getOwnerId());
        assertEquals(TaskStatus.PENDING, task.getStatus());
        assertEquals(0, task.getAttempts());
    }

    @Test
    void updateStatusLifecycle_Success() {
        ProcessingTask task = taskTrackingService.createTask(TaskType.PARSE_RESUME, 101L, owner.getId());

        taskTrackingService.updateRunning(task.getId());
        assertEquals(TaskStatus.RUNNING, taskTrackingService.getTask(task.getId()).getStatus());

        taskTrackingService.incrementAttempts(task.getId());
        assertEquals(1, taskTrackingService.getTask(task.getId()).getAttempts());

        taskTrackingService.updateCompleted(task.getId());
        assertEquals(TaskStatus.DONE, taskTrackingService.getTask(task.getId()).getStatus());
    }

    @Test
    void updateFailed_SetsStatusAndErrorMessage() {
        ProcessingTask task = taskTrackingService.createTask(TaskType.MATCH_PAIR, 102L, owner.getId());

        taskTrackingService.updateFailed(task.getId(), "Connection timed out");
        ProcessingTask failedTask = taskTrackingService.getTask(task.getId());

        assertEquals(TaskStatus.FAILED, failedTask.getStatus());
        assertEquals("Connection timed out", failedTask.getErrorMessage());
    }

    @Test
    void getTaskResponse_AsOwner_Success() {
        ProcessingTask task = taskTrackingService.createTask(TaskType.PARSE_RESUME, 103L, owner.getId());

        TaskResponse response = taskTrackingService.getTaskResponse(task.getId());
        assertNotNull(response);
        assertEquals(task.getId(), response.getId());
        assertEquals(TaskStatus.PENDING, response.getStatus());
    }

    @Test
    void getTaskResponse_AsOtherUser_ThrowsUnauthorized() {
        ProcessingTask task = taskTrackingService.createTask(TaskType.PARSE_RESUME, 104L, owner.getId());

        // Switch authenticated user to otherUser
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(otherUser, null, otherUser.getAuthorities())
        );

        AppException ex = assertThrows(AppException.class, () -> taskTrackingService.getTaskResponse(task.getId()));
        assertEquals(ErrorCode.UNAUTHORIZED, ex.getErrorCode());
    }
}
