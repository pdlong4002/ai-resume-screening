package com.screenly.resume.service;

import com.screenly.ai.service.VectorStoreService;
import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.repository.UserRepository;
import com.screenly.common.dto.PageResponse;
import com.screenly.jd.entity.JobApplication;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.repository.JobApplicationRepository;
import com.screenly.jd.repository.JobDescriptionRepository;
import com.screenly.matching.dto.response.SemanticSearchResultDto;
import com.screenly.resume.dto.response.ResumeResponse;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.entity.ResumeSkill;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.resume.listener.ResumeAsyncListener;
import com.screenly.resume.repository.ResumeRepository;
import com.screenly.resume.repository.ResumeSkillRepository;
import com.screenly.skill.entity.Skill;
import com.screenly.skill.entity.SkillAlias;
import com.screenly.skill.repository.SkillAliasRepository;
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
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

/**
 * Talent Pool bằng SQL (G34/G35).
 * Recruiter có 2 CV tự upload (own_java 5 năm có Docker, own_python 1 năm).
 * Candidate có 1 CV đã apply vào JD của recruiter (applied 3 năm có Docker) và 1 CV không apply (private).
 */
@SpringBootTest
@ActiveProfiles("test")
class TalentPoolQueryTest {

    @Autowired private ResumeService resumeService;
    @Autowired private ResumeRepository resumeRepository;
    @Autowired private ResumeSkillRepository resumeSkillRepository;
    @Autowired private SkillRepository skillRepository;
    @Autowired private SkillAliasRepository skillAliasRepository;
    @Autowired private JobDescriptionRepository jdRepository;
    @Autowired private JobApplicationRepository jobApplicationRepository;
    @Autowired private UserRepository userRepository;

    @MockitoBean private ResumeAsyncListener resumeAsyncListener;
    @MockitoBean private VectorStoreService vectorStoreService;

    private User recruiter;
    private Resume ownJava;
    private Resume applied;
    private Resume privateCv;

    @BeforeEach
    void setUp() {
        clean();
        recruiter = saveUser("pool_recruiter@example.com", Role.RECRUITER);
        User candidate = saveUser("pool_candidate@example.com", Role.CANDIDATE);

        Skill docker = skillRepository.save(Skill.builder().canonicalName("Docker").category("Tools").build());
        skillAliasRepository.save(SkillAlias.builder().skillId(docker.getId()).alias("docker-compose").build());

        ownJava = saveResume(recruiter.getId(), "own_java.pdf", 5.0, docker);
        saveResume(recruiter.getId(), "own_python.pdf", 1.0, null);
        applied = saveResume(candidate.getId(), "applied.pdf", 3.0, docker);
        privateCv = saveResume(candidate.getId(), "private.pdf", 8.0, docker);

        JobDescription jd = jdRepository.save(JobDescription.builder()
                .ownerId(recruiter.getId()).title("Backend").rawText("Java").build());
        jobApplicationRepository.save(JobApplication.builder()
                .jdId(jd.getId()).candidateId(candidate.getId()).resumeId(applied.getId()).build());

        loginAs(recruiter);
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
        clean();
    }

    /** N14c: ảnh chủ CV chỉ có với CV của ứng viên đã bật cho nhà tuyển dụng xem; CV recruiter tự tải không có. */
    @Test
    void ownerAvatar_onlyForCandidatesWhoOptIn() {
        User candidate = userRepository.findById(applied.getOwnerId()).orElseThrow();
        candidate.setAvatarKey("00000000-0000-0000-0000-000000000000.png");
        userRepository.save(candidate);
        assertThat(avatarOf("applied.pdf")).isNull();

        candidate.setAvatarVisibleToRecruiters(true);
        userRepository.save(candidate);
        assertThat(avatarOf("applied.pdf")).startsWith("/api/users/" + candidate.getId() + "/avatar");
        assertThat(avatarOf("own_java.pdf")).isNull();
    }

