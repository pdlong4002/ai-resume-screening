package com.screenly.matching.service;

import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.repository.UserRepository;
import com.screenly.common.exception.AppException;
import com.screenly.jd.dto.response.AddToPipelineResult;
import com.screenly.jd.enums.ApplicationSource;
import com.screenly.jd.enums.JobApplicationStatus;
import com.screenly.jd.entity.JdSkill;
import com.screenly.jd.entity.JobApplication;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.enums.SkillRequirementType;
import com.screenly.jd.repository.JdSkillRepository;
import com.screenly.jd.repository.JobApplicationRepository;
import com.screenly.jd.repository.JobDescriptionRepository;
import com.screenly.jd.service.ApplicationPipelineService;
import com.screenly.matching.dto.response.RecommendationResponse;
import com.screenly.notification.repository.NotificationRepository;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.entity.ResumeSkill;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.resume.repository.ResumeRepository;
import com.screenly.resume.repository.ResumeSkillRepository;
import com.screenly.resume.service.ResumeService;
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

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** N26: gợi ý việc làm cho CV và ứng viên cho tin (engine chấm, không gọi AI). */
@SpringBootTest
@ActiveProfiles("test")
class RecommendationServiceTest {

    @Autowired private RecommendationService recommendationService;
    @Autowired private ResumeRepository resumeRepository;
    @Autowired private ResumeSkillRepository resumeSkillRepository;
    @Autowired private JobDescriptionRepository jdRepository;
    @Autowired private JdSkillRepository jdSkillRepository;
    @Autowired private JobApplicationRepository jobApplicationRepository;
    @Autowired private SkillRepository skillRepository;
    @Autowired private SkillAliasRepository skillAliasCleanupRepository;
    @Autowired private SkillRelationRepository skillRelationCleanupRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private ResumeService resumeService;
    @Autowired private ApplicationPipelineService pipelineService;
    @Autowired private NotificationRepository notificationRepository;

    private User candidate;
    private User recruiter;
    private Skill java;
    private Skill spring;
    private Skill python;

    @BeforeEach
    void setUp() {
        clean();
        candidate = userRepository.save(User.builder().email("rec_c@example.com").passwordHash("x").fullName("C").role(Role.CANDIDATE).build());
        recruiter = userRepository.save(User.builder().email("rec_r@example.com").passwordHash("x").fullName("R").role(Role.RECRUITER).build());
        java = skill("Java");
        spring = skill("Spring Boot");
        python = skill("Python");
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
        clean();
    }

    @Test
    void recommendJobs_RanksOpenJobsByFit() {
        Resume cv = resume(candidate.getId(), "Java Dev", java, spring);
        JobDescription javaJob = job("Java Backend", java, spring);
        JobDescription pythonJob = job("Python Data", python);
        login(candidate);

        List<RecommendationResponse> jobs = recommendationService.recommendJobs(cv.getId(), 10);

        assertThat(jobs).extracting(RecommendationResponse::id).containsExactly(javaJob.getId(), pythonJob.getId());
        assertThat(jobs.getFirst().matched()).contains("Java", "Spring Boot");
        assertThat(jobs.getFirst().score()).isGreaterThan(jobs.get(1).score());
    }

    @Test
    void recommendCandidates_RanksTalentPool_SkipsPeopleOnTheBoard_OwnerOnly() {
        JobDescription javaJob = job("Java Backend", java, spring);
        Resume javaCv = resume(recruiter.getId(), "Java Person", java, spring);
        Resume pythonCv = resume(recruiter.getId(), "Python Person", python);
        login(recruiter);

        assertThat(recommendationService.recommendCandidates(javaJob.getId(), 10))
                .extracting(RecommendationResponse::id).containsExactly(javaCv.getId(), pythonCv.getId());

        jobApplicationRepository.save(JobApplication.builder().jdId(javaJob.getId()).resumeId(javaCv.getId()).build());
        assertThat(recommendationService.recommendCandidates(javaJob.getId(), 10))
                .extracting(RecommendationResponse::id).containsExactly(pythonCv.getId());

        login(candidate);
        assertThatThrownBy(() -> recommendationService.recommendCandidates(javaJob.getId(), 10)).isInstanceOf(AppException.class);
    }

    /** N28: CV ứng viên công khai hiện trong gợi ý (openProfile), CV không công khai thì không; mời được vào bảng. N29: tên công ty. */
    @Test
    void openCvsAppearForAnyRecruiter_PrivateOnesDoNot_CompanyShownOnJobs() {
        recruiter.setCompany("Acme Corp");
        userRepository.save(recruiter);
        JobDescription javaJob = job("Java Backend", java, spring);
        Resume open = resume(candidate.getId(), "Open Candidate", java, spring);
        open.setOpenToRecruiters(true);
        resumeRepository.save(open);
        Resume privateCv = resume(candidate.getId(), "Private Candidate", java, spring);
        login(recruiter);
        // N28b: CV công khai xem được toàn bộ; CV riêng tư thì không
        assertThat(resumeService.getResumeById(open.getId()).getId()).isEqualTo(open.getId());
        assertThatThrownBy(() -> resumeService.getResumeById(privateCv.getId())).isInstanceOf(AppException.class);

        List<RecommendationResponse> recs = recommendationService.recommendCandidates(javaJob.getId(), 10);
        assertThat(recs).singleElement().satisfies(r -> {
            assertThat(r.id()).isEqualTo(open.getId());
            assertThat(r.openProfile()).isTrue();
        });
        assertThat(pipelineService.addResumes(javaJob.getId(), List.of(open.getId()), ApplicationSource.TALENT_POOL, JobApplicationStatus.REVIEWING))
                .singleElement().satisfies(r -> assertThat(r.getOutcome()).isEqualTo(AddToPipelineResult.Outcome.ADDED));

        login(candidate);
        assertThat(recommendationService.recommendJobs(open.getId(), 10).getFirst().subtitle()).isEqualTo("Acme Corp");
    }

    private Skill skill(String name) {
        return skillRepository.save(Skill.builder().canonicalName(name).category("Test").build());
    }

    private Resume resume(Long ownerId, String name, Skill... skills) {
        Resume r = resumeRepository.save(Resume.builder().ownerId(ownerId).originalFilename(name + ".pdf").storageKey(name)
                .contentType("application/pdf").sizeBytes(1L).rawText(name)
                .parsedJson("{\"fullName\":\"" + name + "\",\"totalYearsExperience\":3.0}")
                .totalYearsExperience(3.0).status(ResumeStatus.READY).build());
        for (Skill s : skills) {
            resumeSkillRepository.save(ResumeSkill.builder().resumeId(r.getId()).skillId(s.getId()).build());
        }
        return r;
    }

    private JobDescription job(String title, Skill... required) {
        JobDescription jd = jdRepository.save(JobDescription.builder().ownerId(recruiter.getId()).title(title).rawText(title).minYears(2).build());
        for (Skill s : required) {
            jdSkillRepository.save(JdSkill.builder().jdId(jd.getId()).skillId(s.getId()).type(SkillRequirementType.REQUIRED).build());
        }
        return jd;
    }

    private void login(User user) {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities()));
    }

    private void clean() {
        notificationRepository.deleteAll();
        jobApplicationRepository.deleteAll();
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
