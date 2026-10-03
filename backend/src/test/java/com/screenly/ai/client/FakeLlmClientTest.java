package com.screenly.ai.client;

import com.screenly.ai.dto.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

public class FakeLlmClientTest {

    private FakeLlmClient fakeLlmClient;

    @BeforeEach
    void setUp() {
        fakeLlmClient = new FakeLlmClient();
    }

    @Test
    void extractJson_ResumeStructuredData_ReturnsFixedResponse() {
        ResumeStructuredData mockResume = new ResumeStructuredData(
                "Nguyen Van A",
                "a.nguyen@example.com",
                List.of(new EducationDto("HUST", "Bachelor", "CS", 2018, 2022)),
                List.of(new ExperienceDto("TechCorp", "Software Engineer", "2022-01", "present", "Backend dev", List.of("Java", "Spring Boot"))),
                List.of(new ProjectDto("E-commerce", "Online Store", List.of("Java", "MySQL"))),
                new SkillsDto(List.of("Java"), List.of("Spring Boot"), List.of("MySQL"), List.of("AWS"), List.of("Git"), List.of()),
                List.of("AWS Certified Developer"),
                2.5,
                "BACHELOR"
        );

        fakeLlmClient.setFixedResponse(ResumeStructuredData.class, mockResume);

        ResumeStructuredData result = fakeLlmClient.extractJson("System prompt", "Raw CV text", ResumeStructuredData.class);

        assertNotNull(result);
        assertEquals("Nguyen Van A", result.fullName());
        assertEquals("a.nguyen@example.com", result.email());
        assertEquals(2.5, result.totalYearsExperience());
        assertEquals("BACHELOR", result.highestEducationLevel());
        assertEquals(1, result.skills().languages().size());
        assertEquals("Java", result.skills().languages().get(0));
    }

    @Test
    void extractJson_JdStructuredData_ReturnsFixedResponse() {
        JdStructuredData mockJd = new JdStructuredData(
                "Senior Java Engineer",
                List.of("Java", "Spring Boot", "MySQL"),
                List.of("Docker", "Kubernetes"),
                3,
                "BACHELOR",
                List.of("Design backend architecture", "Lead team"),
                "Hanoi",
                "HYBRID"
        );

        fakeLlmClient.setFixedResponse(JdStructuredData.class, mockJd);

        JdStructuredData result = fakeLlmClient.extractJson("System prompt", "Raw JD text", JdStructuredData.class);

        assertNotNull(result);
        assertEquals("Senior Java Engineer", result.title());
        assertEquals(3, result.minYears());
        assertEquals(3, result.requiredSkills().size());
        assertEquals("HYBRID", result.workMode());
    }

    @Test
    void extractJson_MatchExplanationDto_ReturnsFixedResponse() {
        MatchExplanationDto mockExplanation = new MatchExplanationDto(
                "Candidate has strong Java background and matches 80% of requirements.",
                List.of("Consider adding Kubernetes experience to projects", "Prepare for system design questions")
        );

        fakeLlmClient.setFixedResponse(MatchExplanationDto.class, mockExplanation);

        MatchExplanationDto result = fakeLlmClient.extractJson("System prompt", "Matches data", MatchExplanationDto.class);

        assertNotNull(result);
        assertTrue(result.summary().contains("strong Java"));
        assertEquals(2, result.suggestions().size());
    }

    @Test
    void generate_ReturnsDefaultOrCustomText() {
        fakeLlmClient.setDefaultTextResponse("Custom mock LLM response");
        String response = fakeLlmClient.generate("System", "User");
        assertEquals("Custom mock LLM response", response);
    }
}
