package com.screenly.matching.service;

import com.screenly.ai.dto.ExperienceDto;
import com.screenly.ai.dto.ProjectDto;
import com.screenly.ai.dto.ResumeStructuredData;
import com.screenly.ai.dto.SkillEvidenceDto;
import com.screenly.ai.dto.SkillsDto;
import com.screenly.matching.dto.ScoringInput;
import com.screenly.matching.dto.response.PartialMatch;
import com.screenly.matching.dto.response.ScoringResult;
import com.screenly.matching.dto.response.SkillEvidenceView;
import com.screenly.matching.dto.response.SkillEvidenceView.Strength;
import com.screenly.skill.entity.Skill;
import com.screenly.skill.service.SkillService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

/** Độ mạnh bằng chứng cho skill khớp (G20): WORK > PROJECT > LISTED. */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class SkillEvidenceResolverTest {

    @Mock
    private SkillService skillService;

    private SkillEvidenceResolver resolver;

    private final Skill java = Skill.builder().id(1L).canonicalName("Java").build();
    private final Skill spring = Skill.builder().id(2L).canonicalName("Spring Boot").build();
    private final Skill docker = Skill.builder().id(3L).canonicalName("Docker").build();
    private final Skill git = Skill.builder().id(4L).canonicalName("Git").build();
    private final Skill mysql = Skill.builder().id(5L).canonicalName("MySQL").build();
    private final Skill postgres = Skill.builder().id(6L).canonicalName("PostgreSQL").build();

    @BeforeEach
    void setUp() {
        resolver = new SkillEvidenceResolver(skillService);
        when(skillService.getAliasesBySkillIds(any())).thenReturn(Map.of(2L, List.of("springboot")));
    }

    @Test
    void strengthAndQuotes_FollowEvidenceAndTechnologies() {
        ResumeStructuredData data = new ResumeStructuredData(
                "An", null, List.of(),
                List.of(new ExperienceDto("Acme", "Dev", "2021-01", "present", "Backend", List.of("Java"))),
                List.of(new ProjectDto("Shop", "E-commerce", List.of("Docker"))),
                new SkillsDto(List.of("Java"), List.of("Spring Boot"), List.of("MySQL"), List.of(),
                        List.of("Docker", "Git"), List.of()),
                List.of(), 3.0, "BACHELOR",
                List.of(
                        new SkillEvidenceDto("SpringBoot", "Skills: SpringBoot, Git", "SKILLS"),
                        new SkillEvidenceDto("springboot", "Built REST APIs with SpringBoot", "WORK"),
                        new SkillEvidenceDto("Git", "Skills: SpringBoot, Git", "SKILLS")));

        ScoringInput input = ScoringInput.builder()
                .resumeStructuredData(data)
                .candidateSkills(List.of(java, spring, docker, git, mysql))
                .jdRequiredSkills(List.of(java, spring, docker, git, postgres))
                .build();
        ScoringResult result = ScoringResult.builder()
                .matched(List.of("Java", "Spring Boot", "Docker", "Git"))
                .partial(List.of(new PartialMatch("PostgreSQL", "MySQL")))
                .missing(List.of())
                .build();

        Map<String, SkillEvidenceView> evidence = resolver.resolve(input, result);

        // Spring Boot: có bằng chứng WORK (khớp qua alias "springboot"); đoạn trích WORK đứng trước
        assertThat(evidence.get("Spring Boot").getStrength()).isEqualTo(Strength.WORK);
        assertThat(evidence.get("Spring Boot").getQuotes())
                .containsExactly("Built REST APIs with SpringBoot", "Skills: SpringBoot, Git");
        // Java: không có đoạn trích nhưng nằm trong technologies của kinh nghiệm làm việc
        assertThat(evidence.get("Java").getStrength()).isEqualTo(Strength.WORK);
        // Docker: chỉ có trong technologies của dự án
        assertThat(evidence.get("Docker").getStrength()).isEqualTo(Strength.PROJECT);
        // Git: chỉ được liệt kê
        assertThat(evidence.get("Git").getStrength()).isEqualTo(Strength.LISTED);
        assertThat(evidence.get("Git").getQuotes()).containsExactly("Skills: SpringBoot, Git");
        // Khớp một phần: bằng chứng của skill liên quan mà ứng viên có
        assertThat(evidence.get("PostgreSQL").getVia()).isEqualTo("MySQL");
        assertThat(evidence.get("PostgreSQL").getStrength()).isEqualTo(Strength.LISTED);
    }

    @Test
    void noStructuredData_ReturnsEmpty() {
        ScoringInput input = ScoringInput.builder().jdRequiredSkills(List.of(java)).build();
        ScoringResult result = ScoringResult.builder()
                .matched(List.of("Java")).partial(List.of()).missing(List.of()).build();

        assertThat(resolver.resolve(input, result)).isEmpty();
    }
}
