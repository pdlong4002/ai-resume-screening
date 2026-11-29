package com.screenly.ai.service;

import com.screenly.ai.dto.JdStructuredData;
import com.screenly.ai.dto.ResumeStructuredData;
import com.screenly.ai.dto.SkillsDto;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.text.Normalizer;
import java.util.Locale;
import java.util.Collections;
import java.util.List;
import java.util.Set;

@Slf4j
@Component
public class StructuredDataValidator {

    private static final Set<String> VALID_EDUCATION_LEVELS = Set.of(
            "HIGH_SCHOOL", "COLLEGE", "BACHELOR", "MASTER", "PHD"
    );

    private static final Set<String> VALID_WORK_MODES = Set.of(
            "REMOTE", "HYBRID", "ONSITE"
    );

    /**
     * Xác thực và chuẩn hóa dữ liệu CV bóc tách từ LLM theo Schema 5.4.
     * Ném AppException(AI_PROCESSING_ERROR) nếu dữ liệu không đạt tiêu chuẩn cơ bản.
     */
    public ResumeStructuredData validateAndSanitize(ResumeStructuredData data) {
        if (data == null) {
            throw new AppException(ErrorCode.AI_PROCESSING_ERROR, "Parsed resume structured data is null");
        }

        SkillsDto rawSkills = data.skills();
        SkillsDto sanitizedSkills = sanitizeSkills(rawSkills);

        List<?> eduList = data.education() != null ? data.education() : Collections.emptyList();
        List<?> expList = data.experience() != null ? data.experience() : Collections.emptyList();
        List<?> projList = data.projects() != null ? data.projects() : Collections.emptyList();
        List<String> certs = data.certifications() != null ? data.certifications() : Collections.emptyList();

        boolean hasContact = StringUtils.hasText(data.fullName()) || StringUtils.hasText(data.email());
        boolean hasContent = !eduList.isEmpty() || !expList.isEmpty() || !projList.isEmpty() || hasAnySkills(sanitizedSkills);

        if (!hasContact && !hasContent) {
            log.warn("CV extraction validation failed: No contact and no career content found");
            throw new AppException(ErrorCode.AI_PROCESSING_ERROR, "Unable to extract valid professional information from resume");
        }

        double totalYears = (data.totalYearsExperience() != null && data.totalYearsExperience() >= 0)
                ? Math.round(data.totalYearsExperience() * 10.0) / 10.0 : 0.0;

        String highestEdu = normalizeEducationLevel(data.highestEducationLevel());

        return new ResumeStructuredData(
                data.fullName() != null ? data.fullName().trim() : null,
                data.email() != null ? data.email().trim().toLowerCase() : null,
                data.education() != null ? data.education() : Collections.emptyList(),
                data.experience() != null ? data.experience() : Collections.emptyList(),
                data.projects() != null ? data.projects() : Collections.emptyList(),
                sanitizedSkills,
                certs,
                totalYears,
                highestEdu,
                // Bằng chứng skill giữ nguyên ở bước này; được kiểm tra với text CV ở SkillEvidenceVerifier (G19)
                data.skillEvidence()
        );
    }

    /**
     * Xác thực và chuẩn hóa dữ liệu JD bóc tách từ LLM theo Schema 5.5.
     */
    public JdStructuredData validateAndSanitize(JdStructuredData data) {
        return validateAndSanitize(data, "Job Position");
    }

