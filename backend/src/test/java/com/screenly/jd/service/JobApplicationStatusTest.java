package com.screenly.jd.service;

import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.repository.UserRepository;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.jd.dto.response.JobApplicationResponse;
import com.screenly.jd.entity.JobApplication;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.enums.JobApplicationStatus;
import com.screenly.jd.event.JobApplicationStatusChangedEvent;
import com.screenly.jd.repository.JobApplicationRepository;
import com.screenly.jd.repository.JobDescriptionRepository;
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
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** N5a (G83): recruiter sở hữu JD đổi trạng thái hồ sơ ứng tuyển, phát event cho module thông báo. */
@SpringBootTest
@ActiveProfiles("test")
@RecordApplicationEvents
class JobApplicationStatusTest {

    @Autowired private ApplicationPipelineService pipelineService;
    @Autowired private JobApplicationRepository jobApplicationRepository;
    @Autowired private JobDescriptionRepository jdRepository;
    @Autowired private ResumeRepository resumeRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private ApplicationEvents events;

    private User recruiter;
    private User candidate;
    private JobApplication application;

    @BeforeEach
    void setUp() {
        clean();
        recruiter = saveUser("status_recruiter@example.com", Role.RECRUITER);
        candidate = saveUser("status_candidate@example.com", Role.CANDIDATE);
        JobDescription jd = jdRepository.save(JobDescription.builder()
                .ownerId(recruiter.getId()).title("Backend Engineer").rawText("Java").build());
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
    void jdOwnerMovesApplicationToInterview_AndEventIsPublished() {
        login(recruiter);

        JobApplicationResponse response = pipelineService.moveStage(application.getId(), JobApplicationStatus.INTERVIEW, null);

        assertThat(response.getStatus()).isEqualTo(JobApplicationStatus.INTERVIEW);
        assertThat(jobApplicationRepository.findById(application.getId()).orElseThrow().getStatus())
                .isEqualTo(JobApplicationStatus.INTERVIEW);

        List<JobApplicationStatusChangedEvent> published = events.stream(JobApplicationStatusChangedEvent.class).toList();
        assertThat(published).hasSize(1);
        JobApplicationStatusChangedEvent event = published.getFirst();
        assertThat(event.candidateId()).isEqualTo(candidate.getId());
        assertThat(event.jdTitle()).isEqualTo("Backend Engineer");
        assertThat(event.from()).isEqualTo(JobApplicationStatus.APPLIED);
        assertThat(event.to()).isEqualTo(JobApplicationStatus.INTERVIEW);
    }

    @Test
    void settingTheSameStatusDoesNothing() {
        login(recruiter);

        pipelineService.moveStage(application.getId(), JobApplicationStatus.APPLIED, null);

        assertThat(events.stream(JobApplicationStatusChangedEvent.class)).isEmpty();
    }

    @Test
    void candidateCannotChangeOwnApplicationStatus() {
        login(candidate);

        assertDenied(JobApplicationStatus.OFFER);
    }

    @Test
    void otherRecruiterCannotChangeStatus() {
        login(saveUser("status_other@example.com", Role.RECRUITER));

        assertDenied(JobApplicationStatus.REJECTED);
    }

    @Test
    void unknownApplicationIsNotFound() {
        login(recruiter);

        assertThatThrownBy(() -> pipelineService.moveStage(999_999L, JobApplicationStatus.OFFER, null))
                .isInstanceOf(AppException.class)
                .extracting(e -> ((AppException) e).getErrorCode())
                .isEqualTo(ErrorCode.APPLICATION_NOT_FOUND);
    }

    private void assertDenied(JobApplicationStatus status) {
        assertThatThrownBy(() -> pipelineService.moveStage(application.getId(), status, null))
                .isInstanceOf(AppException.class)
                .extracting(e -> ((AppException) e).getErrorCode())
                .isEqualTo(ErrorCode.UNAUTHORIZED);
        assertThat(jobApplicationRepository.findById(application.getId()).orElseThrow().getStatus())
                .isEqualTo(JobApplicationStatus.APPLIED);
        assertThat(events.stream(JobApplicationStatusChangedEvent.class)).isEmpty();
    }

    private User saveUser(String email, Role role) {
        return userRepository.save(User.builder().email(email).passwordHash("x").fullName("U").role(role).build());
    }

    private static void login(User user) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities()));
    }

    private void clean() {
        jobApplicationRepository.deleteAll();
        resumeRepository.deleteAll();
        jdRepository.deleteAll();
        userRepository.deleteAll();
    }
}
