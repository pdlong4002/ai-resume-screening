package com.screenly.matching.service;

import com.screenly.jd.entity.JdSkill;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.enums.SkillRequirementType;
import com.screenly.jd.repository.JdSkillRepository;
import com.screenly.matching.dto.ScoringInput;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.entity.ResumeSkill;
import com.screenly.resume.repository.ResumeSkillRepository;
import com.screenly.skill.entity.Skill;
import com.screenly.skill.repository.SkillRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Collections;
import java.util.List;

/**
 * Nạp dữ liệu cần cho ScoringEngine từ một cặp (CV, JD): skill đã chuẩn hóa của CV,
 * skill bắt buộc / ưu tiên của JD. Dùng chung cho matching thật và mô phỏng What-If (N1),
 * để hai bên luôn tính trên cùng một dữ liệu.
 */
@Component
@RequiredArgsConstructor
public class MatchScoringInputLoader {

    private final ResumeSkillRepository resumeSkillRepository;
    private final JdSkillRepository jdSkillRepository;
    private final SkillRepository skillRepository;
    private final ScoringEngine scoringEngine;

    public ScoringInput load(Resume resume, JobDescription jd, Double rawSemanticScore) {
        List<Long> candidateSkillIds = resumeSkillRepository.findByResumeId(resume.getId()).stream()
                .map(ResumeSkill::getSkillId)
                .toList();

        List<JdSkill> jdSkills = jdSkillRepository.findByJdId(jd.getId());
        List<Long> requiredIds = idsOfType(jdSkills, SkillRequirementType.REQUIRED);
        List<Long> preferredIds = idsOfType(jdSkills, SkillRequirementType.PREFERRED);

        return scoringEngine.buildInput(resume, jd, rawSemanticScore,
                findSkills(candidateSkillIds), findSkills(requiredIds), findSkills(preferredIds));
    }

    private static List<Long> idsOfType(List<JdSkill> jdSkills, SkillRequirementType type) {
        return jdSkills.stream()
                .filter(js -> js.getType() == type)
                .map(JdSkill::getSkillId)
                .toList();
    }

    private List<Skill> findSkills(List<Long> ids) {
        return ids.isEmpty() ? Collections.emptyList() : skillRepository.findAllById(ids);
    }
}
