package com.screenly.skill.service;

import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.repository.UserRepository;
import com.screenly.common.exception.AppException;
import com.screenly.jd.entity.JdSkill;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.repository.JdSkillRepository;
import com.screenly.jd.repository.JobDescriptionRepository;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.entity.ResumeSkill;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.resume.repository.ResumeRepository;
import com.screenly.resume.repository.ResumeSkillRepository;
import com.screenly.skill.dto.request.SkillUpsertRequest;
import com.screenly.skill.dto.response.AdminSkillResponse;
import com.screenly.skill.entity.Skill;
import com.screenly.skill.repository.SkillAliasRepository;
import com.screenly.skill.repository.SkillRelationRepository;
import com.screenly.skill.repository.SkillRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** N6a/N6b (G41–G42): quản lý từ điển skill và gộp skill "Unmapped". */
@SpringBootTest
@ActiveProfiles("test")
class SkillAdminServiceTest {

    @Autowired private SkillAdminService skillAdminService;
    @Autowired private SkillService skillService;
    @Autowired private SkillRepository skillRepository;
    @Autowired private SkillAliasRepository aliasRepository;
    @Autowired private SkillRelationRepository relationRepository;
    @Autowired private ResumeRepository resumeRepository;
    @Autowired private ResumeSkillRepository resumeSkillRepository;
    @Autowired private JobDescriptionRepository jdRepository;
    @Autowired private JdSkillRepository jdSkillRepository;
    @Autowired private UserRepository userRepository;

    private Skill postgres;
    private Skill typo;
    private Resume both;
    private Resume onlyTypo;
    private JobDescription jd;

    @BeforeEach
    void setUp() {
        clean();
        User owner = userRepository.save(User.builder().email("skill_admin_owner@example.com").passwordHash("x")
                .fullName("Owner").role(Role.RECRUITER).build());
        postgres = skillRepository.save(Skill.builder().canonicalName("PostgreSQLTest").category("Database").build());
        typo = skillRepository.save(Skill.builder().canonicalName("PostgresqlTestt").category("Unmapped").build());
        both = saveResume(owner.getId(), "both.pdf");
        onlyTypo = saveResume(owner.getId(), "typo.pdf");
        resumeSkillRepository.save(ResumeSkill.builder().resumeId(both.getId()).skillId(postgres.getId()).build());
        resumeSkillRepository.save(ResumeSkill.builder().resumeId(both.getId()).skillId(typo.getId()).build());
        resumeSkillRepository.save(ResumeSkill.builder().resumeId(onlyTypo.getId()).skillId(typo.getId()).build());
        jd = jdRepository.save(JobDescription.builder().ownerId(owner.getId()).title("Backend").rawText("SQL").build());
        jdSkillRepository.save(JdSkill.builder().jdId(jd.getId()).skillId(typo.getId()).build());
    }

    @AfterEach
    void tearDown() {
        clean();
    }

    @Test
    void merge_movesUsages_dropsDuplicates_andKeepsOldNameAsAlias() {
        AdminSkillResponse merged = skillAdminService.merge(typo.getId(), postgres.getId());

        assertThat(skillRepository.existsById(typo.getId())).isFalse();
        assertThat(resumeSkillRepository.findByResumeId(both.getId())).extracting(ResumeSkill::getSkillId)
                .containsExactly(postgres.getId());
        assertThat(resumeSkillRepository.findByResumeId(onlyTypo.getId())).extracting(ResumeSkill::getSkillId)
                .containsExactly(postgres.getId());
        assertThat(jdSkillRepository.findByJdId(jd.getId())).extracting(JdSkill::getSkillId).containsExactly(postgres.getId());
        assertThat(merged.getAliases()).extracting(AdminSkillResponse.Alias::getAlias).contains("PostgresqlTestt");
        assertThat(merged.getResumeCount()).isEqualTo(2);
        assertThat(merged.getJdCount()).isEqualTo(1);
        // Lần sau gặp lại lỗi chính tả này thì tự khớp vào skill đích
        assertThat(skillService.normalizeSkill("PostgresqlTestt").getId()).isEqualTo(postgres.getId());
    }

    @Test
    void unmappedQueue_listsOnlyAutoCreatedSkills() {
        assertThat(skillAdminService.search("TestT", null, true, 1, 20).getItems())
                .extracting(AdminSkillResponse::getCanonicalName).containsExactly("PostgresqlTestt");
    }

    @Test
    void deleteUsedSkill_isRejected_butUnusedSkillCanBeDeleted() {
        assertThatThrownBy(() -> skillAdminService.delete(typo.getId())).isInstanceOf(AppException.class);

        AdminSkillResponse unused = skillAdminService.create(new SkillUpsertRequest("UnusedSkillTest", "Tools"));
        skillAdminService.delete(unused.getId());
        assertThat(skillRepository.existsById(unused.getId())).isFalse();
    }

    @Test
    void relationsAreStoredBothWays_andAliasesMustBeUnique() {
        Skill mysql = skillRepository.save(Skill.builder().canonicalName("MySQLTest").category("Database").build());
        skillAdminService.addRelation(postgres.getId(), mysql.getId());
        assertThat(relationRepository.findRelatedSkillIds(mysql.getId())).contains(postgres.getId());

        skillAdminService.addAlias(postgres.getId(), "pg-test");
        assertThatThrownBy(() -> skillAdminService.addAlias(mysql.getId(), "PG-TEST")).isInstanceOf(AppException.class);
    }

    private Resume saveResume(Long ownerId, String filename) {
        return resumeRepository.save(Resume.builder().ownerId(ownerId).originalFilename(filename).storageKey(filename)
                .contentType("application/pdf").sizeBytes(1L).status(ResumeStatus.READY).build());
    }

    private void clean() {
        resumeSkillRepository.deleteAll();
        jdSkillRepository.deleteAll();
        jdRepository.deleteAll();
        resumeRepository.deleteAll();
        relationRepository.findAll().stream()
                .filter(r -> skillRepository.findById(r.getSkillId()).map(s -> s.getCanonicalName().endsWith("Test") || s.getCanonicalName().endsWith("Testt")).orElse(false))
                .forEach(relationRepository::delete);
        aliasRepository.findAll().stream().filter(a -> a.getAlias().toLowerCase().contains("test")).forEach(aliasRepository::delete);
        skillRepository.findAll().stream()
                .filter(s -> s.getCanonicalName().endsWith("Test") || s.getCanonicalName().endsWith("Testt"))
                .forEach(skillRepository::delete);
        userRepository.findByEmail("skill_admin_owner@example.com").ifPresent(userRepository::delete);
    }
}
