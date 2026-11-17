package com.screenly.jd.service;

import com.screenly.auth.entity.User;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.common.utils.FindAuthenticatedUser;
import com.screenly.jd.dto.request.JdCreateRequest;
import com.screenly.jd.dto.response.JdResponse;
import com.screenly.jd.dto.response.JdSubmitResponse;
import com.screenly.task.entity.ProcessingTask;
import com.screenly.task.enums.TaskType;
import com.screenly.task.service.TaskTrackingService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class JdSubmissionServiceTest {

    @Mock private JobDescriptionService jobDescriptionService;
    @Mock private TaskTrackingService taskTrackingService;
    @Mock private FindAuthenticatedUser securityUtils;

    /** Giữ công việc nền lại để test chạy nó khi cần (kiểm tra request trả về trước khi gọi LLM). */
    private final List<Runnable> queued = new ArrayList<>();
    private JdSubmissionService service;
    private final User owner = User.builder().id(5L).email("r@example.com").build();

    @BeforeEach
    void setUp() {
        service = new JdSubmissionService(jobDescriptionService, taskTrackingService, securityUtils, queued::add);
    }

    private JdCreateRequest request() {
        return JdCreateRequest.builder().title("Backend").text("Java, Spring Boot").build();
    }

    @Test
    void submit_ReturnsTaskImmediately_LlmRunsOnlyInBackground() {
        when(securityUtils.getAuthenticatedUser()).thenReturn(owner);
        when(taskTrackingService.createTask(TaskType.PARSE_JD, JdSubmissionService.PENDING_REF_ID, 5L))
                .thenReturn(ProcessingTask.builder().id(42L).build());

        JdSubmitResponse response = service.submit(request());

        assertThat(response.getTaskId()).isEqualTo(42L);
        verifyNoInteractions(jobDescriptionService);   // chưa gọi LLM trong request
        assertThat(queued).hasSize(1);
    }

    @Test
    void background_Success_CompletesTaskWithNewJdId() {
        JdCreateRequest req = request();
        when(jobDescriptionService.createJobDescriptionAs(owner, req)).thenReturn(JdResponse.builder().id(99L).build());

        service.process(42L, owner, req);

        InOrder order = inOrder(taskTrackingService, jobDescriptionService);
        order.verify(taskTrackingService).updateRunning(42L);
        order.verify(jobDescriptionService).createJobDescriptionAs(owner, req);
        order.verify(taskTrackingService).updateCompletedWithRef(42L, 99L);
    }

    @Test
    void background_LlmFailure_MarksTaskFailedWithMessage() {
        JdCreateRequest req = request();
        when(jobDescriptionService.createJobDescriptionAs(any(), any()))
                .thenThrow(new AppException(ErrorCode.AI_PROCESSING_ERROR, "LLM quota exceeded"));

        service.process(42L, owner, req);

        verify(taskTrackingService).updateFailed(eq(42L), eq("LLM quota exceeded"));
        verify(taskTrackingService, never()).updateCompletedWithRef(anyLong(), anyLong());
    }

    @Test
    void submit_WithoutText_Rejected_NoTaskCreated() {
        assertThatThrownBy(() -> service.submit(JdCreateRequest.builder().title("x").build()))
                .isInstanceOf(AppException.class);
        verifyNoInteractions(taskTrackingService);
    }
}
