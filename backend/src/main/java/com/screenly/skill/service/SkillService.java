package com.screenly.skill.service;

import com.screenly.skill.entity.Skill;

import java.util.Collection;
import java.util.List;
import java.util.Set;
import java.util.Map;

public interface SkillService {

    /**
     * Chuẩn hóa một chuỗi skill thô về thực thể Skill chính tắc (Canonical Skill).
     * 1. Tra cứu chính xác hoặc case-insensitive trong bảng `skills`.
     * 2. Nếu không thấy, tra cứu alias trong bảng `skill_aliases`.
     * 3. Nếu vẫn không thấy (unmapped), lưu vào bảng `skills` với category 'Unmapped'
     *    và tạo alias tương ứng, đảm bảo pipeline không bị gián đoạn.
     *
     * @param rawSkill Tên kỹ năng thô (ví dụ: "spring-boot", "ReactJS", "K8s", "Docker")
     * @return Entity Skill chuẩn hóa (ví dụ: "Spring Boot", "React", "Kubernetes", "Docker")
     */
    Skill normalizeSkill(String rawSkill);

    /**
     * Chuẩn hóa danh sách các chuỗi skill thô thành danh sách các Skill chuẩn hóa duy nhất.
     *
     * @param rawSkills Danh sách skill thô
     * @return Danh sách Skill chính tắc không trùng lặp
     */
    List<Skill> normalizeSkills(Collection<String> rawSkills);

    /**
     * Kiểm tra xem 2 skill có liên quan / tương đương nhau (partial match) hay không.
     *
     * @param skillId1 ID skill thứ nhất
     * @param skillId2 ID skill thứ hai
     * @return true nếu 2 skill có quan hệ tương đương trong skill_relations
     */
    boolean areSkillsRelated(Long skillId1, Long skillId2);

    /**
     * Lấy tập hợp ID của các skill có quan hệ tương đương với skillId cho trước.
     *
     * @param skillId ID của skill gốc
     * @return Set các ID của các skill liên quan
     */
    Set<Long> getRelatedSkillIds(Long skillId);

    /**
     * F2: id của các skill đã có trong từ điển khớp với tên thô (canonical, alias, fuzzy).
     * CHỈ ĐỌC: không tạo skill mới như {@link #normalizeSkills}, nên dùng được khi tính điểm.
     */
    Set<Long> resolveSkillIds(Collection<String> rawNames);

    /** Alias (chữ thường) của các skill, theo skillId. Chỉ đọc, không tạo skill mới. */
    Map<Long, List<String>> getAliasesBySkillIds(Collection<Long> skillIds);

    /** F12b: skill theo id (chỉ đọc), cho module khác thay vì dùng thẳng SkillRepository. */
    List<Skill> findAllById(Collection<Long> ids);

    /** F12b: tên chuẩn + alias của mọi skill, dài trước ngắn (guardrail dò skill AI nhắc tới). Chỉ đọc. */
    List<String> getSkillDictionary();
}
