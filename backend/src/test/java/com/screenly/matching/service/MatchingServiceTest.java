package com.screenly.matching.service;

import com.screenly.ai.dto.MatchExplanationDto;
import com.screenly.ai.service.VectorStoreService;
import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.repository.UserRepository;
import com.screenly.common.dto.PageResponse;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.jd.entity.JdSkill;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.enums.SkillRequirementType;
import com.screenly.jd.repository.JdSkillRepository;
import com.screenly.jd.repository.JobDescriptionRepository;
import com.screenly.jd.entity.JobApplication;
import com.screenly.jd.repository.JobApplicationRepository;
import com.screenly.matching.dto.request.MatchRequest;
import com.screenly.matching.dto.response.MatchResponse;
import com.screenly.matching.dto.response.SkillEvidenceView;
import com.screenly.matching.entity.MatchResult;
import com.screenly.matching.repository.MatchResultRepository;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.entity.ResumeSkill;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.resume.repository.ResumeRepository;
import com.screenly.resume.repository.ResumeSkillRepository;
import com.screenly.skill.entity.Skill;
import com.screenly.skill.repository.SkillAliasRepository;
import com.screenly.skill.repository.SkillRelationRepository;
import com.screenly.skill.repository.SkillRepository;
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
import java.util.concurrent.atomic.AtomicBoolean;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import java.util.stream.Stream;

@SpringBootTest
@ActiveProfiles("test")
public class MatchingServiceTest {

    @Autowired
    private MatchingService matchingService;

    @Autowired
    private MatchResultRepository matchResultRepository;

    @Autowired
    private ResumeRepository resumeRepository;

    @Autowired
    private JobDescriptionRepository jdRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private SkillRepository skillRepository;
    @Autowired private SkillAliasRepository skillAliasCleanupRepository;
    @Autowired private SkillRelationRepository skillRelationCleanupRepository;

    @Autowired
    private ResumeSkillRepository resumeSkillRepository;

    @Autowired
    private JdSkillRepository jdSkillRepository;

    @MockitoBean
    private VectorStoreService vectorStoreService;

    @MockitoBean
    private MatchExplanationService matchExplanationService;

    private User candidate;
    private User otherCandidate;
    private Resume readyResume;
    private JobDescription testJd;
    private Skill javaSkill;
    private Skill springBootSkill;

    @BeforeEach
    void setUp() {
        jobApplicationRepository.deleteAll();
        matchResultRepository.deleteAll();
        resumeSkillRepository.deleteAll();
        jdSkillRepository.deleteAll();
        jdRepository.deleteAll();
        resumeRepository.deleteAll();
        skillRelationCleanupRepository.deleteAll();
        skillAliasCleanupRepository.deleteAll();
        skillRepository.deleteAll();
        userRepository.deleteAll();

        candidate = userRepository.save(User.builder()
                .email("candidate_matching@example.com")
                .passwordHash("hashed")
                .fullName("Candidate Matching")
                .role(Role.CANDIDATE)
                .build());

        otherCandidate = userRepository.save(User.builder()
                .email("other_candidate_matching@example.com")
                .passwordHash("hashed")
                .fullName("Other Candidate")
                .role(Role.CANDIDATE)
                .build());

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(candidate, null, candidate.getAuthorities())
        );

        javaSkill = skillRepository.save(Skill.builder().canonicalName("Java").category("Languages").build());
        springBootSkill = skillRepository.save(Skill.builder().canonicalName("Spring Boot").category("Frameworks").build());

        String parsedJson = """
                {
                  "fullName": "Candidate Matching",
                  "email": "candidate_matching@example.com",
                  "education": [],
                  "experience": [],
                  "projects": [
                    {
                      "name": "E-Commerce",
                      "description": "Backend API",
                      "technologies": ["Java", "Spring Boot"]
                    }
                  ],
                  "skills": {
                    "languages": ["Java"],
                    "frameworks": ["Spring Boot"],
                    "databases": [],
                    "cloud": [],
                    "tools": [],
                    "other": []
                  },
                  "certifications": [],
                  "totalYearsExperience": 3.0,
                  "highestEducationLevel": "BACHELOR"
                }
                """;

