package com.screenly.matching.dto.response;

import com.screenly.ai.dto.MatchExplanationDto;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Complete match result response with deterministic scores and AI explanation")
public class MatchResponse {

    @Schema(description = "Match result ID", example = "1")
    private Long id;

    @Schema(description = "Resume ID", example = "1")
    private Long resumeId;

    @Schema(description = "Original filename of the candidate resume", example = "john_doe_cv.pdf")
    private String resumeFilename;

    @Schema(description = "Job Description ID", example = "1")
    private Long jdId;

    @Schema(description = "Title of the Job Description", example = "Senior Java Developer")
    private String jdTitle;

    @Schema(description = "Overall final match score (0-100)", example = "85")
    private Integer score;

    @Schema(description = "4-component score breakdown")
    private ScoreBreakdown breakdown;

    @Schema(description = "AI-generated explanation with summary and recommendations")
    private MatchExplanationDto explanation;

    @Schema(description = "List of skills that fully matched", example = "[\"Java\", \"Spring Boot\"]")
    private List<String> matchedSkills;

    @Schema(description = "List of partially matched skills with candidate equivalents")
    private List<PartialMatch> partialSkills;

    @Schema(description = "List of required skills missing from candidate profile", example = "[\"Kubernetes\"]")
    private List<String> missingSkills;

    @Schema(description = "Normalized weights applied after renormalization")
    private Map<String, Double> weightsUsed;

    @Schema(description = "Evidence from the resume per matched / partially matched JD skill (display only)")
    private Map<String, SkillEvidenceView> skillEvidence;

    @Schema(description = "Skills the candidate self-declared (claimed). They do NOT change the official score",
            example = "[\"Docker\"]")
    private List<String> claimedSkills;

    @Schema(description = "Score if the claimed skills are counted; null when nothing is claimed. Official score stays in 'score'",
            example = "78")
    private Integer scoreWithClaims;

    @Schema(description = "Version of the scoring formula used", example = "v1")
    private String formulaVersion;

    @Schema(description = "Creation timestamp")
    private Instant createdAt;

    @Schema(description = "Last update timestamp")
    private Instant updatedAt;
}
