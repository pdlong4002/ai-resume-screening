package com.screenly.ai.service;

import com.screenly.ai.dto.SkillEvidenceDto;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** Chỉ giữ đoạn trích bằng chứng thật sự có trong CV (G19). */
class SkillEvidenceVerifierTest {

    private static final String CV = """
            KINH NGHIỆM
            Acme Corp – Backend Developer (2021 - 2024)
            • Built REST APIs with   Spring Boot and deployed them using Docker Compose.
            • Designed the company’s MySQL schema.
            KỸ NĂNG: Java, Spring Boot, Docker, Git
            """;

    @Test
    void verbatimQuotes_AreKept_EvenWithDifferentSpacingCaseAndQuoteMarks() {
        List<SkillEvidenceDto> result = SkillEvidenceVerifier.verify(List.of(
                new SkillEvidenceDto("Spring Boot", "built REST APIs with Spring Boot", "WORK"),
                new SkillEvidenceDto("MySQL", "Designed the company's MySQL schema.", "WORK"),
                new SkillEvidenceDto("Java", "KỸ NĂNG: Java, Spring Boot", "SKILLS")), CV);

        assertThat(result).extracting(SkillEvidenceDto::skill).containsExactly("Spring Boot", "MySQL", "Java");
    }

    @Test
    void paraphrasedOrInventedQuotes_AreDropped() {
        List<SkillEvidenceDto> result = SkillEvidenceVerifier.verify(List.of(
                new SkillEvidenceDto("Docker", "Containerized all services with Docker", "WORK"),   // diễn đạt lại
                new SkillEvidenceDto("Kubernetes", "Managed Kubernetes clusters", "WORK"),          // bịa hoàn toàn
                new SkillEvidenceDto("Docker", "deployed them using Docker Compose", "WORK")), CV);

        assertThat(result).singleElement().satisfies(e -> {
            assertThat(e.skill()).isEqualTo("Docker");
            assertThat(e.quote()).isEqualTo("deployed them using Docker Compose");
        });
    }

    @Test
    void limits_PerSkill_LengthAndUnknownSource() {
        String longQuote = "x".repeat(SkillEvidenceVerifier.MAX_QUOTE_CHARS + 1);
        List<SkillEvidenceDto> result = SkillEvidenceVerifier.verify(List.of(
                new SkillEvidenceDto("Docker", "Docker Compose", "WORK"),
                new SkillEvidenceDto("Docker", "Docker, Git", "SKILLS"),
                new SkillEvidenceDto("Docker", "using Docker", "PROJECT"),     // vượt quá 2 bằng chứng / skill
                new SkillEvidenceDto("Git", longQuote, "SKILLS"),              // quá dài
                new SkillEvidenceDto("Git", "Docker, Git", "somewhere")), CV); // nguồn lạ -> OTHER

        assertThat(result).extracting(SkillEvidenceDto::quote)
                .containsExactly("Docker Compose", "Docker, Git", "Docker, Git");
        assertThat(result.get(2).source()).isEqualTo("OTHER");
    }

    @Test
    void nullOrEmptyInput_ReturnsEmpty() {
        assertThat(SkillEvidenceVerifier.verify(null, CV)).isEmpty();
        assertThat(SkillEvidenceVerifier.verify(List.of(new SkillEvidenceDto("Java", "Java", "SKILLS")), " ")).isEmpty();
    }
}
