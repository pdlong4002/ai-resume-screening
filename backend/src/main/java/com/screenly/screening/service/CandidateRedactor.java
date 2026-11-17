package com.screenly.screening.service;

import com.screenly.ai.dto.EducationDto;
import com.screenly.ai.dto.ExperienceDto;
import com.screenly.ai.dto.ProjectDto;
import com.screenly.ai.dto.ResumeStructuredData;
import com.screenly.ai.dto.SkillEvidenceDto;
import com.screenly.matching.dto.response.MatchBreakdownDto;
import com.screenly.matching.dto.response.SkillEvidenceView;
import com.screenly.screening.dto.response.ScreeningItemResponse;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * Che thông tin nhận dạng ứng viên cho sàng lọc ẩn danh (N11a, G25).
 * <ul>
 *   <li>Bỏ hẳn: tên, email, tên file (thường chứa tên), text CV gốc.</li>
 *   <li>Trong dữ liệu đã parse: bỏ tên, email, tên trường.</li>
 *   <li>Trong văn bản tự do (đoạn trích bằng chứng, summary): thay tên, email, số điện thoại, tên trường bằng {@link #MASK}.</li>
 * </ul>
 * Điểm, breakdown và tên skill giữ nguyên: ẩn danh không làm đổi thứ hạng.
 */
final class CandidateRedactor {

    static final String MASK = "***";

    private static final Pattern EMAIL = Pattern.compile("[\\w.+-]+@[\\w-]+(\\.[\\w-]+)+");
    /** Số điện thoại: 9+ chữ số, cho phép +, khoảng trắng, chấm, gạch, ngoặc ở giữa. */
    private static final Pattern PHONE = Pattern.compile("\\+?\\d[\\d\\s().-]{7,}\\d");
    /** Phần tên ngắn hơn mức này (ví dụ "A" trong "Nguyễn Văn A") không che từng phần, tránh che nhầm chữ thường. */
    private static final int MIN_NAME_PART = 2;

    private CandidateRedactor() {
    }

    static void redact(ScreeningItemResponse item) {
        List<Pattern> identifiers = identifiers(item.getCandidateName(), item.getParsedData());

        item.setBlinded(true);
        item.setCandidateName(null);
        item.setCandidateEmail(null);
        item.setOriginalFilename(null);
        item.setRawText(null);
        item.setParsedData(redactParsed(item.getParsedData(), identifiers));
        item.setSummary(maskText(item.getSummary(), identifiers));
        redactBreakdown(item.getBreakdown(), identifiers);
    }

    static String maskText(String text, List<Pattern> identifiers) {
        if (!StringUtils.hasText(text)) {
            return text;
        }
        String masked = EMAIL.matcher(text).replaceAll(MASK);
        masked = PHONE.matcher(masked).replaceAll(MASK);
        for (Pattern identifier : identifiers) {
            masked = identifier.matcher(masked).replaceAll(MASK);
        }
        return masked;
    }

    /** Tên đầy đủ, từng phần của tên, và tên trường; khớp nguyên từ, không phân biệt hoa thường. */
    static List<Pattern> identifiers(String candidateName, ResumeStructuredData data) {
        List<String> terms = new ArrayList<>();
        String fullName = StringUtils.hasText(candidateName) ? candidateName
                : data != null ? data.fullName() : null;
        if (StringUtils.hasText(fullName)) {
            terms.add(fullName.trim());
            for (String part : fullName.trim().split("\\s+")) {
                if (part.length() >= MIN_NAME_PART) {
                    terms.add(part);
                }
            }
        }
        if (data != null && data.education() != null) {
            for (EducationDto edu : data.education()) {
                if (edu != null && StringUtils.hasText(edu.school())) {
                    terms.add(edu.school().trim());
                }
            }
        }
        // Cụm dài trước: che cả tên trường trước khi che từng phần tên bên trong nó
        terms.sort((a, b) -> Integer.compare(b.length(), a.length()));
        List<Pattern> patterns = new ArrayList<>(terms.size());
        for (String term : terms) {
            patterns.add(Pattern.compile("(?<![\\p{L}\\p{N}])" + Pattern.quote(term) + "(?![\\p{L}\\p{N}])",
                    Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE));
        }
        return patterns;
    }

    private static ResumeStructuredData redactParsed(ResumeStructuredData data, List<Pattern> identifiers) {
        if (data == null) {
            return null;
        }
        List<EducationDto> education = data.education() == null ? null : data.education().stream()
                .map(e -> e == null ? null : new EducationDto(null, e.degree(), e.major(), e.startYear(), e.endYear()))
                .toList();
        List<ExperienceDto> experience = data.experience() == null ? null : data.experience().stream()
                .map(e -> e == null ? null : new ExperienceDto(e.company(), e.title(), e.startDate(), e.endDate(),
                        maskText(e.description(), identifiers), e.technologies()))
                .toList();
        List<ProjectDto> projects = data.projects() == null ? null : data.projects().stream()
                .map(p -> p == null ? null : new ProjectDto(p.name(), maskText(p.description(), identifiers), p.technologies()))
                .toList();
        List<SkillEvidenceDto> evidence = data.skillEvidence() == null ? null : data.skillEvidence().stream()
                .map(e -> e == null ? null : new SkillEvidenceDto(e.skill(), maskText(e.quote(), identifiers), e.source()))
                .toList();
        return new ResumeStructuredData(null, null, education, experience, projects, data.skills(),
                data.certifications(), data.totalYearsExperience(), data.highestEducationLevel(), evidence);
    }

    private static void redactBreakdown(MatchBreakdownDto breakdown, List<Pattern> identifiers) {
        if (breakdown == null || breakdown.getEvidence() == null) {
            return;
        }
        Map<String, SkillEvidenceView> masked = new LinkedHashMap<>();
        breakdown.getEvidence().forEach((skill, view) -> {
            if (view == null) {
                masked.put(skill, null);
                return;
            }
            List<String> quotes = view.getQuotes() == null ? null
                    : view.getQuotes().stream().map(q -> maskText(q, identifiers)).toList();
            masked.put(skill, new SkillEvidenceView(view.getStrength(), quotes, view.getVia()));
        });
        breakdown.setEvidence(masked);
    }
}
