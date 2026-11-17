package com.screenly.jd.service;

import com.screenly.ai.service.VectorStoreService;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import java.util.concurrent.atomic.AtomicBoolean;
import com.screenly.resume.repository.ResumeRepository;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.resume.entity.Resume;
import com.screenly.jd.repository.JobApplicationRepository;
import com.screenly.jd.dto.response.JobApplicationResponse;
import com.screenly.jd.dto.request.JdApplyRequest;
import com.screenly.jd.event.JobApplicationSubmittedEvent;
import org.springframework.test.context.event.RecordApplicationEvents;
import org.springframework.test.context.event.ApplicationEvents;
import com.screenly.ai.client.LlmClient;
import com.screenly.ai.dto.JdStructuredData;
import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.repository.UserRepository;
import com.screenly.jd.dto.request.JdCreateRequest;
import com.screenly.jd.dto.response.JdResponse;
import com.screenly.jd.dto.response.JdSampleResponse;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.enums.JdSourceType;
import com.screenly.jd.repository.JobDescriptionRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.util.List;

import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.when;
import com.screenly.jd.enums.JdStatus;
import com.screenly.jd.repository.JdSkillRepository;

@SpringBootTest
@ActiveProfiles("test")
@RecordApplicationEvents
public class JobDescriptionServiceTest {

    @Autowired
    private JobDescriptionService jdService;

    @Autowired
    private JobDescriptionRepository jdRepository;

    @Autowired
    private JdSkillRepository jdSkillRepository;

    @Autowired
    private UserRepository userRepository;

    @MockitoBean
    private LlmClient llmClient;

    @MockitoBean
    private VectorStoreService vectorStoreService;

    private User recruiter;

    @BeforeEach
    void setUp() {
        jdSkillRepository.deleteAll();
        jdRepository.deleteAll();
        userRepository.deleteAll();

        recruiter = userRepository.save(User.builder()
                .email("recruiter_test@example.com")
                .passwordHash("hashed")
                .fullName("Test Recruiter")
                .role(Role.RECRUITER)
                .build());

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(recruiter, null, recruiter.getAuthorities())
        );