        readyResume = resumeRepository.save(Resume.builder()
                .ownerId(candidate.getId())
                .originalFilename("resume_candidate.pdf")
                .storageKey("key-candidate.pdf")
                .contentType("application/pdf")
                .sizeBytes(2048L)
                .rawText("Java Spring Boot Developer with 3 years experience")
                .parsedJson(parsedJson)
                .status(ResumeStatus.READY)
                .build());

        resumeSkillRepository.save(ResumeSkill.builder().resumeId(readyResume.getId()).skillId(javaSkill.getId()).build());
        resumeSkillRepository.save(ResumeSkill.builder().resumeId(readyResume.getId()).skillId(springBootSkill.getId()).build());

        testJd = jdRepository.save(JobDescription.builder()
                .ownerId(candidate.getId())
                .title("Java Software Engineer")
                .rawText("Require Java and Spring Boot. Minimum 2 years experience. Bachelor degree.")
                .minYears(2)
                .educationLevel("BACHELOR")
                .build());

        jdSkillRepository.save(JdSkill.builder().jdId(testJd.getId()).skillId(javaSkill.getId()).type(SkillRequirementType.REQUIRED).build());
        jdSkillRepository.save(JdSkill.builder().jdId(testJd.getId()).skillId(springBootSkill.getId()).type(SkillRequirementType.REQUIRED).build());

