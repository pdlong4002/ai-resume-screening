package com.screenly.jd.service;

import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.repository.UserRepository;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.jd.dto.request.JdApplyRequest;
import com.screenly.jd.dto.response.JobApplicationResponse;
import com.screenly.jd.entity.ApplicationStageEvent;
import com.screenly.jd.entity.JobApplication;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.enums.ApplicationSource;
import com.screenly.jd.enums.JobApplicationStatus;
import com.screenly.jd.enums.RejectionReason;
import com.screenly.jd.repository.ApplicationStageEventRepository;
import com.screenly.jd.repository.JobApplicationRepository;
import com.screenly.jd.repository.JobDescriptionRepository;
import com.screenly.notification.repository.NotificationRepository;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.resume.repository.ResumeRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;

/** N18a (G103): chuyển bước ghi lịch sử, luật HIRED / REJECTED, thẻ không có ứng viên, ứng tuyển vào thẻ có sẵn. */
@SpringBootTest
@ActiveProfiles("test")
class PipelineStageTest {

    @Autowired private ApplicationPipelineService pipelineService;
    @Autowired private JobDescriptionService jdService;
    @Autowired private ApplicationStageEventRepository stageEventRepository;
    @Autowired private JobApplicationRepository jobApplicationRepository;
    @Autowired private JobDescriptionRepository jdRepository;
    @Autowired private ResumeRepository resumeRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private NotificationRepository notificationRepository;

    private User recruiter;
    private User candidate;
    private JobDescription jd;
    private Resume candidateCv;

    @BeforeEach
    void setUp() {
        clean();
        recruiter = saveUser("pipe_recruiter@example.com", Role.RECRUITER);
        candidate = saveUser("pipe_candidate@example.com", Role.CANDIDATE);
        jd = jdRepository.save(JobDescription.builder()
                .ownerId(recruiter.getId()).title("Backend Engineer").rawText("Java").build());
        candidateCv = saveResume(candidate.getId(), "candidate.pdf", null);
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
        clean();
    }

    @Test
    void applyCreatesCardWithFirstStageEvent() {
        login(candidate);
        JobApplicationResponse applied = jdService.applyToJob(jd.getId(), applyRequest(candidateCv));

        JobApplication card = jobApplicationRepository.findById(applied.getId()).orElseThrow();
        assertThat(card.getSource()).isEqualTo(ApplicationSource.APPLICATION);
        assertThat(card.getStageChangedAt()).isNotNull();
        assertThat(events(card)).extracting(ApplicationStageEvent::getFromStatus, ApplicationStageEvent::getToStatus)
                .containsExactly(tuple(null, JobApplicationStatus.APPLIED));
        // Góc nhìn ứng viên không có trường nội bộ
        assertThat(applied.getSource()).isNull();
        assertThat(applied.getRecruiterNote()).isNull();
    }

    @Test
    void movingRecordsHistory_RejectedGetsDefaultReason_AndLeavingClearsIt() {
        JobApplication card = candidateCard();
        login(recruiter);

        pipelineService.moveStage(card.getId(), JobApplicationStatus.INTERVIEW, null);
        JobApplicationResponse rejected = pipelineService.moveStage(card.getId(), JobApplicationStatus.REJECTED, null);
        assertThat(rejected.getRejectionReason()).isEqualTo(RejectionReason.NOT_FIT);

        // Đổi lý do khi vẫn ở REJECTED cũng là một sự kiện
        pipelineService.moveStage(card.getId(), JobApplicationStatus.REJECTED, RejectionReason.OTHER);
        JobApplicationResponse back = pipelineService.moveStage(card.getId(), JobApplicationStatus.REVIEWING, RejectionReason.OTHER);
        assertThat(back.getRejectionReason()).isNull();

        assertThat(events(card)).extracting(ApplicationStageEvent::getToStatus).containsExactly(
                JobApplicationStatus.INTERVIEW, JobApplicationStatus.REJECTED,
                JobApplicationStatus.REJECTED, JobApplicationStatus.REVIEWING);
        assertThat(events(card)).allSatisfy(e -> assertThat(e.getActorId()).isEqualTo(recruiter.getId()));
    }

    @Test
    void candidateCardCannotBeMarkedHiredManually() {
        JobApplication card = candidateCard();
        login(recruiter);

        assertThatThrownBy(() -> pipelineService.moveStage(card.getId(), JobApplicationStatus.HIRED, null))
                .isInstanceOf(AppException.class)
                .extracting(e -> ((AppException) e).getErrorCode())
                .isEqualTo(ErrorCode.INVALID_INPUT);
        assertThat(jobApplicationRepository.findById(card.getId()).orElseThrow().getStatus())
                .isEqualTo(JobApplicationStatus.APPLIED);
    }

