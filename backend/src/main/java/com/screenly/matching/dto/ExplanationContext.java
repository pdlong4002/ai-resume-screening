package com.screenly.matching.dto;

import com.screenly.matching.dto.response.SkillEvidenceView;
import com.screenly.matching.dto.response.SkillImpact;

import java.util.List;
import java.util.Map;

/**
 * Dữ liệu bổ sung cho lời giải thích AI (A7, G24), đều do code tính:
 *
 * @param evidence       bằng chứng + độ mạnh của từng skill khớp (key = tên skill JD)
 * @param missingImpacts các skill chưa khớp, sắp theo mức tăng điểm giảm dần
 */
public record ExplanationContext(Map<String, SkillEvidenceView> evidence, List<SkillImpact> missingImpacts) {

    public static ExplanationContext empty() {
        return new ExplanationContext(Map.of(), List.of());
    }
}
