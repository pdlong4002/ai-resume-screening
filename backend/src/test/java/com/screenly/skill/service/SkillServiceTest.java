package com.screenly.skill.service;

import com.screenly.skill.entity.Skill;
import com.screenly.skill.entity.SkillAlias;
import com.screenly.skill.entity.SkillRelation;
import com.screenly.skill.repository.SkillAliasRepository;
import com.screenly.skill.repository.SkillRelationRepository;
import com.screenly.skill.repository.SkillRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
public class SkillServiceTest {

    @Autowired
    private SkillService skillService;

    @Autowired
    private SkillRepository skillRepository;

    @Autowired
    private SkillAliasRepository skillAliasRepository;

    @Autowired
    private SkillRelationRepository skillRelationRepository;

    private Skill javaSkill;
    private Skill springBootSkill;
    private Skill mysqlSkill;
    private Skill postgresSkill;

    @BeforeEach
    void setUp() {
        skillRelationRepository.deleteAll();
        skillAliasRepository.deleteAll();
        skillRepository.deleteAll();

        javaSkill = skillRepository.save(Skill.builder()
                .canonicalName("Java")
                .category("Language")
                .build());

        springBootSkill = skillRepository.save(Skill.builder()
                .canonicalName("Spring Boot")
                .category("Backend")
                .build());

        mysqlSkill = skillRepository.save(Skill.builder()
                .canonicalName("MySQL")
                .category("Database")
                .build());

        postgresSkill = skillRepository.save(Skill.builder()
                .canonicalName("PostgreSQL")
                .category("Database")
                .build());

        // Aliases
        skillAliasRepository.save(SkillAlias.builder().skillId(springBootSkill.getId()).alias("springboot").build());
        skillAliasRepository.save(SkillAlias.builder().skillId(springBootSkill.getId()).alias("spring-boot").build());
        skillAliasRepository.save(SkillAlias.builder().skillId(postgresSkill.getId()).alias("postgres").build());

        // Relations
        skillRelationRepository.save(SkillRelation.builder().skillId(mysqlSkill.getId()).relatedSkillId(postgresSkill.getId()).build());
    }

    @Test
    void normalizeSkill_ExactMatch() {
        Skill result = skillService.normalizeSkill("Java");
        assertNotNull(result);
        assertEquals(javaSkill.getId(), result.getId());
        assertEquals("Java", result.getCanonicalName());
    }

    @Test
    void normalizeSkill_CaseInsensitiveMatch() {
        Skill result = skillService.normalizeSkill("spring boot");
        assertNotNull(result);
        assertEquals(springBootSkill.getId(), result.getId());
        assertEquals("Spring Boot", result.getCanonicalName());
    }

    @Test
    void normalizeSkill_AliasMatch() {
        Skill result1 = skillService.normalizeSkill("springboot");
        assertNotNull(result1);
        assertEquals(springBootSkill.getId(), result1.getId());

        Skill result2 = skillService.normalizeSkill("postgres");
        assertNotNull(result2);
        assertEquals(postgresSkill.getId(), result2.getId());
    }

    @Test
    void normalizeSkill_Typo_FuzzyMatchesExistingSkill_InsteadOfCreatingUnmapped() {
        long skillsBefore = skillRepository.count();

        Skill result = skillService.normalizeSkill("Postgress");

        assertEquals(postgresSkill.getId(), result.getId());
        assertEquals(skillsBefore, skillRepository.count());
    }

    @Test
    void normalizeSkill_TypoOfUnmappedSkill_DoesNotMatchIt() {
        skillService.normalizeSkill("QuantumHyperComputing101");

        // Một lỗi chính tả khác không được gắn vào skill "Unmapped" ở trên: tạo skill riêng
        Skill other = skillService.normalizeSkill("QuantumHyperComputing102");
        assertEquals("QuantumHyperComputing102", other.getCanonicalName());
    }

    @Test
    void normalizeSkill_UnmappedFallback_CreatesSafeEntry() {
        String novelSkill = "QuantumHyperComputing101";
        Skill result = skillService.normalizeSkill(novelSkill);

        assertNotNull(result);
        assertNotNull(result.getId());
        assertEquals(novelSkill, result.getCanonicalName());
        assertEquals("Unmapped", result.getCategory());

        // Subsequent lookup of same novel skill finds existing entry
        Skill secondLookup = skillService.normalizeSkill(novelSkill.toLowerCase());
        assertNotNull(secondLookup);
        assertEquals(result.getId(), secondLookup.getId());
    }

    @Test
    void normalizeSkill_NullOrBlank() {
        assertNull(skillService.normalizeSkill(null));
        assertNull(skillService.normalizeSkill("   "));
    }

    @Test
    void normalizeSkills_MultipleAndDeduplication() {
        List<String> raw = List.of("Java", "springboot", "Spring Boot", "spring-boot", "postgres");
        List<Skill> results = skillService.normalizeSkills(raw);

        assertEquals(3, results.size()); // Java, Spring Boot (deduplicated), PostgreSQL
        assertTrue(results.stream().anyMatch(s -> s.getCanonicalName().equals("Java")));
        assertTrue(results.stream().anyMatch(s -> s.getCanonicalName().equals("Spring Boot")));
        assertTrue(results.stream().anyMatch(s -> s.getCanonicalName().equals("PostgreSQL")));
    }

    @Test
    void areSkillsRelated_DirectAndBidirectional() {
        assertTrue(skillService.areSkillsRelated(javaSkill.getId(), javaSkill.getId()));
        assertTrue(skillService.areSkillsRelated(mysqlSkill.getId(), postgresSkill.getId()));
        assertTrue(skillService.areSkillsRelated(postgresSkill.getId(), mysqlSkill.getId()));
        assertFalse(skillService.areSkillsRelated(javaSkill.getId(), mysqlSkill.getId()));
    }

    @Test
    void getRelatedSkillIds() {
        Set<Long> related = skillService.getRelatedSkillIds(mysqlSkill.getId());
        assertEquals(1, related.size());
        assertTrue(related.contains(postgresSkill.getId()));
    }
}