        when(llmClient.extractJson(anyString(), anyString(), eq(JdStructuredData.class)))
                .thenReturn(new JdStructuredData(
                        "Senior Java Developer",
                        List.of("Java", "Spring Boot", "MySQL"),
                        List.of("Docker", "Kubernetes"),
                        3,
                        "BACHELOR",
                        List.of("Develop REST APIs"),
                        "Hanoi",
                        "HYBRID"
                ));
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
        jdSkillRepository.deleteAll();
        jdRepository.deleteAll();
        userRepository.deleteAll();
    }

    // ===== P1b (G07): không giữ transaction DB khi gọi LLM / embedding =====

    @Test
    void createJobDescription_AiCallsRunOutsideTransaction() {
        AtomicBoolean llmInTx = new AtomicBoolean(true);
        AtomicBoolean vectorInTx = new AtomicBoolean(true);
        when(llmClient.extractJson(anyString(), anyString(), eq(JdStructuredData.class))).thenAnswer(inv -> {
            llmInTx.set(TransactionSynchronizationManager.isActualTransactionActive());
            return new JdStructuredData("Backend Developer", List.of("Java"), List.of(), 2, "BACHELOR",
                    List.of(), "Hanoi", "REMOTE");
        });
        doAnswer(inv -> {
            vectorInTx.set(TransactionSynchronizationManager.isActualTransactionActive());
            return null;
        }).when(vectorStoreService).saveJobDescription(anyLong(), anyString(), anyMap());

        JdResponse response = jdService.createJobDescription(JdCreateRequest.builder().text("Backend role, Java").build());

        assertFalse(llmInTx.get(), "LLM extraction must not hold a DB transaction");
        assertFalse(vectorInTx.get(), "Embedding/indexing must not hold a DB transaction");
        // JD và skill vẫn được lưu (trong transaction ngắn riêng)
        assertTrue(jdRepository.findById(response.getId()).isPresent());
        assertFalse(jdSkillRepository.findAll().isEmpty());
    }

    @Test
    void createJobDescription_WithRawText_Success() {
        JdCreateRequest request = JdCreateRequest.builder()
                .text("Looking for Senior Java Developer with Spring Boot experience.")
                .build();

        JdResponse response = jdService.createJobDescription(request);

        assertNotNull(response);
        assertNotNull(response.getId());
        assertEquals("Senior Java Developer", response.getTitle());
        assertEquals(3, response.getMinYears());
        assertEquals(JdSourceType.TEXT, response.getSourceType());
        assertNotNull(response.getParsedData());
        assertEquals(3, response.getParsedData().requiredSkills().size());

        var skills = jdSkillRepository.findByJdId(response.getId());
        assertFalse(skills.isEmpty());
        assertEquals(5, skills.size());
    }

    @Test
    void getSampleJds_ReturnsAvailableSamples() {
        List<JdSampleResponse> samples = jdService.getSampleJds();

        assertNotNull(samples);
        assertFalse(samples.isEmpty());
        assertTrue(samples.stream().anyMatch(s -> s.getTitle().contains("Java")));
    }

    @Test
    void getJobDescription_ReturnsExistingJd() {
        JobDescription saved = jdRepository.save(JobDescription.builder()
                .ownerId(recruiter.getId())
                .title("DevOps Engineer")
                .rawText("DevOps Engineer needed")
                .sourceType(JdSourceType.TEXT)
                .minYears(2)
                .educationLevel("BACHELOR")
                .build());

        JdResponse response = jdService.getJobDescription(saved.getId());

        assertNotNull(response);
        assertEquals(saved.getId(), response.getId());
        assertEquals("DevOps Engineer", response.getTitle());
    }

    // ===== F15: quyền xem JD =====

    private User saveUserAndLogin(String email, Role role) {
        User user = userRepository.save(User.builder()
                .email(email)
                .passwordHash("hashed")
                .fullName("User " + role.name())
                .role(role)
                .build());
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities())
        );
        return user;
    }

    private JobDescription saveJd(Long ownerId, String title, JdStatus status) {
        return jdRepository.save(JobDescription.builder()
                .ownerId(ownerId)
                .title(title)
                .rawText(title + " needed")
                .sourceType(JdSourceType.TEXT)
                .status(status)
                .build());
    }

    @Test
    void getJobDescription_OpenRecruiterJob_VisibleToCandidate() {
        JobDescription posted = saveJd(recruiter.getId(), "Posted Job", JdStatus.OPEN);
        saveUserAndLogin("candidate_viewer@example.com", Role.CANDIDATE);

        assertEquals(posted.getId(), jdService.getJobDescription(posted.getId()).getId());
    }

    @Test
    void getJobDescription_ClosedRecruiterJob_HiddenFromOthers() {
        JobDescription closed = saveJd(recruiter.getId(), "Closed Job", JdStatus.CLOSED);
        saveUserAndLogin("candidate_closed@example.com", Role.CANDIDATE);

        AppException ex = assertThrows(AppException.class, () -> jdService.getJobDescription(closed.getId()));
        assertEquals(ErrorCode.UNAUTHORIZED, ex.getErrorCode());
    }

    @Test
    void getJobDescription_CandidatePrivateJd_HiddenFromOtherUsers_AndFromExplore() {
        User owner = saveUserAndLogin("candidate_owner_jd@example.com", Role.CANDIDATE);
        JobDescription privateJd = saveJd(owner.getId(), "My Pasted JD", JdStatus.OPEN);

        // Chủ JD vẫn xem được
        assertEquals(privateJd.getId(), jdService.getJobDescription(privateJd.getId()).getId());

        // Recruiter khác thì không, và JD này không xuất hiện trong Explore Jobs
        saveUserAndLogin("recruiter_other_jd@example.com", Role.RECRUITER);
        AppException ex = assertThrows(AppException.class, () -> jdService.getJobDescription(privateJd.getId()));
        assertEquals(ErrorCode.UNAUTHORIZED, ex.getErrorCode());
        assertTrue(jdService.getExploreJobs(null).stream().noneMatch(j -> j.getId().equals(privateJd.getId())));
    }

    // ===== N8 (G22): nộp hồ sơ phát event để module matching tạo Fit Report =====

    @Autowired
    private ApplicationEvents applicationEvents;

    @Autowired
    private ResumeRepository resumeRepository;

    @Autowired
    private JobApplicationRepository jobApplicationRepository;

    @Test
    void applyToJob_PublishesSubmittedEvent_ForFitReport() {
        JobDescription posted = saveJd(recruiter.getId(), "Fit Job", JdStatus.OPEN);
        User candidate = saveUserAndLogin("fit_candidate@example.com", Role.CANDIDATE);
        Resume resume = resumeRepository.save(Resume.builder()
                .ownerId(candidate.getId()).originalFilename("cv.pdf").storageKey("fit-cv")
                .contentType("application/pdf").sizeBytes(1L).status(ResumeStatus.READY).build());

        JdApplyRequest request = new JdApplyRequest();
        request.setResumeId(resume.getId());
        JobApplicationResponse application = jdService.applyToJob(posted.getId(), request);

        assertEquals(1, applicationEvents.stream(JobApplicationSubmittedEvent.class)
                .filter(e -> e.applicationId().equals(application.getId())
                        && e.resumeId().equals(resume.getId())
                        && e.jdId().equals(posted.getId()))
                .count());
        jobApplicationRepository.deleteAll();
        resumeRepository.deleteAll();
    }
}
