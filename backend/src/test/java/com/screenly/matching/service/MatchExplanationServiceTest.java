package com.screenly.matching.service;

import com.screenly.ai.client.LlmClient;
import com.screenly.ai.dto.MatchExplanationDto;
import com.screenly.matching.dto.response.PartialMatch;
import com.screenly.matching.dto.response.ScoreBreakdown;
import com.screenly.matching.dto.response.ScoringResult;
import com.screenly.skill.entity.Skill;
import com.screenly.skill.entity.SkillAlias;
import com.screenly.skill.repository.SkillAliasRepository;
import com.screenly.skill.repository.SkillRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Collections;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
public class MatchExplanationServiceTest {

    private MatchExplanationServiceImpl explanationService;

    @Mock
    private LlmClient llmClient;

    @Mock
    private SkillRepository skillRepository;

    @Mock
    private SkillAliasRepository skillAliasRepository;

    @BeforeEach
    void setUp() {
        explanationService = new MatchExplanationServiceImpl(llmClient, skillRepository, skillAliasRepository);

        // Mock known skills in dictionary
        org.mockito.Mockito.lenient().when(skillRepository.findAll()).thenReturn(List.of(
                Skill.builder().canonicalName("Java").build(),
                Skill.builder().canonicalName("Spring Boot").build(),
                Skill.builder().canonicalName("Docker").build(),
                Skill.builder().canonicalName("Kubernetes").build(),
                Skill.builder().canonicalName("Python").build(),
                Skill.builder().canonicalName("React").build(),
                Skill.builder().canonicalName("PostgreSQL").build(),
                Skill.builder().canonicalName("MySQL").build()
        ));
        org.mockito.Mockito.lenient().when(skillAliasRepository.findAll()).thenReturn(List.of(
                SkillAlias.builder().alias("springboot").build(),
                SkillAlias.builder().alias("k8s").build()
        ));
    }

    @Test
    void generateExplanation_ValidLlmOutput_PassesThrough() {
        ScoringResult scoringResult = ScoringResult.builder()
                .score(85)
                .breakdown(ScoreBreakdown.builder().skill(90).semantic(80).experience(85).education(100).build())
                .matched(List.of("Java", "Spring Boot"))
                .partial(List.of(new PartialMatch("PostgreSQL", "MySQL")))
                .missing(List.of("Docker"))
                .build();

        MatchExplanationDto llmResponse = new MatchExplanationDto(
                "Candidate shows strong alignment with Java and Spring Boot. They have relevant backend experience.",
                List.of(
                        "Gain hands-on experience with Docker containerization.",
                        "Leverage your MySQL experience to bridge the PostgreSQL requirements."
                )
        );

        when(llmClient.extractJson(anyString(), anyString(), eq(MatchExplanationDto.class)))
                .thenReturn(llmResponse);

        MatchExplanationDto result = explanationService.generateExplanation("Senior Java Engineer", scoringResult);

        assertNotNull(result);
        assertTrue(result.summary().contains("Java"));
        assertTrue(result.summary().contains("Spring Boot"));
        assertEquals(2, result.suggestions().size());
        assertTrue(result.suggestions().get(0).contains("Docker"));
    }

    @Test
    void generateExplanation_HallucinatedSkillInSummary_DropsOffendingSentence() {
        ScoringResult scoringResult = ScoringResult.builder()
                .score(75)
                .breakdown(ScoreBreakdown.builder().skill(70).build())
                .matched(List.of("Java"))
                .partial(Collections.emptyList())
                .missing(List.of("Docker"))
                .build();

        // LLM invents "Python" which is in the dictionary but NOT in allowed skills (Java, Docker)
        MatchExplanationDto llmResponse = new MatchExplanationDto(
                "Candidate is competent in Java and backend architecture. Candidate also excels in Python scripting.",
                List.of("Practice Docker containers.")
        );

        when(llmClient.extractJson(anyString(), anyString(), eq(MatchExplanationDto.class)))
                .thenReturn(llmResponse);

        MatchExplanationDto result = explanationService.generateExplanation("Java Developer", scoringResult);

        assertNotNull(result);
        // Sentence with Python should be dropped by the guardrail
        assertTrue(result.summary().contains("Candidate is competent in Java"));
        assertFalse(result.summary().contains("Python"));
        assertEquals(1, result.suggestions().size());
    }

