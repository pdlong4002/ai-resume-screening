package com.screenly.skill.repository;

import com.screenly.jd.entity.JdSkill;
import com.screenly.jd.enums.SkillRequirementType;
import com.screenly.jd.repository.JdSkillRepository;
import com.screenly.resume.entity.ResumeSkill;
import com.screenly.resume.repository.ResumeSkillRepository;
import com.screenly.skill.entity.Skill;
import com.screenly.skill.entity.SkillAlias;
import com.screenly.skill.entity.SkillRelation;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
public class SkillRepositoryTest {

    @Autowired
    private SkillRepository skillRepository;

    @Autowired
    private SkillAliasRepository skillAliasRepository;

    @Autowired
    private SkillRelationRepository skillRelationRepository;

    @Autowired
    private ResumeSkillRepository resumeSkillRepository;

    @Autowired
    private JdSkillRepository jdSkillRepository;

    @BeforeEach
    void setUp() {
        jdSkillRepository.deleteAll();
        resumeSkillRepository.deleteAll();
        skillRelationRepository.deleteAll();
        skillAliasRepository.deleteAll();
        skillRepository.deleteAll();
    }

    @Test
    void testSkillEntityAndRepository() {
        Skill skill = skillRepository.save(Skill.builder()
                .canonicalName("Spring Boot")
                .category("Backend")
                .build());

        assertNotNull(skill.getId());
        assertNotNull(skill.getCreatedAt());

        Optional<Skill> found = skillRepository.findByCanonicalNameIgnoreCase("spring boot");
        assertTrue(found.isPresent());
        assertEquals("Spring Boot", found.get().getCanonicalName());
        assertEquals("Backend", found.get().getCategory());

        List<Skill> backendSkills = skillRepository.findByCategory("Backend");
        assertEquals(1, backendSkills.size());
    }

    @Test
    void testSkillAliasEntityAndRepository() {
        Skill skill = skillRepository.save(Skill.builder()
                .canonicalName("React")
                .category("Frontend")
                .build());

        skillAliasRepository.save(SkillAlias.builder()
                .skillId(skill.getId())
                .alias("reactjs")
                .build());

        skillAliasRepository.save(SkillAlias.builder()
                .skillId(skill.getId())
                .alias("react.js")
                .build());

        Optional<SkillAlias> aliasFound = skillAliasRepository.findByAliasIgnoreCase("REACTJS");
        assertTrue(aliasFound.isPresent());
        assertEquals(skill.getId(), aliasFound.get().getSkillId());

        Optional<Skill> skillByAlias = skillAliasRepository.findSkillByAliasIgnoreCase("react.js");
        assertTrue(skillByAlias.isPresent());
        assertEquals("React", skillByAlias.get().getCanonicalName());

        List<SkillAlias> aliases = skillAliasRepository.findBySkillId(skill.getId());
        assertEquals(2, aliases.size());
    }

    @Test
    void testSkillRelationEntityAndRepository() {
        Skill mysql = skillRepository.save(Skill.builder()
                .canonicalName("MySQL")
                .category("Database")
                .build());

        Skill postgres = skillRepository.save(Skill.builder()
                .canonicalName("PostgreSQL")
                .category("Database")
                .build());

        skillRelationRepository.save(SkillRelation.builder()
                .skillId(mysql.getId())
                .relatedSkillId(postgres.getId())
                .build());

        List<Long> relatedIds = skillRelationRepository.findRelatedSkillIds(mysql.getId());
        assertEquals(1, relatedIds.size());
        assertEquals(postgres.getId(), relatedIds.get(0));

        // Bidirectional check
        assertTrue(skillRelationRepository.areSkillsRelated(mysql.getId(), postgres.getId()));
        assertTrue(skillRelationRepository.areSkillsRelated(postgres.getId(), mysql.getId()));
        assertFalse(skillRelationRepository.areSkillsRelated(mysql.getId(), 9999L));
    }

    @Test
    void testResumeSkillAndJdSkillJointTables() {
        Skill java = skillRepository.save(Skill.builder()
                .canonicalName("Java")
                .category("Language")
                .build());

        // Test ResumeSkill
        Long resumeId = 100L;
        resumeSkillRepository.save(ResumeSkill.builder()
                .resumeId(resumeId)
                .skillId(java.getId())
                .build());

        assertTrue(resumeSkillRepository.existsByResumeIdAndSkillId(resumeId, java.getId()));
        List<ResumeSkill> resumeSkills = resumeSkillRepository.findByResumeId(resumeId);
        assertEquals(1, resumeSkills.size());
        assertEquals(java.getId(), resumeSkills.get(0).getSkillId());

        // Test JdSkill
        Long jdId = 200L;
        jdSkillRepository.save(JdSkill.builder()
                .jdId(jdId)
                .skillId(java.getId())
                .type(SkillRequirementType.REQUIRED)
                .build());

        assertTrue(jdSkillRepository.existsByJdIdAndSkillId(jdId, java.getId()));
        List<JdSkill> requiredSkills = jdSkillRepository.findByJdIdAndType(jdId, SkillRequirementType.REQUIRED);
        assertEquals(1, requiredSkills.size());
        assertEquals(SkillRequirementType.REQUIRED, requiredSkills.get(0).getType());
    }
}
