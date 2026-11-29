package com.screenly.matching.service;

import com.screenly.ai.client.LlmClient;
import com.screenly.ai.dto.CvRewriteDto;
import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.repository.UserRepository;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.jd.entity.JdSkill;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.enums.SkillRequirementType;
import com.screenly.jd.repository.JdSkillRepository;
import com.screenly.jd.repository.JobDescriptionRepository;
import com.screenly.matching.dto.response.CvRewriteResponse;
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
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * N2 (G76): gợi ý viết lại CV. CV có Java, Spring Boot; JD bắt buộc thêm Docker (ứng viên thiếu).
 * Guardrail phải loại bản viết lại nhắc skill thiếu, skill lạ, con số bịa, câu y hệt gốc; giữ bản viết lại trung thực.
 */
@SpringBootTest
@ActiveProfiles("test")
class CvRewriteServiceTest {

    @Autowired private CvRewriteService rewriteService;
    @Autowired private MatchResultRepository matchResultRepository;
    @Autowired private ResumeRepository resumeRepository;
    @Autowired private ResumeSkillRepository resumeSkillRepository;
    @Autowired private JobDescriptionRepository jdRepository;
    @Autowired private JdSkillRepository jdSkillRepository;
    @Autowired private SkillRepository skillRepository;
    @Autowired private SkillAliasRepository skillAliasCleanupRepository;
    @Autowired private SkillRelationRepository skillRelationCleanupRepository;
    @Autowired private UserRepository userRepository;

    @MockitoBean private LlmClient llmClient;

    private User candidate;
    private User recruiter;
    private MatchResult match;

    @BeforeEach
    void setUp() {
        cleanDatabase();
        candidate = saveUser("rw_candidate@example.com", Role.CANDIDATE);
        recruiter = saveUser("rw_recruiter@example.com", Role.RECRUITER);

        Skill java = saveSkill("Java");
        Skill spring = saveSkill("Spring Boot");
        Skill docker = saveSkill("Docker");
        saveSkill("Kafka");

        Resume resume = resumeRepository.save(Resume.builder()
                .ownerId(candidate.getId()).originalFilename("cv.pdf").storageKey("cv.pdf")
                .contentType("application/pdf").sizeBytes(1024L).rawText("Java Spring Boot developer")
                .parsedJson("""
                        {"skills":{"languages":["Java"],"frameworks":["Spring Boot"]},"totalYearsExperience":2.0,
                         "experience":[{"company":"Acme","title":"Backend Intern",
                           "description":"- Wrote REST endpoints in Java for the order service\\n- Fixed bugs reported by the QA team\\n- Joined daily meetings"}],
                         "projects":[{"name":"Shop","description":"Built a shop backend with Spring Boot for 3 users"}]}
                        """)
                .status(ResumeStatus.READY).build());
        resumeSkillRepository.save(ResumeSkill.builder().resumeId(resume.getId()).skillId(java.getId()).build());
        resumeSkillRepository.save(ResumeSkill.builder().resumeId(resume.getId()).skillId(spring.getId()).build());

        JobDescription jd = jdRepository.save(JobDescription.builder()
                .ownerId(recruiter.getId()).title("Backend Engineer").rawText("Java, Spring Boot, Docker").minYears(1).build());
        for (Skill s : List.of(java, spring, docker)) {
            jdSkillRepository.save(JdSkill.builder().jdId(jd.getId()).skillId(s.getId()).type(SkillRequirementType.REQUIRED).build());
        }
        match = matchResultRepository.save(MatchResult.builder()
                .resumeId(resume.getId()).jdId(jd.getId()).score(60).breakdown("{}").explanation("{}").formulaVersion("v4").build());
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
        cleanDatabase();
    }