    @Test
    void generateExplanation_HallucinatedSkillInSuggestions_DropsOffendingSuggestion() {
        ScoringResult scoringResult = ScoringResult.builder()
                .score(80)
                .breakdown(ScoreBreakdown.builder().build())
                .matched(List.of("Java", "Spring Boot"))
                .partial(Collections.emptyList())
                .missing(List.of("Kubernetes"))
                .build();

        // Suggestion 1: Mentions Kubernetes (Allowed, in missing)
        // Suggestion 2: Mentions React (Hallucination! React not in allowed skills)
        MatchExplanationDto llmResponse = new MatchExplanationDto(
                "Candidate has strong Java skills.",
                List.of(
                        "Prepare for Kubernetes orchestration questions.",
                        "Learn React to become a full-stack engineer."
                )
        );

        when(llmClient.extractJson(anyString(), anyString(), eq(MatchExplanationDto.class)))
                .thenReturn(llmResponse);

        MatchExplanationDto result = explanationService.generateExplanation("Backend Engineer", scoringResult);

        assertNotNull(result);
        assertEquals(1, result.suggestions().size());
        assertTrue(result.suggestions().get(0).contains("Kubernetes"));
        assertFalse(result.suggestions().get(0).contains("React"));
    }

    @Test
    void generateExplanation_AllSuggestionsHallucinated_FallbacksToDeterministicSuggestions() {
        ScoringResult scoringResult = ScoringResult.builder()
                .score(60)
                .breakdown(ScoreBreakdown.builder().build())
                .matched(List.of("Java"))
                .partial(Collections.emptyList())
                .missing(List.of("Docker"))
                .build();

        // Both suggestions mention unpermitted skills ("React", "Python")
        MatchExplanationDto llmResponse = new MatchExplanationDto(
                "Candidate demonstrates good Java skills.",
                List.of(
                        "Learn React for web UI.",
                        "Master Python for data science."
                )
        );

        when(llmClient.extractJson(anyString(), anyString(), eq(MatchExplanationDto.class)))
                .thenReturn(llmResponse);

        MatchExplanationDto result = explanationService.generateExplanation("Java Developer", scoringResult);

        assertNotNull(result);
        assertFalse(result.suggestions().isEmpty());
        // Fallback suggestions should address the missing skill Docker
        assertTrue(result.suggestions().stream().anyMatch(s -> s.contains("Docker")));
    }

    @Test
    void generateExplanation_LlmException_GracefulDeterministicFallback() {
        ScoringResult scoringResult = ScoringResult.builder()
                .score(88)
                .breakdown(ScoreBreakdown.builder().skill(90).semantic(85).build())
                .matched(List.of("Java", "Spring Boot"))
                .partial(Collections.emptyList())
                .missing(List.of("Kubernetes"))
                .build();

        // Simulate LLM rate limit or network exception
        when(llmClient.extractJson(anyString(), anyString(), eq(MatchExplanationDto.class)))
                .thenThrow(new RuntimeException("OpenAI API rate limit exceeded"));

        MatchExplanationDto result = explanationService.generateExplanation("Senior Engineer", scoringResult);

        assertNotNull(result);
        assertNotNull(result.summary());
        assertTrue(result.summary().contains("88%"));
        assertTrue(result.summary().contains("Java"));
        assertFalse(result.suggestions().isEmpty());
        assertTrue(result.suggestions().get(0).contains("Kubernetes"));
    }
}
