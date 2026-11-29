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
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.concurrent.Executor;

/**
 * P3a (G31): tạo JD từ text ở nền. Request trả về ngay {@code taskId}; frontend poll {@code /api/tasks/{id}},
 * khi DONE thì {@code refId} của task là id JD vừa tạo.
 * <p>
 * Lúc gửi chưa có JD nên task tạm mang {@code refId = 0} (cột ref_id NOT NULL), gán id thật khi xong.
 * Text JD không được lưu kèm task, nên task lỗi không retry được: người dùng gửi lại.
 */
@Slf4j
@Service
public class JdSubmissionService {

    /** refId tạm khi JD chưa được tạo. */
    static final long PENDING_REF_ID = 0L;

    private final JobDescriptionService jobDescriptionService;
    private final TaskTrackingService taskTrackingService;
    private final FindAuthenticatedUser securityUtils;
    private final Executor taskExecutor;

    public JdSubmissionService(JobDescriptionService jobDescriptionService,
                               TaskTrackingService taskTrackingService,
                               FindAuthenticatedUser securityUtils,
                               @Qualifier("taskExecutor") Executor taskExecutor) {
        this.jobDescriptionService = jobDescriptionService;
        this.taskTrackingService = taskTrackingService;
        this.securityUtils = securityUtils;
        this.taskExecutor = taskExecutor;
    }

    public JdSubmitResponse submit(JdCreateRequest request) {
        if (request == null || !StringUtils.hasText(request.getText())) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Please provide the job description text");
        }
        JobDescriptionServiceImpl.validatePosting(request.getPosting(), null); // báo lỗi ngay, không đợi luồng nền
        User owner = securityUtils.getAuthenticatedUser();
        ProcessingTask task = taskTrackingService.createTask(TaskType.PARSE_JD, PENDING_REF_ID, owner.getId());
        Long taskId = task.getId();
        taskExecutor.execute(() -> process(taskId, owner, request));
        return JdSubmitResponse.builder().taskId(taskId).build();
    }

    /** Chạy trên luồng nền. Package-private để test chạy đồng bộ. */
    void process(Long taskId, User owner, JdCreateRequest request) {
        try {
            taskTrackingService.updateRunning(taskId);
            JdResponse jd = jobDescriptionService.createJobDescriptionAs(owner, request);
            taskTrackingService.updateCompletedWithRef(taskId, jd.getId());
        } catch (Exception e) {
            log.warn("Background JD creation failed: taskId={}: {}", taskId, e.getClass().getSimpleName());
            taskTrackingService.updateFailed(taskId,
                    e instanceof AppException app ? app.getMessage() : "Failed to analyze the job description");
        }
    }
}
