package com.screenly.screening.service;

import com.screenly.ai.dto.EducationDto;
import com.screenly.ai.dto.ExperienceDto;
import com.screenly.ai.dto.ResumeStructuredData;
import com.screenly.ai.dto.SkillEvidenceDto;
import com.screenly.matching.dto.response.MatchBreakdownDto;
import com.screenly.matching.dto.response.SkillEvidenceView;
import com.screenly.screening.dto.response.ScreeningItemResponse;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class CandidateRedactorTest {

    private static final String NAME = "Nguyễn Thị Hoa";
    private static final String SCHOOL = "Đại học Bách Khoa Hà Nội";

    @Test
    void redact_RemovesIdentityFields_AndMasksFreeText_KeepsScoresAndSkills() {
        ResumeStructuredData parsed = new ResumeStructuredData(NAME, "hoa.nguyen@example.com",
                List.of(new EducationDto(SCHOOL, "Bachelor", "Computer Science", 2016, 2020)),
                List.of(new ExperienceDto("Acme", "Backend Developer", "2020", "2024",
                        "Hoa led the Java team, contact 0912 345 678", List.of("Java"))),
                List.of(), null, List.of(), 4.0, "BACHELOR",
                List.of(new SkillEvidenceDto("Java", "Nguyễn Thị Hoa built Java APIs", "WORK")));
        MatchBreakdownDto breakdown = MatchBreakdownDto.builder()
                .matched(List.of("Java"))
                .evidence(Map.of("Java", new SkillEvidenceView(SkillEvidenceView.Strength.WORK,
                        List.of("Studied Java at " + SCHOOL, "Mail hoa.nguyen@example.com"), null)))
                .build();
        ScreeningItemResponse item = ScreeningItemResponse.builder()
                .candidateName(NAME).candidateEmail("hoa.nguyen@example.com")
                .originalFilename("CV_Nguyen_Thi_Hoa.pdf").rawText("full CV text")
                .parsedData(parsed).breakdown(breakdown).score(82).matchedSkills(List.of("Java"))
                .summary("Hoa is a strong Java developer from " + SCHOOL + ".")
                .build();

        CandidateRedactor.redact(item);

        assertThat(item.isBlinded()).isTrue();
        assertThat(item.getCandidateName()).isNull();
        assertThat(item.getCandidateEmail()).isNull();
        assertThat(item.getOriginalFilename()).isNull();
        assertThat(item.getRawText()).isNull();
        assertThat(item.getParsedData().fullName()).isNull();
        assertThat(item.getParsedData().email()).isNull();
        assertThat(item.getParsedData().education().getFirst().school()).isNull();
        assertThat(item.getParsedData().education().getFirst().degree()).isEqualTo("Bachelor");
        assertThat(item.getParsedData().experience().getFirst().description())
                .isEqualTo("*** led the Java team, contact ***");
        assertThat(item.getParsedData().skillEvidence().getFirst().quote()).isEqualTo("*** built Java APIs");
        assertThat(item.getBreakdown().getEvidence().get("Java").getQuotes())
                .containsExactly("Studied Java at ***", "Mail ***");
        assertThat(item.getSummary()).isEqualTo("*** is a strong Java developer from ***.");

        // Điểm và skill không đổi
        assertThat(item.getScore()).isEqualTo(82);
        assertThat(item.getMatchedSkills()).containsExactly("Java");
        assertThat(item.getParsedData().totalYearsExperience()).isEqualTo(4.0);
    }

    @Test
    void maskText_MatchesWholeWordsOnly() {
        // "An" là tên, nhưng không được che chữ "An" nằm trong "Angular"
        String masked = CandidateRedactor.maskText("An built Angular apps",
                CandidateRedactor.identifiers("Le Van An", null));

        assertThat(masked).isEqualTo("*** built Angular apps");
    }
}
