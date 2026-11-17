package com.screenly.ai.dto;

/**
 * Bằng chứng cho một skill trong CV (N9, G19).
 *
 * @param skill  tên skill như ghi trong CV
 * @param quote  đoạn trích NGUYÊN VĂN từ CV (sau bước kiểm tra, chắc chắn có trong raw text)
 * @param source nơi xuất hiện: WORK (kinh nghiệm làm việc), PROJECT (dự án), SKILLS (mục kỹ năng), OTHER
 */
public record SkillEvidenceDto(String skill, String quote, String source) {
}