        when(vectorStoreService.calculateSimilarity(anyLong(), anyString(), anyInt())).thenReturn(0.85);
        when(matchExplanationService.generateExplanation(anyString(), any(), any())).thenReturn(
                new MatchExplanationDto(
                        "Candidate matches 100% of required technical skills.",
                        List.of("Strong fit for the backend team", "Prepare for system design questions")
                )
        );
    }

    // ===== N9 (G20): bằng chứng skill được lưu cùng match =====

    @Test
    void matchResumeWithJd_StoresSkillEvidence_AndReturnsItOnReload() {
        MatchResponse created = matchingService.matchResumeWithJd(MatchRequest.builder()
                .resumeId(readyResume.getId())
                .jdId(testJd.getId())
                .build());

        // CV mẫu có Java, Spring Boot trong technologies của dự án -> độ mạnh PROJECT
        assertEquals(SkillEvidenceView.Strength.PROJECT, created.getSkillEvidence().get("Java").getStrength());
        assertEquals(SkillEvidenceView.Strength.PROJECT, created.getSkillEvidence().get("Spring Boot").getStrength());

        MatchResponse reloaded = matchingService.getMatchById(created.getId());
        assertEquals(SkillEvidenceView.Strength.PROJECT, reloaded.getSkillEvidence().get("Java").getStrength());
    }

    // ===== P1a: không giữ transaction DB khi gọi embedding / LLM =====

    @Test
    void matchResumeWithJd_AiCallsRunOutsideTransaction() {
        AtomicBoolean similarityInTx = new AtomicBoolean(true);
        AtomicBoolean explanationInTx = new AtomicBoolean(true);
        when(vectorStoreService.calculateSimilarity(anyLong(), anyString(), anyInt())).thenAnswer(inv -> {
            similarityInTx.set(TransactionSynchronizationManager.isActualTransactionActive());
            return 0.85;
        });
        when(matchExplanationService.generateExplanation(anyString(), any(), any())).thenAnswer(inv -> {
            explanationInTx.set(TransactionSynchronizationManager.isActualTransactionActive());
            return new MatchExplanationDto("Summary", List.of("Suggestion"));
        });

        matchingService.matchResumeWithJd(MatchRequest.builder()
                .resumeId(readyResume.getId())
                .jdId(testJd.getId())
                .build());

        assertFalse(similarityInTx.get(), "Embedding/similarity call must not hold a DB transaction");
        assertFalse(explanationInTx.get(), "LLM explanation call must not hold a DB transaction");
    }

    // ===== Phân quyền theo cặp (CV, JD): F4 + F13 =====

    @Autowired
    private JobApplicationRepository jobApplicationRepository;

    private void loginAs(User user) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities())
        );
    }

    private User saveRecruiter(String email) {
        return userRepository.save(User.builder()
                .email(email)
                .passwordHash("hashed")
                .fullName("Recruiter")
                .role(Role.RECRUITER)
                .build());
    }

    /** Recruiter đăng JD, candidate dùng readyResume apply vào JD đó, rồi candidate tự match. */
    private MatchResponse createApplicantMatch(User recruiter) {
        JobDescription recruiterJd = jdRepository.save(JobDescription.builder()
                .ownerId(recruiter.getId())
                .title("Recruiter Java Role")
                .rawText("Require Java and Spring Boot.")
                .build());
        jobApplicationRepository.save(JobApplication.builder()
                .jdId(recruiterJd.getId())
                .candidateId(candidate.getId())
                .resumeId(readyResume.getId())
                .build());
        return matchingService.matchResumeWithJd(MatchRequest.builder()
                .resumeId(readyResume.getId())
                .jdId(recruiterJd.getId())
                .build());
    }

    @Test
    void getMatchById_RecruiterOwningJdWithApplication_CanView() {
        User recruiter = saveRecruiter("recruiter_owner@example.com");
        MatchResponse created = createApplicantMatch(recruiter);

        loginAs(recruiter);
        MatchResponse fetched = matchingService.getMatchById(created.getId());

        assertEquals(created.getId(), fetched.getId());
    }

    @Test
    void getMatchById_UnrelatedRecruiter_ThrowsUnauthorized() {
        MatchResponse created = matchingService.matchResumeWithJd(MatchRequest.builder()
                .resumeId(readyResume.getId())
                .jdId(testJd.getId())
                .build());

        loginAs(saveRecruiter("recruiter_unrelated@example.com"));

        AppException ex = assertThrows(AppException.class, () -> matchingService.getMatchById(created.getId()));
        assertEquals(ErrorCode.UNAUTHORIZED, ex.getErrorCode());
    }

    @Test
    void deleteMatch_RecruiterOwningJd_CannotDeleteCandidateMatch() {
        User recruiter = saveRecruiter("recruiter_delete@example.com");
        MatchResponse created = createApplicantMatch(recruiter);

        loginAs(recruiter);

        AppException ex = assertThrows(AppException.class, () -> matchingService.deleteMatch(created.getId()));
        assertEquals(ErrorCode.UNAUTHORIZED, ex.getErrorCode());
        assertTrue(matchResultRepository.findById(created.getId()).isPresent());
    }

    @Test
    void matchResumeWithJd_UnrelatedRecruiter_ThrowsUnauthorized() {
        loginAs(saveRecruiter("recruiter_match_other@example.com"));
        MatchRequest request = MatchRequest.builder()
                .resumeId(readyResume.getId())
                .jdId(testJd.getId())
                .build();

        AppException ex = assertThrows(AppException.class, () -> matchingService.matchResumeWithJd(request));
        assertEquals(ErrorCode.UNAUTHORIZED, ex.getErrorCode());
    }

    @Test
    void getSemanticSimilarity_Owner_ReturnsScore() {
        var response = matchingService.getSemanticSimilarity(readyResume.getId(), testJd.getId());

        assertEquals(0.85, response.getRawSimilarityScore());
        assertEquals(85, response.getCalibratedScore());
        assertEquals("resume_candidate.pdf", response.getResumeFilename());
    }

    @Test
    void getSemanticSimilarity_OtherCandidate_ThrowsUnauthorized() {
        loginAs(otherCandidate);

        AppException ex = assertThrows(AppException.class,
                () -> matchingService.getSemanticSimilarity(readyResume.getId(), testJd.getId()));
        assertEquals(ErrorCode.UNAUTHORIZED, ex.getErrorCode());
    }

    @Test
    void getSemanticSimilarity_UnrelatedRecruiter_ThrowsUnauthorized() {
        loginAs(saveRecruiter("recruiter_similarity@example.com"));

        AppException ex = assertThrows(AppException.class,
                () -> matchingService.getSemanticSimilarity(readyResume.getId(), testJd.getId()));
        assertEquals(ErrorCode.UNAUTHORIZED, ex.getErrorCode());
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
        jobApplicationRepository.deleteAll();
        matchResultRepository.deleteAll();
        resumeSkillRepository.deleteAll();
        jdSkillRepository.deleteAll();
        jdRepository.deleteAll();
        resumeRepository.deleteAll();
        skillRelationCleanupRepository.deleteAll();
        skillAliasCleanupRepository.deleteAll();
        skillRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void matchResumeWithJd_Success() {
        MatchRequest request = MatchRequest.builder()
                .resumeId(readyResume.getId())
                .jdId(testJd.getId())
                .build();

        MatchResponse response = matchingService.matchResumeWithJd(request);

        assertNotNull(response);
        assertNotNull(response.getId());
        assertEquals(readyResume.getId(), response.getResumeId());
        assertEquals(testJd.getId(), response.getJdId());
        assertEquals("resume_candidate.pdf", response.getResumeFilename());
        assertEquals("Java Software Engineer", response.getJdTitle());
        assertTrue(response.getScore() >= 80);
        assertNotNull(response.getBreakdown());
        assertNotNull(response.getExplanation());
        assertEquals("Candidate matches 100% of required technical skills.", response.getExplanation().summary());
        assertEquals(2, response.getMatchedSkills().size());
        assertTrue(response.getMatchedSkills().contains("Java"));

        // Verify entity persisted in DB
        assertTrue(matchResultRepository.existsByResumeIdAndJdIdAndFormulaVersion(readyResume.getId(), testJd.getId(), "v4"));
    }

    @Test
    void matchResumeWithJd_ExistingMatch_ReturnsCached() {
        MatchRequest request = MatchRequest.builder()
                .resumeId(readyResume.getId())
                .jdId(testJd.getId())
                .build();

        MatchResponse first = matchingService.matchResumeWithJd(request);
        MatchResponse second = matchingService.matchResumeWithJd(request);

        assertEquals(first.getId(), second.getId());
        assertEquals(first.getScore(), second.getScore());
        assertEquals(1, matchResultRepository.findAll().size());
    }

    @Test
    void matchResumeWithJd_ResumeNotFound_ThrowsException() {
        MatchRequest request = MatchRequest.builder()
                .resumeId(999999L)
                .jdId(testJd.getId())
                .build();

        AppException ex = assertThrows(AppException.class, () -> matchingService.matchResumeWithJd(request));
        assertEquals(ErrorCode.RESUME_NOT_FOUND, ex.getErrorCode());
    }

    @Test
    void matchResumeWithJd_ResumeNotReady_ThrowsException() {
        readyResume.setStatus(ResumeStatus.PROCESSING);
        resumeRepository.save(readyResume);

        MatchRequest request = MatchRequest.builder()
                .resumeId(readyResume.getId())
                .jdId(testJd.getId())
                .build();

        AppException ex = assertThrows(AppException.class, () -> matchingService.matchResumeWithJd(request));
        assertEquals(ErrorCode.INVALID_INPUT, ex.getErrorCode());
    }

    @Test
    void matchResumeWithJd_UnauthorizedCandidate_ThrowsException() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(otherCandidate, null, otherCandidate.getAuthorities())
        );

        MatchRequest request = MatchRequest.builder()
                .resumeId(readyResume.getId())
                .jdId(testJd.getId())
                .build();

        AppException ex = assertThrows(AppException.class, () -> matchingService.matchResumeWithJd(request));
        assertEquals(ErrorCode.UNAUTHORIZED, ex.getErrorCode());
    }

    @Test
    void matchResumeWithJd_JdNotFound_ThrowsException() {
        MatchRequest request = MatchRequest.builder()
                .resumeId(readyResume.getId())
                .jdId(999999L)
                .build();

        AppException ex = assertThrows(AppException.class, () -> matchingService.matchResumeWithJd(request));
        assertEquals(ErrorCode.JD_NOT_FOUND, ex.getErrorCode());
    }

    @Test
    void getMatchById_Success() {
        MatchRequest request = MatchRequest.builder()
                .resumeId(readyResume.getId())
                .jdId(testJd.getId())
                .build();

        MatchResponse created = matchingService.matchResumeWithJd(request);

        MatchResponse fetched = matchingService.getMatchById(created.getId());
        assertNotNull(fetched);
        assertEquals(created.getId(), fetched.getId());
        assertEquals(created.getScore(), fetched.getScore());
    }

    @Test
    void getMatchById_NotFound_ThrowsException() {
        AppException ex = assertThrows(AppException.class, () -> matchingService.getMatchById(999999L));
        assertEquals(ErrorCode.MATCH_NOT_FOUND, ex.getErrorCode());
    }

    @Test
    void getMatchById_UnauthorizedCandidate_ThrowsException() {
        MatchRequest request = MatchRequest.builder()
                .resumeId(readyResume.getId())
                .jdId(testJd.getId())
                .build();

        MatchResponse created = matchingService.matchResumeWithJd(request);

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(otherCandidate, null, otherCandidate.getAuthorities())
        );

        AppException ex = assertThrows(AppException.class, () -> matchingService.getMatchById(created.getId()));
        assertEquals(ErrorCode.UNAUTHORIZED, ex.getErrorCode());
    }

    @Test
    void getMyMatches_ReturnsUserMatchesOnly() {
        MatchRequest request = MatchRequest.builder()
                .resumeId(readyResume.getId())
                .jdId(testJd.getId())
                .build();

        matchingService.matchResumeWithJd(request);

        // Resume for other candidate
        Resume otherResume = resumeRepository.save(Resume.builder()
                .ownerId(otherCandidate.getId())
                .originalFilename("other.pdf")
                .storageKey("key-other.pdf")
                .contentType("application/pdf")
                .sizeBytes(1024L)
                .rawText("Python dev")
                .parsedJson("{\"fullName\":\"Other\"}")
                .status(ResumeStatus.READY)
                .build());

        MatchResult otherMatch = matchResultRepository.save(MatchResult.builder()
                .resumeId(otherResume.getId())
                .jdId(testJd.getId())
                .score(60)
                .breakdown("{}")
                .explanation("{}")
                .formulaVersion("v1")
                .build());

        // Authenticated as candidate, should only see candidate's match
        List<MatchResponse> myMatches = matchingService.getMyMatches(1, 20).getItems();
        assertEquals(1, myMatches.size());
        assertEquals(readyResume.getId(), myMatches.get(0).getResumeId());
    }

    @Test
    void getMyMatches_PagesInDb_AndKeepsOnlyNewestResultPerPair() {
        // Kết quả cũ (công thức cũ) được lưu trước, nên có id nhỏ hơn: không được hiện thành dòng thứ hai
        matchResultRepository.save(MatchResult.builder()
                .resumeId(readyResume.getId()).jdId(testJd.getId())
                .score(10).breakdown("{}").explanation("{}").formulaVersion("v0").build());
        MatchResponse current = matchingService.matchResumeWithJd(MatchRequest.builder()
                .resumeId(readyResume.getId()).jdId(testJd.getId()).build());
        // Thêm 2 JD khác để có tổng cộng 3 cặp
        for (int i = 0; i < 2; i++) {
            JobDescription jd = jdRepository.save(JobDescription.builder()
                    .ownerId(candidate.getId()).title("JD " + i).rawText("Java").build());
            matchResultRepository.save(MatchResult.builder()
                    .resumeId(readyResume.getId()).jdId(jd.getId())
                    .score(40 + i).breakdown("{}").explanation("{}").formulaVersion("v2").build());
        }

        PageResponse<MatchResponse> firstPage = matchingService.getMyMatches(1, 2);
        PageResponse<MatchResponse> secondPage = matchingService.getMyMatches(2, 2);

        assertEquals(3, firstPage.getTotalElements());
        assertEquals(2, firstPage.getTotalPages());
        assertEquals(2, firstPage.getItems().size());
        assertEquals(1, secondPage.getItems().size());
        long rowsForPair = Stream.concat(firstPage.getItems().stream(), secondPage.getItems().stream())
                .filter(m -> m.getJdId().equals(testJd.getId()))
                .count();
        assertEquals(1, rowsForPair);
        assertTrue(Stream.concat(firstPage.getItems().stream(), secondPage.getItems().stream())
                .noneMatch(m -> m.getScore() == 10));
        assertNotNull(current.getId());
    }

    @Test
    void deleteMatch_Success() {
        MatchRequest request = MatchRequest.builder()
                .resumeId(readyResume.getId())
                .jdId(testJd.getId())
                .build();

        MatchResponse created = matchingService.matchResumeWithJd(request);
        assertNotNull(created.getId());

        matchingService.deleteMatch(created.getId());

        assertFalse(matchResultRepository.existsById(created.getId()));
    }

    @Test
    void deleteMatch_UnauthorizedCandidate_ThrowsException() {
        MatchRequest request = MatchRequest.builder()
                .resumeId(readyResume.getId())
                .jdId(testJd.getId())
                .build();

        MatchResponse created = matchingService.matchResumeWithJd(request);

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(otherCandidate, null, otherCandidate.getAuthorities())
        );

        AppException ex = assertThrows(AppException.class, () -> matchingService.deleteMatch(created.getId()));
        assertEquals(ErrorCode.UNAUTHORIZED, ex.getErrorCode());
    }
}
