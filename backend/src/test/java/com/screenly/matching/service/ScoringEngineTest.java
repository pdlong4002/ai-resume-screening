package com.screenly.matching.service;

import com.screenly.jd.entity.JobDescription;
import com.screenly.ai.dto.ExperienceDto;
import com.screenly.ai.dto.ResumeStructuredData;
import com.screenly.resume.entity.Resume;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.screenly.matching.config.MatchingProperties;
import com.screenly.matching.dto.ScoringInput;
import com.screenly.matching.dto.response.PartialMatch;
import com.screenly.matching.dto.response.ScoringResult;
import com.screenly.skill.entity.Skill;
import com.screenly.skill.service.SkillService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Collections;
import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
public class ScoringEngineTest {

    private ScoringEngine scoringEngine;

    @Mock
    private SkillService skillService;

    private MatchingProperties properties;
    private ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        properties = new MatchingProperties();
        objectMapper = new ObjectMapper();
        scoringEngine = new ScoringEngine(properties, skillService, objectMapper);
    }

    @Test
    void calculateSkillComponent_AllExactMatch() {
        Skill java = Skill.builder().id(1L).canonicalName("Java").category("Language").build();
        Skill spring = Skill.builder().id(2L).canonicalName("Spring Boot").category("Framework").build();

        List<Skill> candidateSkills = List.of(java, spring);
        List<Skill> requiredSkills = List.of(java, spring);

        ScoringEngine.SkillScoreResult result = scoringEngine.calculateSkillComponent(
                candidateSkills, requiredSkills, Collections.emptyList()
        );

        assertNotNull(result);
        assertEquals(100.0, result.score(), 0.001);
        assertEquals(2, result.matched().size());
        assertTrue(result.matched().contains("Java"));
        assertTrue(result.matched().contains("Spring Boot"));
        assertTrue(result.partial().isEmpty());
        assertTrue(result.missing().isEmpty());
    }

    @Test
    void calculateSkillComponent_PartialMatchViaSkillRelations() {
        Skill postgres = Skill.builder().id(10L).canonicalName("PostgreSQL").category("Database").build();
        Skill mysql = Skill.builder().id(20L).canonicalName("MySQL").category("Database").build();

        List<Skill> candidateSkills = List.of(mysql);
        List<Skill> requiredSkills = List.of(postgres);

        when(skillService.getRelatedSkillIds(10L)).thenReturn(Set.of(20L));

        ScoringEngine.SkillScoreResult result = scoringEngine.calculateSkillComponent(
                candidateSkills, requiredSkills, Collections.emptyList()
        );

        assertNotNull(result);
        assertEquals(50.0, result.score(), 0.001); // 0.5 * 100
        assertTrue(result.matched().isEmpty());
        assertEquals(1, result.partial().size());
        PartialMatch partial = result.partial().get(0);
        assertEquals("PostgreSQL", partial.getJd());
        assertEquals("MySQL", partial.getCandidateHas());
        assertTrue(result.missing().isEmpty());
    }

    @Test
    void calculateSkillComponent_RequiredAndPreferredWeights() {
        Skill java = Skill.builder().id(1L).canonicalName("Java").build();
        Skill docker = Skill.builder().id(2L).canonicalName("Docker").build();
        Skill redis = Skill.builder().id(3L).canonicalName("Redis").build();

        // Candidate has Java and Redis, lacks Docker
        List<Skill> candidateSkills = List.of(java, redis);
        List<Skill> requiredSkills = List.of(java, docker); // 1 exact (1.0), 1 missing (0.0) -> ratio = 0.5
        List<Skill> preferredSkills = List.of(redis);       // 1 exact (1.0) -> ratio = 1.0

        ScoringEngine.SkillScoreResult result = scoringEngine.calculateSkillComponent(
                candidateSkills, requiredSkills, preferredSkills
        );

        assertNotNull(result);
        // Formula v2 (per-skill weights, required = 3, preferred = 1):
        // (3 * 1.0 [Java] + 3 * 0.0 [Docker] + 1 * 1.0 [Redis]) / (3 + 3 + 1) = 4 / 7 -> 57.14
        assertEquals(400.0 / 7.0, result.score(), 0.001);
        assertTrue(result.matched().contains("Java"));
        assertTrue(result.matched().contains("Redis"));
        assertTrue(result.missing().contains("Docker"));
    }

    @Test
    void calculateSkillComponent_OneRequiredSkillAlwaysOutweighsOnePreferredSkill() {
        // F17: JD có 4 skill bắt buộc và chỉ 1 skill ưu tiên. Ở v1, skill ưu tiên duy nhất gánh cả 30%
        // nên đáng giá hơn 1 skill bắt buộc. Ở v2 điều này không còn xảy ra.
        Skill java = Skill.builder().id(1L).canonicalName("Java").build();
        Skill spring = Skill.builder().id(2L).canonicalName("Spring Boot").build();
        Skill docker = Skill.builder().id(3L).canonicalName("Docker").build();
        Skill k8s = Skill.builder().id(4L).canonicalName("Kubernetes").build();
        Skill redis = Skill.builder().id(5L).canonicalName("Redis").build();
        List<Skill> required = List.of(java, spring, docker, k8s);
        List<Skill> preferred = List.of(redis);

        double base = scoringEngine.calculateSkillComponent(List.of(java, spring), required, preferred).score();
        double withDocker = scoringEngine.calculateSkillComponent(List.of(java, spring, docker), required, preferred).score();
        double withRedis = scoringEngine.calculateSkillComponent(List.of(java, spring, redis), required, preferred).score();

        assertTrue(withDocker - base > withRedis - base,
                "Adding a required skill must gain more than adding a preferred skill");
        // Tỉ lệ đúng bằng trọng số: 3 : 1
        assertEquals(3.0, (withDocker - base) / (withRedis - base), 0.001);
    }

    @Test
    void calculateSemanticComponent_CalibratedInterpolation() {
        // lo = 0.50, hi = 0.90
        assertEquals(0.0, scoringEngine.calculateSemanticComponent(0.40), 0.001);
        assertEquals(0.0, scoringEngine.calculateSemanticComponent(0.50), 0.001);
        assertEquals(100.0, scoringEngine.calculateSemanticComponent(0.90), 0.001);
        assertEquals(100.0, scoringEngine.calculateSemanticComponent(0.95), 0.001);

        // Mid-point: 0.70 -> (0.70 - 0.50) / 0.40 * 100 = 50.0
        assertEquals(50.0, scoringEngine.calculateSemanticComponent(0.70), 0.001);

        // Null returns null
        assertNull(scoringEngine.calculateSemanticComponent(null));
    }

    @Test
    void calculateExperienceComponent_YearsAndProjectRelevance() {
        Skill java = Skill.builder().id(1L).canonicalName("Java").build();
        Skill k8s = Skill.builder().id(2L).canonicalName("Kubernetes").build();

        Double candidateYears = 3.0;
        Integer jdMinYears = 4; // yearsRatio = 3.0 / 4.0 = 0.75
        List<String> candidateTechs = List.of("Java", "MySQL", "AWS");
        List<Skill> jdRequiredSkills = List.of(java, k8s); // 1 of 2 matched -> projectRelevance = 0.5

        Double score = scoringEngine.calculateExperienceComponent(
                candidateYears, jdMinYears, candidateTechs, jdRequiredSkills
        );

        assertNotNull(score);
        // Experience = (0.5 * 0.75 + 0.5 * 0.5) * 100 = (0.375 + 0.25) * 100 = 62.5
        assertEquals(62.5, score, 0.001);
    }

    @Test
    void calculateExperienceComponent_MinYearsZero_ReliesSolelyOnProjects() {
        Skill java = Skill.builder().id(1L).canonicalName("Java").build();

        Double score = scoringEngine.calculateExperienceComponent(
                5.0, 0, List.of("Java"), List.of(java)
        );

        assertNotNull(score);
        assertEquals(100.0, score, 0.001);
    }

    @Test
    void calculateEducationComponent_HierarchyChecks() {
        // JD requires BACHELOR
        assertEquals(100.0, scoringEngine.calculateEducationComponent("PHD", "BACHELOR"), 0.001);
        assertEquals(100.0, scoringEngine.calculateEducationComponent("MASTER", "BACHELOR"), 0.001);
        assertEquals(100.0, scoringEngine.calculateEducationComponent("BACHELOR", "BACHELOR"), 0.001);
        assertEquals(50.0, scoringEngine.calculateEducationComponent("COLLEGE", "BACHELOR"), 0.001);
        assertEquals(0.0, scoringEngine.calculateEducationComponent("HIGH_SCHOOL", "BACHELOR"), 0.001);
        assertEquals(0.0, scoringEngine.calculateEducationComponent(null, "BACHELOR"), 0.001);

        // JD does not specify education -> returns null (renormalize)
        assertNull(scoringEngine.calculateEducationComponent("BACHELOR", null));
        assertNull(scoringEngine.calculateEducationComponent("BACHELOR", ""));
    }

    @Test
    void calculateScore_AllComponentsActive() {
        Skill java = Skill.builder().id(1L).canonicalName("Java").build();

        ScoringInput input = ScoringInput.builder()
                .candidateSkills(List.of(java))
                .jdRequiredSkills(List.of(java)) // Skill = 100
                .rawSemanticScore(0.70)          // Semantic = 50
                .candidateTotalYears(4.0)
                .jdMinYears(4)
                .candidateTechnologies(List.of("Java")) // Exp = (0.5*1.0 + 0.5*1.0) * 100 = 100
                .candidateEducationLevel("BACHELOR")
                .jdEducationLevel("BACHELOR")    // Edu = 100
                .build();

        ScoringResult result = scoringEngine.calculateScore(input);

        assertNotNull(result);
        assertEquals(100, result.getBreakdown().getSkill());
        assertEquals(50, result.getBreakdown().getSemantic());
        assertEquals(100, result.getBreakdown().getExperience());
        assertEquals(100, result.getBreakdown().getEducation());

        // Final score: 0.45 * 100 + 0.25 * 50 + 0.20 * 100 + 0.10 * 100
        // = 45 + 12.5 + 20 + 10 = 87.5 -> 88
        assertEquals(88, result.getScore());
        assertEquals("v4", result.getFormulaVersion());
        assertEquals(1, result.getMatched().size());
        assertTrue(result.getMatched().contains("Java"));
    }

    /** N3: trọng số riêng của JD thay trọng số mặc định và đổi formula version (khóa cache / DB khác). */
    @Test
    void calculateScore_UsesJdCustomWeights_AndVersionCarriesThem() {
        Skill java = Skill.builder().id(1L).canonicalName("Java").build();
        JobDescription jd = JobDescription.builder()
                .weightSkill(10).weightSemantic(70).weightExperience(10).weightEducation(10).build();

        ScoringInput input = ScoringInput.builder()
                .candidateSkills(List.of(java))
                .jdRequiredSkills(List.of(java))         // Skill = 100
                .rawSemanticScore(0.70)                  // Semantic = 50
                .candidateTotalYears(4.0)
                .jdMinYears(4)
                .candidateTechnologies(List.of("Java"))  // Exp = 100
                .candidateEducationLevel("BACHELOR")
                .jdEducationLevel("BACHELOR")            // Edu = 100
                .weights(ScoringEngine.customWeights(jd))
                .build();

        ScoringResult result = scoringEngine.calculateScore(input);

        // 0.10*100 + 0.70*50 + 0.10*100 + 0.10*100 = 65 (mặc định là 88)
        assertEquals(65, result.getScore());
        assertEquals("v4-w10.70.10.10", result.getFormulaVersion());
        assertEquals("v4", scoringEngine.formulaVersion(ScoringEngine.customWeights(JobDescription.builder().build())));
    }

    @Test
    void calculateScore_RenormalizationWhenComponentsOmitted() {
        Skill java = Skill.builder().id(1L).canonicalName("Java").build();

        // No semantic (null), no education (null)
        ScoringInput input = ScoringInput.builder()
                .candidateSkills(List.of(java))
                .jdRequiredSkills(List.of(java)) // Skill = 100
                .rawSemanticScore(null)          // Semantic = null
                .candidateTotalYears(2.0)
                .jdMinYears(4)
                .candidateTechnologies(List.of()) // Exp = (0.5 * 0.5 + 0) * 100 = 25
                .candidateEducationLevel("BACHELOR")
                .jdEducationLevel(null)          // Edu = null
                .build();

        ScoringResult result = scoringEngine.calculateScore(input);

        assertNotNull(result);
        assertEquals(100, result.getBreakdown().getSkill());
        assertNull(result.getBreakdown().getSemantic());
        assertEquals(25, result.getBreakdown().getExperience());
        assertNull(result.getBreakdown().getEducation());

        // Active base weights: Skill = 0.45, Experience = 0.20. Total = 0.65
        // Renormalized weights:
        // wSkill' = 0.45 / 0.65 = 0.692307
        // wExp'   = 0.20 / 0.65 = 0.307692
        // Score = 0.692307 * 100 + 0.307692 * 25 = 69.2307 + 7.6923 = 76.923 -> 77
        assertEquals(77, result.getScore());
        assertEquals(0.6923, result.getWeightsUsed().get("skill"), 0.001);
        assertEquals(0.3077, result.getWeightsUsed().get("experience"), 0.001);
    }

    // ===== F2 (G32, formula v3): project relevance so khớp bằng id skill, không so chuỗi con =====

    @Test
    void projectRelevance_NoSubstringFalsePositives() {
        Skill java = Skill.builder().id(1L).canonicalName("Java").build();
        Skill c = Skill.builder().id(3L).canonicalName("C").build();

        // Trước v3: "javascript" chứa "java" và "c" nằm trong mọi chuỗi -> 2/2. Giờ: 0/2.
        Double score = scoringEngine.calculateExperienceComponent(
                null, null, List.of("JavaScript", "React"), Set.of(), List.of(java, c));

        assertEquals(0.0, score, 0.001);
    }

    @Test
    void projectRelevance_MatchesByResolvedSkillId_EvenWithDifferentSpelling() {
        Skill spring = Skill.builder().id(7L).canonicalName("Spring Boot").build();

        // "SpringBoot" (alias) đã được tra ra id 7 qua từ điển skill
        Double score = scoringEngine.calculateExperienceComponent(
                null, null, List.of("SpringBoot"), Set.of(7L), List.of(spring));

        assertEquals(100.0, score, 0.001);
    }

    @Test
    void buildInput_ResolvesTechnologyIdsThroughSkillService_AndWhatIfAddsSimulatedIds() throws Exception {
        Resume resume = Resume.builder().id(1L).parsedJson(objectMapper.writeValueAsString(new ResumeStructuredData(
                "A", "a@example.com", List.of(),
                List.of(new ExperienceDto("Acme", "Dev", "2020", "2024", "APIs", List.of("SpringBoot"))),
                List.of(), null, List.of(), 4.0, "BACHELOR"))).build();
        when(skillService.resolveSkillIds(List.of("SpringBoot"))).thenReturn(Set.of(7L));

        ScoringInput input = scoringEngine.buildInput(resume, null, null, List.of(), List.of(), List.of());
        ScoringInput whatIf = scoringEngine.withAdditionalSkills(input,
                List.of(Skill.builder().id(9L).canonicalName("Kubernetes").build()));

        assertEquals(Set.of(7L), input.getCandidateTechnologySkillIds());
        assertEquals(Set.of(7L, 9L), whatIf.getCandidateTechnologySkillIds());
    }
}
