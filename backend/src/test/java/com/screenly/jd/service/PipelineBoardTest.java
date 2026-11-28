package com.screenly.jd.service;

import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.repository.UserRepository;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.jd.dto.JdWeights;
import com.screenly.jd.dto.response.AddToPipelineResult;
import com.screenly.jd.dto.response.AddToPipelineResult.Outcome;
import com.screenly.jd.dto.response.JobApplicationResponse;
import com.screenly.jd.dto.response.PipelineBoardResponse;
import com.screenly.jd.dto.response.StageEventResponse;
import com.screenly.jd.entity.JobApplication;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.enums.ApplicationSource;
import com.screenly.jd.enums.JobApplicationStatus;
import com.screenly.jd.enums.RejectionReason;
import com.screenly.jd.repository.ApplicationStageEventRepository;
import com.screenly.jd.repository.JobApplicationRepository;
import com.screenly.jd.repository.JobDescriptionRepository;
import com.screenly.notification.entity.Notification;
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

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** N18b (G104): bảng theo tin, thêm từ Kho ứng viên (đúng luật quyền), ghi chú nội bộ, lịch sử, rút đơn. */
@SpringBootTest
@ActiveProfiles("test")
class PipelineBoardTest {

    @Autowired private ApplicationPipelineService pipelineService;
    @Autowired private ApplicationStageEventRepository stageEventRepository;
    @Autowired private JobApplicationRepository jobApplicationRepository;
    @Autowired private JobDescriptionRepository jdRepository;
    @Autowired private ResumeRepository resumeRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private NotificationRepository notificationRepository;
    @Autowired private JobDescriptionService jdService;

    private User recruiter;
    private User otherRecruiter;
    private User candidate;
    private JobDescription jd;
    private Resume candidateCv;

    @BeforeEach
    void setUp() {
        clean();
        recruiter = saveUser("board_recruiter@example.com", Role.RECRUITER, "Recruiter One");
        otherRecruiter = saveUser("board_other@example.com", Role.RECRUITER, "Recruiter Two");
        candidate = saveUser("board_candidate@example.com", Role.CANDIDATE, "Candidate");
        jd = jdRepository.save(JobDescription.builder()
                .ownerId(recruiter.getId()).title("Backend Engineer").rawText("Java").build());
        candidateCv = saveResume(candidate.getId(), "candidate.pdf");
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
        clean();
    }

    @Test
    void boardHasOneColumnPerStage_LongestWaitingFirst() {
        Instant now = Instant.now();
        card(saveResume(recruiter.getId(), "a.pdf"), JobApplicationStatus.REVIEWING, now.minus(1, ChronoUnit.DAYS));
        card(saveResume(recruiter.getId(), "b.pdf"), JobApplicationStatus.REVIEWING, now.minus(9, ChronoUnit.DAYS));
        card(saveResume(recruiter.getId(), "c.pdf"), JobApplicationStatus.INTERVIEW, now);
        login(recruiter);

        PipelineBoardResponse board = pipelineService.getBoard(jd.getId());

        assertThat(board.getTotal()).isEqualTo(3);
        assertThat(board.getColumns()).extracting(PipelineBoardResponse.Column::getStatus)
                .containsExactly(JobApplicationStatus.values());
        PipelineBoardResponse.Column reviewing = column(board, JobApplicationStatus.REVIEWING);
        assertThat(reviewing.getCount()).isEqualTo(2);
        assertThat(reviewing.getCards()).extracting(JobApplicationResponse::getResumeFilename).containsExactly("b.pdf", "a.pdf");
        assertThat(column(board, JobApplicationStatus.OFFER).getCards()).isEmpty();
    }

    @Test
    void onlyJdOwnerSeesBoard() {
        login(otherRecruiter);

        assertThatThrownBy(() -> pipelineService.getBoard(jd.getId()))
                .isInstanceOf(AppException.class)
                .extracting(e -> ((AppException) e).getErrorCode())
                .isEqualTo(ErrorCode.UNAUTHORIZED);
    }

    @Test
    void addFromTalentPool_OnlyResumesTheRecruiterMaySee() {
        Resume ownCv = saveResume(recruiter.getId(), "own.pdf");
        Resume othersCv = saveResume(otherRecruiter.getId(), "others.pdf");
        Resume onBoard = saveResume(recruiter.getId(), "onboard.pdf");
        card(onBoard, JobApplicationStatus.INTERVIEW, Instant.now());
        login(recruiter);

        List<AddToPipelineResult> results = pipelineService.addResumes(jd.getId(),
                List.of(ownCv.getId(), othersCv.getId(), candidateCv.getId(), onBoard.getId(), 999_999L),
                ApplicationSource.TALENT_POOL, JobApplicationStatus.REVIEWING);

        assertThat(results).extracting(AddToPipelineResult::getOutcome).containsExactly(
                Outcome.ADDED,
                // CV của recruiter khác, và CV ứng viên chưa từng ứng tuyển vào tin của mình: không được thêm
                Outcome.FORBIDDEN, Outcome.FORBIDDEN,
                Outcome.ALREADY_IN_PIPELINE, Outcome.NOT_FOUND);
        assertThat(results.get(3).getStatus()).isEqualTo(JobApplicationStatus.INTERVIEW);

        JobApplication added = jobApplicationRepository.findById(results.getFirst().getApplicationId()).orElseThrow();
        assertThat(added.getSource()).isEqualTo(ApplicationSource.TALENT_POOL);
        assertThat(added.getStatus()).isEqualTo(JobApplicationStatus.REVIEWING);
        assertThat(added.getCandidateId()).isNull();
        assertThat(added.getAddedBy()).isEqualTo(recruiter.getId());
        assertThat(stageEventRepository.findByApplicationIdOrderByCreatedAtAscIdAsc(added.getId())).hasSize(1);
    }

