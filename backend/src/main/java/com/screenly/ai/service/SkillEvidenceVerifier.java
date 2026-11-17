package com.screenly.ai.service;

import com.screenly.ai.dto.SkillEvidenceDto;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Kiểm tra bằng chứng skill do LLM trả về (N9, G19): chỉ giữ đoạn trích THẬT SỰ có trong text CV.
 * <p>
 * So khớp sau khi chuẩn hóa nhẹ ở cả hai phía: chữ thường, Unicode NFC, gộp khoảng trắng / xuống dòng,
 * đổi các dấu nháy "cong" và gạch ngang dài về dạng ASCII. Không chấp nhận diễn đạt lại: đoạn trích bị LLM
 * sửa chữ, dịch hay thêm bớt từ sẽ bị loại.
 */
public final class SkillEvidenceVerifier {

    static final int MAX_QUOTE_CHARS = 200;
    static final int MIN_QUOTE_CHARS = 3;
    static final int MAX_PER_SKILL = 2;
    static final int MAX_TOTAL = 80;
    static final Set<String> SOURCES = Set.of("WORK", "PROJECT", "SKILLS", "OTHER");

    private SkillEvidenceVerifier() {
    }

    public static List<SkillEvidenceDto> verify(List<SkillEvidenceDto> evidence, String rawText) {
        if (evidence == null || evidence.isEmpty() || rawText == null || rawText.isBlank()) {
            return List.of();
        }
        String haystack = normalize(rawText);
        Map<String, Integer> perSkill = new HashMap<>();
        List<SkillEvidenceDto> verified = new ArrayList<>();

        for (SkillEvidenceDto item : evidence) {
            if (item == null || item.skill() == null || item.quote() == null || verified.size() >= MAX_TOTAL) {
                continue;
            }
            String skill = item.skill().trim();
            String quote = item.quote().strip();
            if (skill.isEmpty() || quote.length() < MIN_QUOTE_CHARS || quote.length() > MAX_QUOTE_CHARS) {
                continue;
            }
            String skillKey = skill.toLowerCase(Locale.ROOT);
            if (perSkill.getOrDefault(skillKey, 0) >= MAX_PER_SKILL) {
                continue;
            }
            if (!haystack.contains(normalize(quote))) {
                continue; // đoạn trích bịa hoặc bị sửa -> bỏ
            }
            String source = item.source() == null ? "OTHER" : item.source().trim().toUpperCase(Locale.ROOT);
            verified.add(new SkillEvidenceDto(skill, quote, SOURCES.contains(source) ? source : "OTHER"));
            perSkill.merge(skillKey, 1, Integer::sum);
        }
        return verified;
    }

    static String normalize(String text) {
        String s = Normalizer.normalize(text, Normalizer.Form.NFC).toLowerCase(Locale.ROOT);
        s = s.replace('‘', '\'').replace('’', '\'')
                .replace('“', '"').replace('”', '"')
                .replace('–', '-').replace('—', '-')
                .replace(' ', ' ');
        return s.replaceAll("\\s+", " ").trim();
    }
}