    public JdStructuredData validateAndSanitize(JdStructuredData data, String fallbackTitle) {
        if (data == null) {
            throw new AppException(ErrorCode.AI_PROCESSING_ERROR, "Parsed JD structured data is null");
        }

        String title = StringUtils.hasText(data.title()) ? data.title().trim() : fallbackTitle;
        if (!StringUtils.hasText(title)) {
            title = "Job Position";
        }

        List<String> reqSkills = data.requiredSkills() != null
                ? data.requiredSkills().stream().filter(StringUtils::hasText).map(String::trim).toList()
                : Collections.emptyList();

        List<String> prefSkills = data.preferredSkills() != null
                ? data.preferredSkills().stream().filter(StringUtils::hasText).map(String::trim).toList()
                : Collections.emptyList();

        List<String> responsibilities = data.responsibilities() != null
                ? data.responsibilities().stream().filter(StringUtils::hasText).map(String::trim).toList()
                : Collections.emptyList();

        int minYears = (data.minYears() != null && data.minYears() >= 0) ? data.minYears() : 0;

        String edu = normalizeEducationLevel(data.educationLevel());

        String workMode = data.workMode();
        if (workMode != null) {
            workMode = workMode.toUpperCase().trim();
            if (!VALID_WORK_MODES.contains(workMode)) {
                workMode = null;
            }
        }

        return new JdStructuredData(
                title,
                reqSkills,
                prefSkills,
                minYears,
                edu,
                responsibilities,
                placeholderToNull(data.location()),
                workMode
        );
    }

    /** LLM đôi khi trả chữ "null" / "N/A" thay cho null: coi như không có. */
    static String placeholderToNull(String value) {
        if (!StringUtils.hasText(value)) {
            return null;
        }
        String v = value.trim();
        return Set.of("null", "none", "n/a", "na", "unknown", "not specified", "-").contains(v.toLowerCase()) ? null : v;
    }

    private String normalizeEducationLevel(String edu) {
        if (edu == null || edu.isBlank()) return null;
        String upper = edu.toUpperCase(Locale.ROOT).trim();
        if (VALID_EDUCATION_LEVELS.contains(upper)) {
            return upper;
        }
        // A1: thêm tên tiếng Việt (so trên chữ bỏ dấu: "Cử nhân" → "CU NHAN"); xét THPT trước vì "High school diploma"
        // chứa "DIPLOMA" từng bị nhận nhầm thành COLLEGE
        String plain = Normalizer.normalize(upper, Normalizer.Form.NFD).replaceAll("\\p{M}+", "").replace('Đ', 'D');
        if (plain.contains("HIGH SCHOOL") || plain.contains("HIGH_SCHOOL") || plain.contains("THPT")
                || plain.contains("TRUNG HOC PHO THONG")) {
            return "HIGH_SCHOOL";
        }
        if (plain.contains("PHD") || plain.contains("DOCTOR") || plain.contains("TIEN SI")) {
            return "PHD";
        }
        if (plain.contains("MASTER") || plain.contains("M.SC") || plain.contains("M.S.") || plain.contains("MSC")
                || plain.contains("MBA") || plain.contains("THAC SI")) {
            return "MASTER";
        }
        if (plain.contains("BACHELOR") || plain.contains("B.SC") || plain.contains("B.S.") || plain.contains("BSC")
                || plain.contains("ENGINEER") || plain.contains("B.E.") || plain.contains("B.TECH") || plain.contains("UNDERGRADUATE")
                || plain.contains("CU NHAN") || plain.contains("KY SU") || plain.contains("DAI HOC")) {
            return "BACHELOR";
        }
        if (plain.contains("COLLEGE") || plain.contains("ASSOCIATE") || plain.contains("DIPLOMA") || plain.contains("CAO DANG")) {
            return "COLLEGE";
        }
        return null;
    }

    private SkillsDto sanitizeSkills(SkillsDto skills) {
        if (skills == null) {
            return new SkillsDto(Collections.emptyList(), Collections.emptyList(), Collections.emptyList(),
                    Collections.emptyList(), Collections.emptyList(), Collections.emptyList());
        }

        return new SkillsDto(
                cleanList(skills.languages()),
                cleanList(skills.frameworks()),
                cleanList(skills.databases()),
                cleanList(skills.cloud()),
                cleanList(skills.tools()),
                cleanList(skills.other())
        );
    }

    private List<String> cleanList(List<String> list) {
        if (list == null) return Collections.emptyList();
        return list.stream().filter(StringUtils::hasText).map(String::trim).toList();
    }

    private boolean hasAnySkills(SkillsDto skills) {
        return !skills.languages().isEmpty() || !skills.frameworks().isEmpty() ||
                !skills.databases().isEmpty() || !skills.cloud().isEmpty() ||
                !skills.tools().isEmpty() || !skills.other().isEmpty();
    }
}