    @Test
    void cardWithoutCandidate_MovesAndHires_WithoutNotification() {
        Resume uploadedByRecruiter = saveResume(recruiter.getId(), "uploaded.pdf",
                "{\"fullName\":\"Le Van Upload\",\"email\":\"upload@example.com\"}");
        JobApplication card = jobApplicationRepository.save(JobApplication.builder()
                .jdId(jd.getId()).resumeId(uploadedByRecruiter.getId())
                .source(ApplicationSource.TALENT_POOL).addedBy(recruiter.getId()).build());
        login(recruiter);

        pipelineService.moveStage(card.getId(), JobApplicationStatus.INTERVIEW, null);
        JobApplicationResponse hired = pipelineService.moveStage(card.getId(), JobApplicationStatus.HIRED, null);

        assertThat(hired.getStatus()).isEqualTo(JobApplicationStatus.HIRED);
        assertThat(hired.getSource()).isEqualTo(ApplicationSource.TALENT_POOL);
        // Không có tài khoản: tên, email lấy từ CV đã phân tích
        assertThat(hired.getCandidateName()).isEqualTo("Le Van Upload");
        assertThat(hired.getCandidateEmail()).isEqualTo("upload@example.com");
        assertThat(notificationRepository.count()).isZero();
    }

    @Test
    void candidateApplyingWithCvAlreadyOnBoard_AttachesToThatCard() {
        JobApplication card = jobApplicationRepository.save(JobApplication.builder()
                .jdId(jd.getId()).resumeId(candidateCv.getId())
                .source(ApplicationSource.TALENT_POOL).addedBy(recruiter.getId())
                .status(JobApplicationStatus.REJECTED).build());

        login(candidate);
        JobApplicationResponse applied = jdService.applyToJob(jd.getId(), applyRequest(candidateCv));

        assertThat(applied.getId()).isEqualTo(card.getId());
        assertThat(jobApplicationRepository.count()).isEqualTo(1);
        JobApplication updated = jobApplicationRepository.findById(card.getId()).orElseThrow();
        assertThat(updated.getCandidateId()).isEqualTo(candidate.getId());
        // Từng bị loại khi chỉ là CV trong kho: ứng viên nộp thì vào lại bước đầu
        assertThat(updated.getStatus()).isEqualTo(JobApplicationStatus.APPLIED);
        assertThat(updated.getRejectionReason()).isNull();

        assertThatThrownBy(() -> jdService.applyToJob(jd.getId(), applyRequest(candidateCv)))
                .isInstanceOf(AppException.class);
    }

    @Test
    void oneCardPerCvPerJob() {
        jobApplicationRepository.save(JobApplication.builder()
                .jdId(jd.getId()).resumeId(candidateCv.getId()).source(ApplicationSource.TALENT_POOL).build());

        assertThatThrownBy(() -> jobApplicationRepository.saveAndFlush(JobApplication.builder()
                .jdId(jd.getId()).resumeId(candidateCv.getId()).source(ApplicationSource.SCREENING).build()))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void otherRecruiterCannotMoveCards() {
        JobApplication card = candidateCard();
        login(saveUser("pipe_other@example.com", Role.RECRUITER));

        assertThatThrownBy(() -> pipelineService.moveStage(card.getId(), JobApplicationStatus.REVIEWING, null))
                .isInstanceOf(AppException.class)
                .extracting(e -> ((AppException) e).getErrorCode())
                .isEqualTo(ErrorCode.UNAUTHORIZED);
        assertThat(events(card)).isEmpty();
    }

    private JobApplication candidateCard() {
        return jobApplicationRepository.save(JobApplication.builder()
                .jdId(jd.getId()).candidateId(candidate.getId()).resumeId(candidateCv.getId()).build());
    }

    private List<ApplicationStageEvent> events(JobApplication card) {
        return stageEventRepository.findByApplicationIdOrderByCreatedAtAscIdAsc(card.getId());
    }

    private static JdApplyRequest applyRequest(Resume cv) {
        JdApplyRequest request = new JdApplyRequest();
        request.setResumeId(cv.getId());
        return request;
    }

    private Resume saveResume(Long ownerId, String filename, String parsedJson) {
        return resumeRepository.save(Resume.builder()
                .ownerId(ownerId).originalFilename(filename).storageKey(filename)
                .contentType("application/pdf").sizeBytes(1L).status(ResumeStatus.READY)
                .parsedJson(parsedJson).build());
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
        stageEventRepository.deleteAll();
        jobApplicationRepository.deleteAll();
        resumeRepository.deleteAll();
        jdRepository.deleteAll();
        userRepository.deleteAll();
    }
}
