package com.screenly.notification.service;

import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.repository.UserRepository;
import com.screenly.common.dto.PageResponse;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.jd.entity.JobApplication;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.enums.JobApplicationStatus;
import com.screenly.jd.repository.JobApplicationRepository;
import com.screenly.jd.repository.JobDescriptionRepository;
import com.screenly.jd.service.ApplicationPipelineService;
import com.screenly.notification.dto.response.NotificationResponse;
import com.screenly.notification.enums.NotificationType;
import com.screenly.notification.repository.NotificationRepository;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.resume.repository.ResumeRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** N5b (G84): thông báo in-app khi recruiter đổi trạng thái hồ sơ, và các thao tác đọc/đánh dấu chỉ trên thông báo của mình. */
@SpringBootTest
@ActiveProfiles("test")
class NotificationServiceTest {

    @Autowired private NotificationService notificationService;
    @Autowired private NotificationRepository notificationRepository;
    @Autowired private ApplicationPipelineService pipelineService;
    @Autowired private JobApplicationRepository jobApplicationRepository;
    @Autowired private JobDescriptionRepository jdRepository;
    @Autowired private ResumeRepository resumeRepository;
    @Autowired private UserRepository userRepository;

    private User recruiter;
    private User candidate;
    private User otherCandidate;
    private JobApplication application;

    @BeforeEach
    void setUp() {
        clean();
        recruiter = saveUser("notif_recruiter@example.com", Role.RECRUITER);
        candidate = saveUser("notif_candidate@example.com", Role.CANDIDATE);
        otherCandidate = saveUser("notif_other@example.com", Role.CANDIDATE);
        JobDescription jd = jdRepository.save(JobDescription.builder()
                .ownerId(recruiter.getId()).title("Data Engineer").rawText("Python").build());
        Resume resume = resumeRepository.save(Resume.builder()
                .ownerId(candidate.getId()).originalFilename("cv.pdf").storageKey("cv")
                .contentType("application/pdf").sizeBytes(1L).status(ResumeStatus.READY).build());
        application = jobApplicationRepository.save(JobApplication.builder()
                .jdId(jd.getId()).candidateId(candidate.getId()).resumeId(resume.getId()).build());
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
        clean();
    }

    @Test
    void statusChangeNotifiesTheCandidate() {
        login(recruiter);
        // F27: chỉ lần đầu vào Phỏng vấn và lần đầu bị loại mới báo; kéo qua lại / các bước khác thì không
        pipelineService.moveStage(application.getId(), JobApplicationStatus.REVIEWING, null);
        pipelineService.moveStage(application.getId(), JobApplicationStatus.INTERVIEW, null);
        pipelineService.moveStage(application.getId(), JobApplicationStatus.SHORTLISTED, null);
        pipelineService.moveStage(application.getId(), JobApplicationStatus.INTERVIEW, null);
        pipelineService.moveStage(application.getId(), JobApplicationStatus.OFFER, null);
        pipelineService.moveStage(application.getId(), JobApplicationStatus.REJECTED, null);
        pipelineService.moveStage(application.getId(), JobApplicationStatus.REVIEWING, null);
        pipelineService.moveStage(application.getId(), JobApplicationStatus.REJECTED, null);

        login(candidate);
        assertThat(notificationService.countMyUnread()).isEqualTo(2);
        PageResponse<NotificationResponse> page = notificationService.getMyNotifications(1, 10);

        assertThat(page.getTotalElements()).isEqualTo(2);
        assertThat(page.getItems()).extracting(n -> n.getMetadata().get("to")).containsExactly("REJECTED", "INTERVIEW");
        NotificationResponse newest = page.getItems().getFirst();
        assertThat(newest.getType()).isEqualTo(NotificationType.APPLICATION_STATUS_CHANGED);
        assertThat(newest.getRefId()).isEqualTo(application.getId());
        assertThat(newest.isRead()).isFalse();
        assertThat(newest.getMetadata())
                .containsEntry("jdTitle", "Data Engineer")
                .containsEntry("from", "OFFER")
                .containsEntry("to", "REJECTED");

        // Recruiter không nhận thông báo của chính hành động mình làm
        login(recruiter);
        assertThat(notificationService.countMyUnread()).isZero();
    }

    @Test
    void markReadAndMarkAllRead() {
        Long first = seed(candidate);
        seed(candidate);
        seed(candidate);
        login(candidate);

        NotificationResponse read = notificationService.markRead(first);
        assertThat(read.isRead()).isTrue();
        assertThat(notificationService.countMyUnread()).isEqualTo(2);
        // Đánh dấu lại lần nữa không lỗi
        assertThat(notificationService.markRead(first).isRead()).isTrue();

        assertThat(notificationService.markAllRead()).isEqualTo(2);
        assertThat(notificationService.countMyUnread()).isZero();
        assertThat(notificationService.getMyNotifications(1, 10).getItems()).allMatch(NotificationResponse::isRead);
    }

    @Test
    void cannotReadOrMarkSomeoneElsesNotification() {
        Long othersNotification = seed(otherCandidate);
        login(candidate);

        assertThat(notificationService.getMyNotifications(1, 10).getItems()).isEmpty();
        assertThatThrownBy(() -> notificationService.markRead(othersNotification))
                .isInstanceOf(AppException.class)
                .extracting(e -> ((AppException) e).getErrorCode())
                .isEqualTo(ErrorCode.NOTIFICATION_NOT_FOUND);
        assertThat(notificationService.markAllRead()).isZero();

        login(otherCandidate);
        assertThat(notificationService.countMyUnread()).isEqualTo(1);
    }

    @Test
    void pageSizeIsCapped() {
        login(candidate);

        assertThat(notificationService.getMyNotifications(1, 10_000).getSize())
                .isEqualTo(NotificationServiceImpl.MAX_PAGE_SIZE);
    }

    private Long seed(User user) {
        notificationService.notify(user.getId(), NotificationType.APPLICATION_STATUS_CHANGED, application.getId(),
                Map.of("jdTitle", "Data Engineer", "to", "REVIEWING"));
        return notificationRepository.findAll().getLast().getId();
    }

    private User saveUser(String email, Role role) {
        return userRepository.save(User.builder().email(email).passwordHash("x").fullName("U").role(role).build());
    }

    private static void login(User user) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities()));
    }

    private void clean() {
        notificationRepository.deleteAll();
        jobApplicationRepository.deleteAll();
        resumeRepository.deleteAll();
        jdRepository.deleteAll();
        userRepository.deleteAll();
    }
}
