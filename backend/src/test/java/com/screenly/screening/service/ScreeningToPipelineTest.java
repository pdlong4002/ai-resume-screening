package com.screenly.screening.service;

import com.screenly.audit.entity.AuditLog;
import com.screenly.audit.enums.AuditAction;
import com.screenly.audit.repository.AuditLogRepository;
import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.repository.UserRepository;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.jd.dto.response.AddToPipelineResult;
import com.screenly.jd.dto.response.AddToPipelineResult.Outcome;
import com.screenly.jd.entity.JobApplication;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.enums.ApplicationSource;
import com.screenly.jd.enums.JobApplicationStatus;
import com.screenly.jd.repository.ApplicationStageEventRepository;
import com.screenly.jd.repository.JobApplicationRepository;
import com.screenly.jd.repository.JobDescriptionRepository;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.resume.repository.ResumeRepository;
import com.screenly.screening.dto.response.ScreeningItemResponse;
import com.screenly.screening.entity.Screening;
import com.screenly.screening.entity.ScreeningItem;
import com.screenly.screening.enums.ScreeningDecision;
import com.screenly.screening.enums.ScreeningStatus;
import com.screenly.screening.repository.ScreeningItemRepository;
import com.screenly.screening.repository.ScreeningRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;

import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** N18c (G105): đưa người đã Shortlist từ phiên lọc sang pipeline của tin, kể cả phiên ẩn danh (ghi audit). */
@SpringBootTest
@ActiveProfiles("test")
class ScreeningToPipelineTest {

    @Autowired private ScreeningService screeningService;
    @Autowired private ScreeningRepository screeningRepository;
    @Autowired private ScreeningItemRepository screeningItemRepository;
    @Autowired private JobApplicationRepository jobApplicationRepository;
    @Autowired private ApplicationStageEventRepository stageEventRepository;
    @Autowired private JobDescriptionRepository jdRepository;
    @Autowired private ResumeRepository resumeRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private AuditLogRepository auditLogRepository;

    private User recruiter;
    private Screening screening;
    private final List<ScreeningItem> items = new ArrayList<>();

    @BeforeEach
    void setUp() {
        clean();
        recruiter = userRepository.save(User.builder()
                .email("s2p_recruiter@example.com").passwordHash("x").fullName("R").role(Role.RECRUITER).build());
        login(recruiter);
        JobDescription jd = jdRepository.save(JobDescription.builder()
                .ownerId(recruiter.getId()).title("Backend").rawText("Java").build());
        screening = screeningRepository.save(Screening.builder()
                .recruiterId(recruiter.getId()).jdId(jd.getId()).name("Batch").status(ScreeningStatus.COMPLETED).build());
        ScreeningDecision[] decisions = {ScreeningDecision.SHORTLISTED, ScreeningDecision.SHORTLISTED, ScreeningDecision.PENDING};
        for (int i = 0; i < decisions.length; i++) {
            Resume cv = resumeRepository.save(Resume.builder()
                    .ownerId(recruiter.getId()).originalFilename("cv" + i + ".pdf").storageKey("cv" + i)
                    .contentType("application/pdf").sizeBytes(1L).status(ResumeStatus.READY).build());
            items.add(screeningItemRepository.save(ScreeningItem.builder()
                    .screeningId(screening.getId()).resumeId(cv.getId()).decision(decisions[i]).build()));
        }
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
        clean();
    }

    @Test
    void shortlistedGoToPipeline_OthersAreReported_AndResultsShowStage() {
        List<AddToPipelineResult> results = screeningService.moveToPipeline(screening.getId(),
                items.stream().map(ScreeningItem::getId).toList());

        assertThat(results).extracting(AddToPipelineResult::getOutcome)
                .containsExactly(Outcome.ADDED, Outcome.ADDED, Outcome.NOT_SHORTLISTED);
        JobApplication card = jobApplicationRepository.findById(results.getFirst().getApplicationId()).orElseThrow();
        assertThat(card.getSource()).isEqualTo(ApplicationSource.SCREENING);
        assertThat(card.getStatus()).isEqualTo(JobApplicationStatus.SHORTLISTED);
        assertThat(card.getCandidateId()).isNull();

        // Lần hai: đã có trong pipeline
        assertThat(screeningService.moveToPipeline(screening.getId(), List.of(items.getFirst().getId())))
                .extracting(AddToPipelineResult::getOutcome).containsExactly(Outcome.ALREADY_IN_PIPELINE);

        // Bảng xếp hạng biết ai đang ở bước nào
        List<ScreeningItemResponse> rows = screeningService
                .getScreeningResults(screening.getId(), 1, 10, "createdAt", "asc", null, null, null).getItems();
        assertThat(rows).extracting(ScreeningItemResponse::getPipelineStatus)
                // các dòng tạo cùng mili giây nên thứ tự theo createdAt không cố định
                .containsExactlyInAnyOrder(JobApplicationStatus.SHORTLISTED, JobApplicationStatus.SHORTLISTED, null);
        // Không ẩn danh thì không ghi audit lộ danh tính
        assertThat(auditLogRepository.findAll()).extracting(AuditLog::getAction)
                .doesNotContain(AuditAction.SCREENING_IDENTITY_REVEALED);
    }

    @Test
    void blindScreening_IsAllowed_AndAudited() {
        screeningService.updateBlindMode(screening.getId(), true);

        screeningService.moveToPipeline(screening.getId(), List.of(items.getFirst().getId()));

        assertThat(auditLogRepository.findAll()).extracting(AuditLog::getAction)
                .contains(AuditAction.SCREENING_IDENTITY_REVEALED);
    }

    @Test
    void itemsOfAnotherScreeningAreRejected() {
        Screening other = screeningRepository.save(Screening.builder()
                .recruiterId(recruiter.getId()).jdId(screening.getJdId()).name("Other")
                .status(ScreeningStatus.COMPLETED).build());

        assertThatThrownBy(() -> screeningService.moveToPipeline(other.getId(), List.of(items.getFirst().getId())))
                .isInstanceOf(AppException.class)
                .extracting(e -> ((AppException) e).getErrorCode())
                .isEqualTo(ErrorCode.SCREENING_ITEM_NOT_FOUND);
        assertThat(jobApplicationRepository.count()).isZero();
    }

    private static void login(User user) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities()));
    }

    private void clean() {
        items.clear();
        auditLogRepository.deleteAll();
        stageEventRepository.deleteAll();
        jobApplicationRepository.deleteAll();
        screeningItemRepository.deleteAll();
        screeningRepository.deleteAll();
        resumeRepository.deleteAll();
        jdRepository.deleteAll();
        userRepository.deleteAll();
    }
}