    private String avatarOf(String filename) {
        return resumeService.searchTalentPool(null, null, null, 1, 20).getItems().stream()
                .filter(r -> r.getOriginalFilename().equals(filename)).findFirst().orElseThrow().getOwnerAvatarUrl();
    }

    @Test
    void recruiterSeesOwnAndAppliedResumes_NotOthers() {
        PageResponse<ResumeResponse> page = resumeService.searchTalentPool(null, null, null, 1, 20);

        assertThat(filenames(page)).containsExactlyInAnyOrder("own_java.pdf", "own_python.pdf", "applied.pdf");
        assertThat(page.getTotalElements()).isEqualTo(3);
    }

    @Test
    void skillFilter_MatchesCanonicalNameAndAlias() {
        assertThat(filenames(resumeService.searchTalentPool(null, "DOCK", null, 1, 20)))
                .containsExactlyInAnyOrder("own_java.pdf", "applied.pdf");
        assertThat(filenames(resumeService.searchTalentPool(null, "compose", null, 1, 20)))
                .containsExactlyInAnyOrder("own_java.pdf", "applied.pdf");
    }

    @Test
    void minYearsFilter_UsesColumn() {
        assertThat(filenames(resumeService.searchTalentPool(null, null, 3, 1, 20)))
                .containsExactlyInAnyOrder("own_java.pdf", "applied.pdf");
    }

    @Test
    void paging() {
        PageResponse<ResumeResponse> first = resumeService.searchTalentPool(null, null, null, 1, 2);
        PageResponse<ResumeResponse> second = resumeService.searchTalentPool(null, null, null, 2, 2);

        assertThat(first.getItems()).hasSize(2);
        assertThat(second.getItems()).hasSize(1);
        assertThat(first.getTotalPages()).isEqualTo(2);
    }

    @Test
    void adminSeesEverything() {
        loginAs(saveUser("pool_admin@example.com", Role.ADMIN));

        assertThat(resumeService.searchTalentPool(null, null, null, 1, 20).getTotalElements()).isEqualTo(4);
    }

    @Test
    void semanticQuery_RanksByScore_AndOnlyReturnsAccessibleResumes() {
        when(vectorStoreService.searchSimilar(anyString(), anyInt(), anyDouble())).thenReturn(List.of(
                hit(privateCv.getId(), 0.99),   // của người khác, không được trả về
                hit(applied.getId(), 0.90),
                hit(ownJava.getId(), 0.80)));

        PageResponse<ResumeResponse> page = resumeService.searchTalentPool("java backend", null, null, 1, 20);

        assertThat(filenames(page)).containsExactly("applied.pdf", "own_java.pdf");
    }

    private static SemanticSearchResultDto hit(Long resumeId, double score) {
        return SemanticSearchResultDto.builder().resumeId(resumeId).similarityScore(score).build();
    }

    private static List<String> filenames(PageResponse<ResumeResponse> page) {
        return page.getItems().stream().map(ResumeResponse::getOriginalFilename).toList();
    }

    private void loginAs(User user) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities()));
    }

    private User saveUser(String email, Role role) {
        return userRepository.save(User.builder().email(email).passwordHash("x").fullName(email).role(role).build());
    }

    private Resume saveResume(Long ownerId, String filename, Double years, Skill skill) {
        Resume resume = resumeRepository.save(Resume.builder()
                .ownerId(ownerId).originalFilename(filename).storageKey(filename)
                .contentType("application/pdf").sizeBytes(1L).status(ResumeStatus.READY)
                .totalYearsExperience(years).build());
        if (skill != null) {
            resumeSkillRepository.save(ResumeSkill.builder().resumeId(resume.getId()).skillId(skill.getId()).build());
        }
        return resume;
    }

    private void clean() {
        jobApplicationRepository.deleteAll();
        resumeSkillRepository.deleteAll();
        skillAliasRepository.deleteAll();
        skillRepository.deleteAll();
        jdRepository.deleteAll();
        resumeRepository.deleteAll();
        userRepository.deleteAll();
    }
}
