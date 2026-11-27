package com.screenly.matching.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.screenly.jd.service.JdLookupService;
import com.screenly.ai.client.LlmClient;
import com.screenly.ai.dto.CvRewriteDto;
import com.screenly.ai.dto.ExperienceDto;
import com.screenly.ai.dto.ProjectDto;
import com.screenly.ai.dto.ResumeStructuredData;
import com.screenly.ai.prompt.PromptTemplates;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.common.utils.FindAuthenticatedUser;
import com.screenly.jd.entity.JobDescription;
import com.screenly.matching.dto.response.CvRewriteResponse;
import com.screenly.matching.dto.response.PartialMatch;
import com.screenly.matching.dto.response.ScoringResult;
import com.screenly.matching.entity.MatchResult;
import com.screenly.matching.repository.MatchResultRepository;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.service.ResumeLookupService;

import com.screenly.skill.service.SkillService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * N2 (G76): gợi ý viết lại dòng mô tả trong CV theo một JD.
 * <p>
 * Skill khớp / thiếu lấy từ {@link ScoringEngine} (không gọi embedding, điểm không đổi). LLM chỉ viết lại câu; guardrail
 * loại mọi bản viết lại nhắc skill ứng viên chưa có (kể cả skill thiếu của JD) hoặc thêm con số không có trong câu gốc.
 * Không chạy trong transaction (gọi LLM) và không log nội dung CV.
 * shortcut: không lưu / cache kết quả, mỗi lần bấm là một lần gọi Gemini (có rate limit); lưu lại nếu người dùng hay mở lại.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class CvRewriteServiceImpl implements CvRewriteService {

    static final int MAX_LINES = 8;
    private static final int MIN_LINE_LENGTH = 15;
    private static final int MAX_LINE_LENGTH = 400;
    private static final Pattern LINE_SPLIT = Pattern.compile("\\r?\\n|\\s*[•▪●◦]\\s*|(?<=[.;])\\s+(?=[-*]\\s)");
    private static final Pattern NUMBER = Pattern.compile("\\d+(?:[.,]\\d+)?");

    private final MatchResultRepository matchResultRepository;
    private final ResumeLookupService resumeLookupService;
    private final JdLookupService jdLookupService;
    private final MatchScoringInputLoader scoringInputLoader;
    private final ScoringEngine scoringEngine;
    private final MatchAccessPolicy accessPolicy;
    private final FindAuthenticatedUser securityUtils;
    private final LlmClient llmClient;
    // Từ điển skill cho guardrail (cùng cách dò theo từ với guardrail giải thích match)
    private final SkillService skillService;
    private final ObjectMapper objectMapper;

    /** Một dòng gốc trong CV và nơi nó nằm. */
    record CvLine(String section, String source, String text) {
    }

    @Override
    public CvRewriteResponse suggest(Long matchId, boolean refresh) {
        MatchResult match = matchResultRepository.findById(matchId)
                .orElseThrow(() -> new AppException(ErrorCode.MATCH_NOT_FOUND, "Match result not found with id: " + matchId));
        Resume resume = resumeLookupService.findById(match.getResumeId())
                .orElseThrow(() -> new AppException(ErrorCode.RESUME_NOT_FOUND, "Resume not found with id: " + match.getResumeId()));
        JobDescription jd = jdLookupService.findById(match.getJdId())
                .orElseThrow(() -> new AppException(ErrorCode.JD_NOT_FOUND, "Job description not found with id: " + match.getJdId()));
        accessPolicy.assertResumeOwnerOrAdmin(securityUtils.getAuthenticatedUser(), resume, jd, "rewrite this resume");

        // N23: đã có bản lưu thì trả lại, không gọi AI (trừ khi người dùng bấm "Thử lại")
        if (!refresh && StringUtils.hasText(match.getRewriteSuggestions())) {
            try {
                CvRewriteResponse stored = objectMapper.readValue(match.getRewriteSuggestions(), CvRewriteResponse.class);
                return new CvRewriteResponse(stored.suggestions(), stored.missingSkills(), true);
            } catch (Exception e) {
                log.warn("Stored CV rewrite of match {} is unreadable, generating again", matchId);
            }
        }

        ScoringResult scoring = scoringEngine.calculateScore(scoringInputLoader.load(resume, jd, null));
        List<String> missing = scoring.getMissing() != null ? scoring.getMissing() : List.of();
        List<String> has = candidateSkills(scoring);

        List<CvLine> lines = extractLines(readParsed(resume));
        if (lines.isEmpty()) {
            return new CvRewriteResponse(List.of(), missing, false);
        }

        CvRewriteDto raw = null;
        try {
            raw = llmClient.explainJson(PromptTemplates.CV_REWRITE_SYSTEM_PROMPT,
                    PromptTemplates.buildCvRewriteUserPrompt(jd.getTitle(), String.join(", ", has),
                            String.join(", ", missing), numbered(lines)),
                    CvRewriteDto.class);
        } catch (AppException e) {
            if (e.getErrorCode() == ErrorCode.AI_QUOTA_EXHAUSTED) {
                throw e; // N22: báo người dùng là hết lượt, không phải "không có gợi ý"
            }
            log.warn("CV rewrite LLM call failed for match {}: {}", matchId, e.getErrorCode());
        } catch (Exception e) {
            log.warn("CV rewrite LLM call failed for match {}: {}", matchId, e.getClass().getSimpleName());
        }

        List<CvRewriteResponse.Suggestion> kept = guard(raw, lines, has, skillService.getSkillDictionary());
        log.info("CV rewrite for match {}: {} line(s) sent, {} suggestion(s) kept", matchId, lines.size(), kept.size());
        CvRewriteResponse response = new CvRewriteResponse(kept, missing, false);
        if (raw != null) {
            // Chỉ lưu khi AI trả lời được (AI lỗi thì lần sau thử lại); không trong transaction, chỉ một lệnh lưu
            try {
                match.setRewriteSuggestions(objectMapper.writeValueAsString(response));
                matchResultRepository.save(match);
            } catch (Exception e) {
                log.warn("Could not store CV rewrite of match {}", matchId);
            }
        }
        return response;
    }

    /** Skill ứng viên đã có theo engine: matched + phần ứng viên có của partial (không lấy skill JD của partial). */
    private static List<String> candidateSkills(ScoringResult scoring) {
        List<String> has = new ArrayList<>(scoring.getMatched() != null ? scoring.getMatched() : List.of());
        if (scoring.getPartial() != null) {
            for (PartialMatch p : scoring.getPartial()) {
                if (StringUtils.hasText(p.getCandidateHas())) {
                    has.add(p.getCandidateHas());
                }
            }
        }
        return has;
    }

    private ResumeStructuredData readParsed(Resume resume) {
        if (!StringUtils.hasText(resume.getParsedJson())) {
            return null;
        }
        try {
            String json = resume.getParsedJson().trim();
            if (json.startsWith("\"")) {
                json = objectMapper.readValue(json, String.class);
            }
            return objectMapper.readValue(json, ResumeStructuredData.class);
        } catch (Exception e) {
            log.warn("Failed to read parsed data of resume {}", resume.getId());
            return null;
        }
    }

    /** Tách mô tả kinh nghiệm rồi dự án thành từng dòng; tối đa {@link #MAX_LINES} dòng để giới hạn chi phí gọi AI. */
    static List<CvLine> extractLines(ResumeStructuredData data) {
        List<CvLine> lines = new ArrayList<>();
        if (data == null) {
            return lines;
        }
        if (data.experience() != null) {
            for (ExperienceDto e : data.experience()) {
                String source = joinNonBlank(e.title(), e.company(), " @ ");
                addLines(lines, "EXPERIENCE", source, e.description());
            }
        }
        if (data.projects() != null) {
            for (ProjectDto p : data.projects()) {
                addLines(lines, "PROJECT", p.name(), p.description());
            }
        }
        return lines.size() > MAX_LINES ? new ArrayList<>(lines.subList(0, MAX_LINES)) : lines;
    }

    private static void addLines(List<CvLine> lines, String section, String source, String description) {
        if (!StringUtils.hasText(description)) {
            return;
        }
        for (String part : LINE_SPLIT.split(description)) {
            String text = part.replaceFirst("^[-*–\\s]+", "").trim();
            if (text.length() >= MIN_LINE_LENGTH && text.length() <= MAX_LINE_LENGTH) {
                lines.add(new CvLine(section, source, text));
            }
        }
    }

    private static String joinNonBlank(String a, String b, String sep) {
        if (StringUtils.hasText(a) && StringUtils.hasText(b)) {
            return a.trim() + sep + b.trim();
        }
        return StringUtils.hasText(a) ? a.trim() : (StringUtils.hasText(b) ? b.trim() : null);
    }

    private static String numbered(List<CvLine> lines) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < lines.size(); i++) {
            sb.append(i + 1).append(". ").append(lines.get(i).text()).append('\n');
        }
        return sb.toString();
    }

    /** Giữ bản viết lại hợp lệ: đúng dòng, khác câu gốc, không skill mới ngoài skill ứng viên có, không con số mới. */
    static List<CvRewriteResponse.Suggestion> guard(CvRewriteDto raw, List<CvLine> lines, List<String> has, List<String> dictionary) {
        List<CvRewriteResponse.Suggestion> kept = new ArrayList<>();
        if (raw == null || raw.rewrites() == null) {
            return kept;
        }
        Set<String> allowedBase = new HashSet<>();
        has.forEach(s -> allowedBase.add(s.toLowerCase(Locale.ROOT).trim()));
        Set<Integer> used = new HashSet<>();

        for (CvRewriteDto.Item item : raw.rewrites()) {
            if (item == null || item.index() == null || !StringUtils.hasText(item.rewritten())) {
                continue;
            }
            int idx = item.index() - 1;
            if (idx < 0 || idx >= lines.size() || !used.add(idx)) {
                continue;
            }
            CvLine line = lines.get(idx);
            String rewritten = item.rewritten().trim();
            if (rewritten.length() > MAX_LINE_LENGTH || normalize(rewritten).equals(normalize(line.text()))
                    || !onlyKnownSkills(rewritten, line.text(), allowedBase, dictionary)
                    || !onlyOriginalNumbers(rewritten, line.text())) {
                continue;
            }
            kept.add(new CvRewriteResponse.Suggestion(line.section(), line.source(), line.text(), rewritten));
        }
        return kept;
    }

    /** Mọi skill trong từ điển mà bản viết lại nhắc tới phải là skill ứng viên có, hoặc đã có sẵn trong câu gốc. */
    static boolean onlyKnownSkills(String rewritten, String original, Set<String> allowedBase, List<String> dictionary) {
        Set<String> allowed = new HashSet<>(allowedBase);
        String skill;
        while ((skill = MatchExplanationServiceImpl.findHallucinatedSkillInText(rewritten, allowed, dictionary)) != null) {
            if (MatchExplanationServiceImpl.findHallucinatedSkillInText(original, Set.of(), List.of(skill)) == null) {
                return false;
            }
            allowed.add(skill.toLowerCase(Locale.ROOT));
        }
        return true;
    }

    static boolean onlyOriginalNumbers(String rewritten, String original) {
        Set<String> inOriginal = new HashSet<>();
        Matcher m = NUMBER.matcher(original);
        while (m.find()) {
            inOriginal.add(m.group());
        }
        Matcher r = NUMBER.matcher(rewritten);
        while (r.find()) {
            if (!inOriginal.contains(r.group())) {
                return false;
            }
        }
        return true;
    }

    private static String normalize(String s) {
        return s.toLowerCase(Locale.ROOT).replaceAll("[\\s.]+", " ").trim();
    }
}
