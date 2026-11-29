package com.screenly.matching.service;

import com.screenly.ai.dto.MatchExplanationDto;
import com.screenly.ai.service.VectorStoreService;
import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.repository.UserRepository;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.jd.entity.JdSkill;
import com.screenly.jd.entity.JobApplication;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.enums.SkillRequirementType;
import com.screenly.jd.repository.JdSkillRepository;
import com.screenly.jd.repository.JobApplicationRepository;
import com.screenly.jd.repository.JobDescriptionRepository;
import com.screenly.matching.dto.request.MatchRequest;
import com.screenly.matching.dto.response.MatchResponse;
import com.screenly.matching.dto.response.SimulationResponse;
import com.screenly.matching.dto.response.SkillImpact;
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

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * What-If Simulator + claim skill (N1, G15/G16).
 * CV có Java, Spring Boot. JD bắt buộc Java, Spring Boot, Docker, Kubernetes; ưu tiên Redis.
 */
@SpringBootTest
@ActiveProfiles("test")
class MatchSimulationServiceTest {

    @Autowired private MatchSimulationService simulationService;
    @Autowired private MatchingService matchingService;
    @Autowired private MatchResultRepository matchResultRepository;
    @Autowired private ResumeRepository resumeRepository;
    @Autowired private ResumeSkillRepository resumeSkillRepository;
    @Autowired private JobDescriptionRepository jdRepository;
    @Autowired private JdSkillRepository jdSkillRepository;
    @Autowired private JobApplicationRepository jobApplicationRepository;
    @Autowired private SkillRepository skillRepository;
    @Autowired private SkillAliasRepository skillAliasCleanupRepository;
    @Autowired private SkillRelationRepository skillRelationCleanupRepository;
    @Autowired private UserRepository userRepository;

    @MockitoBean private VectorStoreService vectorStoreService;
    @MockitoBean private MatchExplanationService matchExplanationService;

    private User candidate;
    private User recruiter;
    private JobDescription jd;
    private MatchResponse match;

    @BeforeEach
    void setUp() {
        cleanDatabase();

        candidate = saveUser("sim_candidate@example.com", Role.CANDIDATE);
        recruiter = saveUser("sim_recruiter@example.com", Role.RECRUITER);

        Skill java = saveSkill("Java");
        Skill spring = saveSkill("Spring Boot");
        Skill docker = saveSkill("Docker");
        Skill k8s = saveSkill("Kubernetes");
        Skill redis = saveSkill("Redis");

        Resume resume = resumeRepository.save(Resume.builder()
                .ownerId(candidate.getId())
                .originalFilename("cv.pdf")
                .storageKey("cv.pdf")
                .contentType("application/pdf")
                .sizeBytes(1024L)
                .rawText("Java Spring Boot developer")
                .parsedJson("""
                        {"skills":{"languages":["Java"],"frameworks":["Spring Boot"]},"totalYearsExperience":3.0}
                        """)
                .status(ResumeStatus.READY)
                .build());
        resumeSkillRepository.save(ResumeSkill.builder().resumeId(resume.getId()).skillId(java.getId()).build());
        resumeSkillRepository.save(ResumeSkill.builder().resumeId(resume.getId()).skillId(spring.getId()).build());

        jd = jdRepository.save(JobDescription.builder()
                .ownerId(recruiter.getId())
                .title("Backend Engineer")
                .rawText("Java, Spring Boot, Docker, Kubernetes. Nice to have Redis.")
                .minYears(2)
                .build());
        saveJdSkill(java, SkillRequirementType.REQUIRED);
        saveJdSkill(spring, SkillRequirementType.REQUIRED);
        saveJdSkill(docker, SkillRequirementType.REQUIRED);
        saveJdSkill(k8s, SkillRequirementType.REQUIRED);
        saveJdSkill(redis, SkillRequirementType.PREFERRED);

        when(vectorStoreService.calculateSimilarity(anyLong(), anyString(), anyInt())).thenReturn(0.80);
        when(matchExplanationService.generateExplanation(anyString(), any(), any()))
                .thenReturn(new MatchExplanationDto("Summary", List.of("Suggestion")));

        loginAs(candidate);
        match = matchingService.matchResumeWithJd(MatchRequest.builder()
                .resumeId(resume.getId())
                .jdId(jd.getId())
                .build());
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
        cleanDatabase();
    }

    @Test
    void simulate_NoSkills_ReproducesOfficialScore_AndRanksMissingSkills() {
        SimulationResponse r = simulationService.simulate(match.getId(), List.of());

        assertThat(r.getCurrentScore()).isEqualTo(match.getScore());
        assertThat(r.getOfficialScore()).isEqualTo(match.getScore());
        assertThat(r.getDelta()).isZero();
        assertThat(r.getSkillImpacts()).extracting(SkillImpact::getSkill)
                .containsExactlyInAnyOrder("Docker", "Kubernetes", "Redis");
        // Sắp theo mức tăng điểm giảm dần
        List<Integer> gains = r.getSkillImpacts().stream().map(SkillImpact::getGain).toList();
        assertThat(gains).isSortedAccordingTo((a, b) -> Integer.compare(b, a));
        SkillImpact docker = impact(r, "Docker");
        SkillImpact redis = impact(r, "Redis");
        assertThat(docker.getRequirement()).isEqualTo("REQUIRED");
        assertThat(docker.getCurrentStatus()).isEqualTo("MISSING");
        assertThat(redis.getRequirement()).isEqualTo("PREFERRED");
        assertThat(redis.getGain()).isPositive();
        // F17 (công thức v2): một skill bắt buộc luôn đáng giá hơn một skill ưu tiên,
        // kể cả khi JD chỉ có 1 skill ưu tiên (ở v1 Redis +15 > Docker +12)
        assertThat(docker.getGain()).isGreaterThan(redis.getGain());
        assertThat(impact(r, "Kubernetes").getGain()).isEqualTo(docker.getGain());
        assertThat(r.getSkillImpacts().get(r.getSkillImpacts().size() - 1).getSkill()).isEqualTo("Redis");
    }