    @Test
    void keepsHonestRewrites_DropsInventedSkillsNumbersAndUnchangedLines() {
        // Dòng gốc: 1 REST endpoints in Java, 2 Fixed bugs, 3 Joined daily meetings, 4 Shop với Spring Boot cho 3 users
        when(llmClient.explainJson(anyString(), anyString(), eq(CvRewriteDto.class))).thenReturn(new CvRewriteDto(List.of(
                new CvRewriteDto.Item(1, "Developed Java REST endpoints for the order service"),          // giữ
                new CvRewriteDto.Item(2, "Fixed bugs and containerized services with Docker"),            // skill thiếu → bỏ
                new CvRewriteDto.Item(3, "Streamed events with Kafka in daily meetings"),                // skill lạ → bỏ
                new CvRewriteDto.Item(4, "Built a Spring Boot shop backend serving 3,000 users"),       // con số bịa → bỏ
                new CvRewriteDto.Item(4, "Built a Spring Boot shop backend used by 3 users"),           // trùng dòng → bỏ
                new CvRewriteDto.Item(2, "Fixed bugs reported by the QA team"),                          // trùng dòng 2 đã xét → bỏ
                new CvRewriteDto.Item(9, "Out of range line")                                            // sai số dòng → bỏ
        )));
        loginAs(candidate);

        CvRewriteResponse response = rewriteService.suggest(match.getId(), false);

        assertThat(response.suggestions()).singleElement().satisfies(s -> {
            assertThat(s.section()).isEqualTo("EXPERIENCE");
            assertThat(s.source()).isEqualTo("Backend Intern @ Acme");
            assertThat(s.original()).isEqualTo("Wrote REST endpoints in Java for the order service");
            assertThat(s.rewritten()).isEqualTo("Developed Java REST endpoints for the order service");
        });
        assertThat(response.missingSkills()).containsExactly("Docker");
    }

    @Test
    void llmFailure_ReturnsNoSuggestionsButStillMissingSkills() {
        when(llmClient.explainJson(anyString(), anyString(), eq(CvRewriteDto.class))).thenThrow(new RuntimeException("down"));
        loginAs(candidate);

        CvRewriteResponse response = rewriteService.suggest(match.getId(), false);

        assertThat(response.suggestions()).isEmpty();
        assertThat(response.missingSkills()).containsExactly("Docker");
    }

    @Test
    void recruiterCannotRewriteCandidateCv() {
        loginAs(recruiter);

        assertThatThrownBy(() -> rewriteService.suggest(match.getId(), false)).isInstanceOf(AppException.class);
        verify(llmClient, never()).explainJson(anyString(), anyString(), eq(CvRewriteDto.class));
    }

    /** N23: lần sau trả bản đã lưu (không gọi AI); "Thử lại" (refresh) mới gọi lại. N22: hết lượt thì báo đúng lỗi. */
    @Test
    void storedRewriteIsReused_RefreshCallsAiAgain_QuotaErrorIsReported() {
        when(llmClient.explainJson(anyString(), anyString(), eq(CvRewriteDto.class))).thenReturn(new CvRewriteDto(List.of(
                new CvRewriteDto.Item(1, "Developed Java REST endpoints for the order service"))));
        loginAs(candidate);

        assertThat(rewriteService.suggest(match.getId(), false).saved()).isFalse();
        CvRewriteResponse again = rewriteService.suggest(match.getId(), false);
        assertThat(again.saved()).isTrue();
        assertThat(again.suggestions()).hasSize(1);
        verify(llmClient, times(1)).explainJson(anyString(), anyString(), eq(CvRewriteDto.class));

        when(llmClient.explainJson(anyString(), anyString(), eq(CvRewriteDto.class)))
                .thenThrow(new AppException(ErrorCode.AI_QUOTA_EXHAUSTED));
        assertThatThrownBy(() -> rewriteService.suggest(match.getId(), true))
                .isInstanceOf(AppException.class).extracting("errorCode").isEqualTo(ErrorCode.AI_QUOTA_EXHAUSTED);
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

    private void cleanDatabase() {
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