    @Test
    void candidateWhoAppliedToAnotherJobOfTheRecruiter_CanBeAdded() {
        JobDescription otherJd = jdRepository.save(JobDescription.builder()
                .ownerId(recruiter.getId()).title("Data Engineer").rawText("Python").build());
        jobApplicationRepository.save(JobApplication.builder()
                .jdId(otherJd.getId()).candidateId(candidate.getId()).resumeId(candidateCv.getId()).build());
        login(recruiter);

        List<AddToPipelineResult> results = pipelineService.addResumes(jd.getId(), List.of(candidateCv.getId()),
                ApplicationSource.TALENT_POOL, JobApplicationStatus.REVIEWING);

        assertThat(results.getFirst().getOutcome()).isEqualTo(Outcome.ADDED);

        // F25: CV thuộc tài khoản ứng viên → thẻ gắn người đó, họ nhận thông báo mời và thấy đơn
        JobApplication card = jobApplicationRepository.findById(results.getFirst().getApplicationId()).orElseThrow();
        assertThat(card.getCandidateId()).isEqualTo(candidate.getId());
        assertThat(notificationRepository.findAll()).extracting(Notification::getType)
                .containsExactly(NotificationType.APPLICATION_INVITED);
        // Đưa thẳng vào Đã tuyển không được: phải qua offer ứng viên tự nhận
        assertThatThrownBy(() -> pipelineService.moveStage(card.getId(), JobApplicationStatus.HIRED, null))
                .isInstanceOf(AppException.class);

        login(candidate);
        assertThat(jdService.getMyApplications()).filteredOn(a -> a.getJdId().equals(jd.getId())).singleElement()
                .satisfies(a -> {
                    assertThat(a.isInvitedByRecruiter()).isTrue();
                    assertThat(a.getSource()).isNull();
                });
    }

    /** N34: số người cần tuyển 1–999, bỏ trống = không đặt, chỉ chủ tin. */
    @Test
    void headcount_ValidatedAndClearable() {
        login(recruiter);
        assertThat(jdService.updateHeadcount(jd.getId(), 2).getHeadcount()).isEqualTo(2);
        assertThatThrownBy(() -> jdService.updateHeadcount(jd.getId(), 0)).isInstanceOf(AppException.class);
        assertThat(jdService.updateHeadcount(jd.getId(), null).getHeadcount()).isNull();
        login(candidate);
        assertThatThrownBy(() -> jdService.updateHeadcount(jd.getId(), 3)).isInstanceOf(AppException.class);
    }

    /** N3: trọng số riêng của tin: tổng phải 100, chỉ chủ tin, gửi trống thì về mặc định. */
    @Test
    void jdWeights_MustSumTo100_OwnerOnly_AndCanReset() {
        login(recruiter);
        assertThatThrownBy(() -> jdService.updateJdWeights(jd.getId(), new JdWeights(50, 20, 20, 20)))
                .isInstanceOf(AppException.class);
        assertThat(jdService.updateJdWeights(jd.getId(), new JdWeights(60, 20, 10, 10)).getWeights())
                .isEqualTo(new JdWeights(60, 20, 10, 10));
        assertThat(jdService.updateJdWeights(jd.getId(), null).getWeights()).isNull();
        login(candidate);
        assertThatThrownBy(() -> jdService.updateJdWeights(jd.getId(), new JdWeights(60, 20, 10, 10)))
                .isInstanceOf(AppException.class);
    }

    @Test
    void candidateAlreadyOnBoardWithAnotherCv_IsNotAddedTwice() {
        Resume secondCv = saveResume(candidate.getId(), "candidate-v2.pdf");
        // CV thứ hai recruiter được xem vì đã ứng tuyển vào một tin khác của họ
        JobDescription otherJd = jdRepository.save(JobDescription.builder()
                .ownerId(recruiter.getId()).title("Data Engineer").rawText("Python").build());
        jobApplicationRepository.save(JobApplication.builder()
                .jdId(otherJd.getId()).candidateId(candidate.getId()).resumeId(secondCv.getId()).build());
        JobApplication applied = jobApplicationRepository.save(JobApplication.builder()
                .jdId(jd.getId()).candidateId(candidate.getId()).resumeId(candidateCv.getId()).build());
        login(recruiter);

        List<AddToPipelineResult> results = pipelineService.addResumes(jd.getId(), List.of(secondCv.getId()),
                ApplicationSource.TALENT_POOL, JobApplicationStatus.REVIEWING);

        assertThat(results).singleElement().satisfies(r -> {
            assertThat(r.getOutcome()).isEqualTo(Outcome.ALREADY_IN_PIPELINE);
            assertThat(r.getApplicationId()).isEqualTo(applied.getId());
        });
    }

