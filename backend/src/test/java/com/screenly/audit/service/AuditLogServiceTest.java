package com.screenly.audit.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.screenly.audit.entity.AuditLog;
import com.screenly.audit.enums.AuditAction;
import com.screenly.audit.repository.AuditLogRepository;
import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.repository.UserRepository;
import com.screenly.common.utils.JsonColumns;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.repository.JobDescriptionRepository;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.resume.repository.ResumeRepository;
import com.screenly.resume.service.ResumeService;
import com.screenly.screening.dto.request.UpdateScreeningItemRequest;
import com.screenly.screening.entity.Screening;
import com.screenly.screening.entity.ScreeningItem;
import com.screenly.screening.enums.ScreeningDecision;
import com.screenly.screening.enums.ScreeningStatus;
import com.screenly.screening.repository.ScreeningItemRepository;
import com.screenly.screening.repository.ScreeningRepository;
import com.screenly.screening.service.ScreeningService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/** Audit log (G36/G37): ghi sau commit, đúng actor, không ghi khi rollback. */
@SpringBootTest
@ActiveProfiles("test")
class AuditLogServiceTest {

    @Autowired private AuditLogService auditLogService;
    @Autowired private AuditLogRepository auditLogRepository;
    @Autowired private ResumeService resumeService;
    @Autowired private ScreeningService screeningService;
    @Autowired private ResumeRepository resumeRepository;
    @Autowired private ScreeningRepository screeningRepository;
    @Autowired private ScreeningItemRepository screeningItemRepository;
    @Autowired private JobDescriptionRepository jdRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private PlatformTransactionManager transactionManager;
    @Autowired private ObjectMapper objectMapper;

    private User recruiter;

    @BeforeEach
    void setUp() {
        clean();
        recruiter = userRepository.save(User.builder()
                .email("audit_recruiter@example.com").passwordHash("x").fullName("R").role(Role.RECRUITER).build());
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(recruiter, null, recruiter.getAuthorities()));
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
        clean();
    }

    @Test
    void deleteResume_WritesAuditWithActor_AndNoCvContent() throws Exception {
        Resume resume = resumeRepository.save(Resume.builder()
                .ownerId(recruiter.getId()).originalFilename("Nguyen_Van_A_CV.pdf").storageKey("k1")
                .contentType("application/pdf").sizeBytes(1L).status(ResumeStatus.READY).build());

        resumeService.deleteResume(resume.getId());

        List<AuditLog> logs = auditLogRepository.findByEntityTypeAndEntityIdOrderByCreatedAtDesc("RESUME", resume.getId());
        assertThat(logs).hasSize(1);
        AuditLog log = logs.get(0);
        assertThat(log.getAction()).isEqualTo(AuditAction.RESUME_DELETED);
        assertThat(log.getActorId()).isEqualTo(recruiter.getId());
        assertThat(log.getCreatedAt()).isNotNull();
        // Không lưu tên file (có thể chứa tên ứng viên)
        assertThat(log.getMetadata()).doesNotContain("Nguyen_Van_A");
    }

    @Test
    void changingDecision_RecordsFromAndTo_ButSameDecisionIsNotLogged() throws Exception {
        JobDescription jd = jdRepository.save(JobDescription.builder()
                .ownerId(recruiter.getId()).title("JD").rawText("Java").build());
        Screening screening = screeningRepository.save(Screening.builder()
                .recruiterId(recruiter.getId()).jdId(jd.getId()).name("S").status(ScreeningStatus.COMPLETED).build());
        Resume resume = resumeRepository.save(Resume.builder()
                .ownerId(recruiter.getId()).originalFilename("cv.pdf").storageKey("k2")
                .contentType("application/pdf").sizeBytes(1L).status(ResumeStatus.READY).build());
        ScreeningItem item = screeningItemRepository.save(ScreeningItem.builder()
                .screeningId(screening.getId()).resumeId(resume.getId()).decision(ScreeningDecision.PENDING).build());

        UpdateScreeningItemRequest shortlist = new UpdateScreeningItemRequest();
        shortlist.setDecision(ScreeningDecision.SHORTLISTED);
        screeningService.updateItemDecision(screening.getId(), item.getId(), shortlist);
        screeningService.updateItemDecision(screening.getId(), item.getId(), shortlist); // không đổi -> không log

        List<AuditLog> logs = auditLogRepository.findByEntityTypeAndEntityIdOrderByCreatedAtDesc("SCREENING_ITEM", item.getId());
        assertThat(logs).hasSize(1);
        Map<?, ?> metadata = JsonColumns.read(objectMapper, logs.get(0).getMetadata(), Map.class);
        assertThat(metadata.get("from")).isEqualTo("PENDING");
        assertThat(metadata.get("to")).isEqualTo("SHORTLISTED");
    }

    @Test
    void rolledBackTransaction_LeavesNoAuditLog() {
        TransactionTemplate tx = new TransactionTemplate(transactionManager);
        tx.executeWithoutResult(status -> {
            auditLogService.record(AuditAction.SCREENING_DELETED, "SCREENING", 999L, Map.of());
            status.setRollbackOnly();
        });

        assertThat(auditLogRepository.findByEntityTypeAndEntityIdOrderByCreatedAtDesc("SCREENING", 999L)).isEmpty();
    }

    @Test
    void recordOutsideTransaction_IsWrittenImmediately() {
        auditLogService.record(AuditAction.SCREENING_EXPORTED, "SCREENING", 777L, Map.of("format", "CSV"));

        assertThat(auditLogRepository.findByEntityTypeAndEntityIdOrderByCreatedAtDesc("SCREENING", 777L))
                .singleElement()
                .satisfies(log -> assertThat(log.getActorId()).isEqualTo(recruiter.getId()));
    }

    private void clean() {
        auditLogRepository.deleteAll();
        screeningItemRepository.deleteAll();
        screeningRepository.deleteAll();
        resumeRepository.deleteAll();
        jdRepository.deleteAll();
        userRepository.deleteAll();
    }
}