    @Test
    void simulate_WithSkills_RaisesScore_WithoutCallingEmbeddingOrLlm() {
        clearInvocations(vectorStoreService, matchExplanationService);

        SimulationResponse one = simulationService.simulate(match.getId(), List.of("docker"));
        SimulationResponse two = simulationService.simulate(match.getId(), List.of("Docker", "Kubernetes"));

        assertThat(one.getSelectedSkills()).containsExactly("Docker");
        assertThat(one.getDelta()).isEqualTo(impact(one, "Docker").getGain());
        assertThat(two.getSimulatedScore()).isGreaterThan(one.getSimulatedScore());
        assertThat(two.getSimulatedBreakdown().getSkill()).isGreaterThan(one.getSimulatedBreakdown().getSkill());
        verify(vectorStoreService, never()).calculateSimilarity(anyLong(), anyString(), anyInt());
        verify(matchExplanationService, never()).generateExplanation(anyString(), any(), any());
    }

    @Test
    void simulate_SkillNotMissingFromJd_IsRejected() {
        assertThatThrownBy(() -> simulationService.simulate(match.getId(), List.of("Python")))
                .isInstanceOf(AppException.class)
                .extracting(e -> ((AppException) e).getErrorCode()).isEqualTo(ErrorCode.INVALID_INPUT);
        // Java đã khớp rồi, không mô phỏng được
        assertThatThrownBy(() -> simulationService.simulate(match.getId(), List.of("Java")))
                .isInstanceOf(AppException.class);
    }

    @Test
    void claim_StoresScoreWithClaims_ButOfficialScoreIsUnchanged() {
        SimulationResponse r = simulationService.updateClaimedSkills(match.getId(), List.of("Docker"));

        assertThat(r.getClaimedSkills()).containsExactly("Docker");
        assertThat(impact(r, "Docker").isClaimed()).isTrue();

        MatchResult stored = matchResultRepository.findById(match.getId()).orElseThrow();
        assertThat(stored.getScore()).isEqualTo(match.getScore());
        assertThat(stored.getClaimedScore()).isEqualTo(r.getSimulatedScore()).isGreaterThan(match.getScore());

        MatchResponse fetched = matchingService.getMatchById(match.getId());
        assertThat(fetched.getScore()).isEqualTo(match.getScore());
        assertThat(fetched.getClaimedSkills()).containsExactly("Docker");
        assertThat(fetched.getScoreWithClaims()).isEqualTo(stored.getClaimedScore());

        // Gửi danh sách rỗng = bỏ hết claim
        simulationService.updateClaimedSkills(match.getId(), List.of());
        MatchResult cleared = matchResultRepository.findById(match.getId()).orElseThrow();
        assertThat(cleared.getClaimedSkills()).isNull();
        assertThat(cleared.getClaimedScore()).isNull();
    }

    @Test
    void otherCandidate_CannotSimulateOrClaim() {
        loginAs(saveUser("sim_other@example.com", Role.CANDIDATE));

        assertThatThrownBy(() -> simulationService.simulate(match.getId(), List.of()))
                .isInstanceOf(AppException.class)
                .extracting(e -> ((AppException) e).getErrorCode()).isEqualTo(ErrorCode.UNAUTHORIZED);
        assertThatThrownBy(() -> simulationService.updateClaimedSkills(match.getId(), List.of("Docker")))
                .isInstanceOf(AppException.class);
    }

    @Test
    void recruiterOfAppliedJd_CanSimulate_ButCannotClaimForCandidate() {
        jobApplicationRepository.save(JobApplication.builder()
                .jdId(jd.getId())
                .candidateId(candidate.getId())
                .resumeId(match.getResumeId())
                .build());
        loginAs(recruiter);

        assertThat(simulationService.simulate(match.getId(), List.of("Docker")).getDelta()).isPositive();
        assertThatThrownBy(() -> simulationService.updateClaimedSkills(match.getId(), List.of("Docker")))
                .isInstanceOf(AppException.class)
                .extracting(e -> ((AppException) e).getErrorCode()).isEqualTo(ErrorCode.UNAUTHORIZED);
    }

    // ===== helpers =====

    private static SkillImpact impact(SimulationResponse r, String skill) {
        return r.getSkillImpacts().stream().filter(i -> i.getSkill().equals(skill)).findFirst().orElseThrow();
    }

    private void loginAs(User user) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities()));
    }

    private User saveUser(String email, Role role) {
        return userRepository.save(User.builder()
                .email(email).passwordHash("hashed").fullName(email).role(role).build());
    }

    private Skill saveSkill(String name) {
        return skillRepository.save(Skill.builder().canonicalName(name).category("Test").build());
    }

    private void saveJdSkill(Skill skill, SkillRequirementType type) {
        jdSkillRepository.save(JdSkill.builder().jdId(jd.getId()).skillId(skill.getId()).type(type).build());
    }

    private void cleanDatabase() {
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
}