    @Test
    void recruiterNote_IsHiddenFromCandidate() {
        JobApplication applied = jobApplicationRepository.save(JobApplication.builder()
                .jdId(jd.getId()).candidateId(candidate.getId()).resumeId(candidateCv.getId()).build());
        login(recruiter);

        assertThat(pipelineService.updateRecruiterNote(applied.getId(), "  Mạnh Spring Boot  ").getRecruiterNote())
                .isEqualTo("Mạnh Spring Boot");
        assertThat(pipelineService.updateRecruiterNote(applied.getId(), " ").getRecruiterNote()).isNull();

        login(otherRecruiter);
        assertThatThrownBy(() -> pipelineService.updateRecruiterNote(applied.getId(), "x")).isInstanceOf(AppException.class);
    }

    @Test
    void history_RecruiterSeesActorAndReason_CandidateDoesNot() {
        JobApplication applied = jobApplicationRepository.save(JobApplication.builder()
                .jdId(jd.getId()).candidateId(candidate.getId()).resumeId(candidateCv.getId()).build());
        login(recruiter);
        pipelineService.moveStage(applied.getId(), JobApplicationStatus.REJECTED, RejectionReason.OTHER);

        List<StageEventResponse> recruiterView = pipelineService.getHistory(applied.getId());
        assertThat(recruiterView).singleElement().satisfies(e -> {
            assertThat(e.getActorName()).isEqualTo("Recruiter One");
            assertThat(e.getRejectionReason()).isEqualTo(RejectionReason.OTHER);
        });

        login(candidate);
        assertThat(pipelineService.getHistory(applied.getId())).singleElement().satisfies(e -> {
            assertThat(e.getToStatus()).isEqualTo(JobApplicationStatus.REJECTED);
            assertThat(e.getActorName()).isNull();
            assertThat(e.getRejectionReason()).isNull();
        });

        login(otherRecruiter);
        assertThatThrownBy(() -> pipelineService.getHistory(applied.getId())).isInstanceOf(AppException.class);
    }

    @Test
    void candidateWithdraws_CardBecomesRejectedWithdrawn_OnlyOnce() {
        JobApplication applied = jobApplicationRepository.save(JobApplication.builder()
                .jdId(jd.getId()).candidateId(candidate.getId()).resumeId(candidateCv.getId())
                .status(JobApplicationStatus.INTERVIEW).build());

        login(recruiter);
        assertThatThrownBy(() -> pipelineService.withdraw(applied.getId())).isInstanceOf(AppException.class);

        login(candidate);
        JobApplicationResponse withdrawn = pipelineService.withdraw(applied.getId());
        assertThat(withdrawn.getStatus()).isEqualTo(JobApplicationStatus.REJECTED);
        // Góc nhìn ứng viên không có lý do; trong DB là WITHDRAWN cho recruiter
        assertThat(withdrawn.getRejectionReason()).isNull();
        assertThat(jobApplicationRepository.findById(applied.getId()).orElseThrow().getRejectionReason())
                .isEqualTo(RejectionReason.WITHDRAWN);

        assertThatThrownBy(() -> pipelineService.withdraw(applied.getId()))
                .isInstanceOf(AppException.class)
                .extracting(e -> ((AppException) e).getErrorCode())
                .isEqualTo(ErrorCode.INVALID_INPUT);
    }

    private PipelineBoardResponse.Column column(PipelineBoardResponse board, JobApplicationStatus status) {
        return board.getColumns().stream().filter(c -> c.getStatus() == status).findFirst().orElseThrow();
    }

    private JobApplication card(Resume resume, JobApplicationStatus status, Instant stageChangedAt) {
        return jobApplicationRepository.save(JobApplication.builder()
                .jdId(jd.getId()).resumeId(resume.getId()).status(status)
                .source(ApplicationSource.TALENT_POOL).stageChangedAt(stageChangedAt).build());
    }

    private Resume saveResume(Long ownerId, String filename) {
        return resumeRepository.save(Resume.builder()
                .ownerId(ownerId).originalFilename(filename).storageKey(filename)
                .contentType("application/pdf").sizeBytes(1L).status(ResumeStatus.READY).build());
    }

    private User saveUser(String email, Role role, String name) {
        return userRepository.save(User.builder().email(email).passwordHash("x").fullName(name).role(role).build());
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
