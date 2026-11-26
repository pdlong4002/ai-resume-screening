package com.screenly.matching.service;

import com.screenly.matching.dto.response.SkillImpact;
import com.screenly.matching.dto.response.SkillEvidenceView;
import com.screenly.matching.dto.ExplanationContext;
import com.screenly.ai.client.LlmClient;
import com.screenly.ai.dto.MatchExplanationDto;
import com.screenly.ai.prompt.PromptTemplates;
import com.screenly.matching.dto.response.PartialMatch;
import com.screenly.matching.dto.response.ScoreBreakdown;
import com.screenly.matching.dto.response.ScoringResult;
import com.screenly.skill.entity.Skill;
import com.screenly.skill.entity.SkillAlias;
import com.screenly.skill.repository.SkillAliasRepository;
import com.screenly.skill.repository.SkillRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.*;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class MatchExplanationServiceImpl implements MatchExplanationService {

    private final LlmClient llmClient;
    private final SkillRepository skillRepository;
    private final SkillAliasRepository skillAliasRepository;

    @Override
    public MatchExplanationDto generateExplanation(String jobTitle, ScoringResult scoringResult,
                                                   ExplanationContext context) {
        if (scoringResult == null) {
            return generateFallbackExplanation(null);
        }

        // 1. Prepare allowed skills set (lowercased canonical names and partial equivalents)
        Set<String> allowedSkills = extractAllowedSkills(scoringResult);

        // 2. Prepare user prompt with deterministic calculations
        String breakdownSummary = formatBreakdown(scoringResult.getBreakdown());
        String matchedStr = String.join(", ", scoringResult.getMatched());
        String partialStr = scoringResult.getPartial().stream()
                .map(p -> p.getJd() + " (Candidate has: " + p.getCandidateHas() + ")")
                .collect(Collectors.joining(", "));
        String missingStr = String.join(", ", scoringResult.getMissing());

        ExplanationContext ctx = context != null ? context : ExplanationContext.empty();
        String userPrompt = PromptTemplates.buildMatchExplanationUserPrompt(
                jobTitle,
                scoringResult.getScore(),
                breakdownSummary,
                matchedStr,
                partialStr,
                missingStr,
                "English",
                formatEvidence(ctx.evidence()),
                formatMissingByImpact(ctx.missingImpacts())
        );

        MatchExplanationDto rawDto = null;
        try {
            rawDto = llmClient.explainJson(
                    PromptTemplates.MATCH_EXPLANATION_SYSTEM_PROMPT,
                    userPrompt,
                    MatchExplanationDto.class
            );
        } catch (Exception e) {
            log.warn("Failed to generate match explanation with LLM: {}. Falling back to deterministic template.", e.getMessage());
        }

        // 3. Apply Anti-Hallucination Guardrail
        return sanitizeAndGuardrail(rawDto, scoringResult, allowedSkills);
    }

    /**
     * Extracts all allowed skill tokens that may legitimately be mentioned by the LLM.
     */
    Set<String> extractAllowedSkills(ScoringResult scoringResult) {
        Set<String> allowed = new HashSet<>();
        if (scoringResult.getMatched() != null) {
            scoringResult.getMatched().forEach(s -> allowed.add(s.toLowerCase().trim()));
        }
        if (scoringResult.getPartial() != null) {
            for (PartialMatch pm : scoringResult.getPartial()) {
                if (StringUtils.hasText(pm.getJd())) allowed.add(pm.getJd().toLowerCase().trim());
                if (StringUtils.hasText(pm.getCandidateHas())) allowed.add(pm.getCandidateHas().toLowerCase().trim());
            }
        }
        if (scoringResult.getMissing() != null) {
            scoringResult.getMissing().forEach(s -> allowed.add(s.toLowerCase().trim()));
        }
        return allowed;
    }

    /**
     * Inspects LLM generated summary and suggestions against the known skill dictionary.
     * Drops hallucinated suggestions and sentences, falling back to deterministic templates if needed.
     */
    MatchExplanationDto sanitizeAndGuardrail(
            MatchExplanationDto rawDto,
            ScoringResult scoringResult,
            Set<String> allowedSkills
    ) {
        if (rawDto == null || !StringUtils.hasText(rawDto.summary())) {
            return generateFallbackExplanation(scoringResult);
        }

        List<String> knownDictionarySkills = getKnownSkillsDictionary();

        // 1. Guardrail Summary
        String sanitizedSummary = guardrailSummary(rawDto.summary(), allowedSkills, knownDictionarySkills, scoringResult);

        // 2. Guardrail Suggestions
        List<String> sanitizedSuggestions = guardrailSuggestions(rawDto.suggestions(), allowedSkills, knownDictionarySkills, scoringResult);

        return new MatchExplanationDto(sanitizedSummary, sanitizedSuggestions);
    }

    private String guardrailSummary(
            String summary,
            Set<String> allowedSkills,
            List<String> knownDictionarySkills,
            ScoringResult scoringResult
    ) {
        if (!StringUtils.hasText(summary)) {
            return generateDefaultSummary(scoringResult);
        }

        // Split summary into sentences
        String[] sentences = summary.split("(?<=[.!?])\\s+");
        List<String> validSentences = new ArrayList<>();

        for (String sentence : sentences) {
            String trimmed = sentence.trim();
            if (trimmed.isEmpty()) continue;

            String hallucinatedSkill = findHallucinatedSkillInText(trimmed, allowedSkills, knownDictionarySkills);
            if (hallucinatedSkill != null) {
                log.warn("Guardrail dropped sentence from summary due to unpermitted skill '{}': '{}'", hallucinatedSkill, trimmed);
            } else {
                validSentences.add(trimmed);
            }
        }

        if (validSentences.isEmpty()) {
            log.info("All summary sentences contained unpermitted skills. Reverting to deterministic default summary.");
            return generateDefaultSummary(scoringResult);
        }

        String joined = String.join(" ", validSentences).trim();
        if (joined.length() < 25) {
            return generateDefaultSummary(scoringResult);
        }

        return joined;
    }

    private List<String> guardrailSuggestions(
            List<String> rawSuggestions,
            Set<String> allowedSkills,
            List<String> knownDictionarySkills,
            ScoringResult scoringResult
    ) {
        List<String> validSuggestions = new ArrayList<>();

        if (rawSuggestions != null) {
            for (String suggestion : rawSuggestions) {
                if (!StringUtils.hasText(suggestion)) continue;
                String trimmed = suggestion.trim();

                String hallucinatedSkill = findHallucinatedSkillInText(trimmed, allowedSkills, knownDictionarySkills);
                if (hallucinatedSkill != null) {
                    log.warn("Guardrail dropped suggestion due to unpermitted skill '{}': '{}'", hallucinatedSkill, trimmed);
                } else {
                    validSuggestions.add(trimmed);
                }
            }
        }

        if (validSuggestions.isEmpty()) {
            return generateFallbackSuggestions(scoringResult);
        }

        return validSuggestions;
    }

    /**
     * Checks if text contains any skill from the known skills dictionary that is NOT in the allowed set.
     * Returns the name of the unpermitted skill if found, or null if all mentioned skills are allowed.
     */
    static String findHallucinatedSkillInText(
            String text,
            Set<String> allowedSkills,
            List<String> knownDictionarySkills
    ) {
        if (!StringUtils.hasText(text)) return null;

        for (String skillName : knownDictionarySkills) {
            if (allowedSkills.contains(skillName.toLowerCase())) {
                continue; // Permitted skill
            }

            // Check if unpermitted skill is mentioned as a standalone word / term
            Pattern pattern = Pattern.compile(
                    "(?i)(?:^|[^a-zA-Z0-9+#.-])" + Pattern.quote(skillName) + "(?:$|[^a-zA-Z0-9+#.-])"
            );

            if (pattern.matcher(text).find()) {
                return skillName;
            }
        }

        return null;
    }

    /**
     * Returns all known skills from database sorted by name length descending
     * so that multi-word skills (e.g. "Spring Boot") are matched before single words ("Spring").
     */
    List<String> getKnownSkillsDictionary() {
        return loadSkillDictionary(skillRepository, skillAliasRepository);
    }

    /** Tên chuẩn + alias của mọi skill, dài trước ngắn (dùng chung với guardrail viết lại CV, N2). */
    static List<String> loadSkillDictionary(SkillRepository skillRepository, SkillAliasRepository skillAliasRepository) {
        try {
            Set<String> dictionary = new HashSet<>();
            List<Skill> skills = skillRepository.findAll();
            for (Skill s : skills) {
                if (StringUtils.hasText(s.getCanonicalName())) {
                    dictionary.add(s.getCanonicalName().trim());
                }
            }

            List<SkillAlias> aliases = skillAliasRepository.findAll();
            for (SkillAlias a : aliases) {
                if (StringUtils.hasText(a.getAlias())) {
                    dictionary.add(a.getAlias().trim());
                }
            }

            List<String> sorted = new ArrayList<>(dictionary);
            sorted.sort((a, b) -> Integer.compare(b.length(), a.length()));
            return sorted;
        } catch (Exception e) {
            log.warn("Failed to load skills dictionary for guardrail: {}. Using basic guardrail.", e.getMessage());
            return Collections.emptyList();
        }
    }

    /**
     * Generates a completely deterministic, hallucination-free summary.
     */
    public String generateDefaultSummary(ScoringResult scoringResult) {
        if (scoringResult == null) {
            return "No matching evaluation available for this application.";
        }

        int score = scoringResult.getScore();
        List<String> matched = scoringResult.getMatched() != null ? scoringResult.getMatched() : Collections.emptyList();
        List<String> missing = scoringResult.getMissing() != null ? scoringResult.getMissing() : Collections.emptyList();

        StringBuilder sb = new StringBuilder();
        if (score >= 80) {
            sb.append(String.format("Candidate is an outstanding match for this position with an overall score of %d%%.", score));
        } else if (score >= 60) {
            sb.append(String.format("Candidate demonstrates strong potential for this role with an overall score of %d%%.", score));
        } else if (score >= 40) {
            sb.append(String.format("Candidate meets fundamental requirements with an overall score of %d%%.", score));
        } else {
            sb.append(String.format("Candidate shows partial alignment with the role, achieving an overall score of %d%%.", score));
        }

        if (!matched.isEmpty()) {
            sb.append(" Key core competencies demonstrated include ").append(String.join(", ", matched)).append(".");
        }
        if (!missing.isEmpty()) {
            sb.append(" Areas requiring further development or project evidence include ").append(String.join(", ", missing)).append(".");
        }

        return sb.toString();
    }

    /**
     * Generates completely deterministic, actionable fallback suggestions.
     */
    public List<String> generateFallbackSuggestions(ScoringResult scoringResult) {
        if (scoringResult == null) {
            return List.of("Review job criteria and align your technical portfolio accordingly.");
        }

        List<String> suggestions = new ArrayList<>();

        if (scoringResult.getMissing() != null) {
            for (String missingSkill : scoringResult.getMissing()) {
                suggestions.add(String.format("Gain practical project experience with %s to meet core requirements.", missingSkill));
                if (suggestions.size() >= 3) break;
            }
        }

        if (scoringResult.getPartial() != null) {
            for (PartialMatch pm : scoringResult.getPartial()) {
                suggestions.add(String.format("Highlight the transferability of your %s expertise to bridge the gap with %s.",
                        pm.getCandidateHas(), pm.getJd()));
                if (suggestions.size() >= 4) break;
            }
        }

        if (suggestions.isEmpty()) {
            suggestions.add("Include quantifiable business outcomes and system metrics in your work experience bullet points.");
            suggestions.add("Elaborate on architecture decisions and complex problem-solving in your project descriptions.");
        }

        return suggestions;
    }

    public MatchExplanationDto generateFallbackExplanation(ScoringResult scoringResult) {
        return new MatchExplanationDto(
                generateDefaultSummary(scoringResult),
                generateFallbackSuggestions(scoringResult)
        );
    }

    private String formatBreakdown(ScoreBreakdown breakdown) {
        if (breakdown == null) return "N/A";
        return String.format("Skill=%s, Semantic=%s, Experience=%s, Education=%s",
                breakdown.getSkill() != null ? breakdown.getSkill() : "N/A",
                breakdown.getSemantic() != null ? breakdown.getSemantic() : "N/A",
                breakdown.getExperience() != null ? breakdown.getExperience() : "N/A",
                breakdown.getEducation() != null ? breakdown.getEducation() : "N/A");
    }

    /**
     * "Java [WORK]: built REST APIs with Java..." mỗi dòng một skill (G24). Đoạn trích lấy từ CV nên
     * PromptTemplates sẽ bọc toàn bộ khối này như dữ liệu không tin cậy.
     */
    static String formatEvidence(Map<String, SkillEvidenceView> evidence) {
        if (evidence == null || evidence.isEmpty()) {
            return "";
        }
        StringBuilder sb = new StringBuilder();
        evidence.forEach((skill, view) -> {
            sb.append("- ").append(skill).append(" [").append(view.getStrength()).append(']');
            if (view.getVia() != null) {
                sb.append(" (via ").append(view.getVia()).append(')');
            }
            if (view.getQuotes() != null && !view.getQuotes().isEmpty()) {
                sb.append(": \"").append(view.getQuotes().get(0)).append('"');
            }
            sb.append('\n');
        });
        return sb.toString();
    }

    /** "Docker (REQUIRED), Redis (PREFERRED)" theo thứ tự ảnh hưởng tới điểm; cố ý không ghi số điểm. */
    static String formatMissingByImpact(List<SkillImpact> impacts) {
        if (impacts == null || impacts.isEmpty()) {
            return "";
        }
        return impacts.stream()
                .filter(i -> i.getGain() != null && i.getGain() > 0)
                .map(i -> i.getSkill() + " (" + i.getRequirement() + ")")
                .collect(Collectors.joining(", "));
    }
}
