package com.screenly.skill.service;

import com.screenly.skill.entity.Skill;
import com.screenly.skill.entity.SkillAlias;
import com.screenly.skill.repository.SkillAliasRepository;
import com.screenly.skill.repository.SkillRelationRepository;
import com.screenly.skill.repository.SkillRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class SkillServiceImpl implements SkillService {

    private final SkillRepository skillRepository;
    private final SkillAliasRepository skillAliasRepository;
    private final SkillRelationRepository skillRelationRepository;

    @Override
    @Transactional
    public Skill normalizeSkill(String rawSkill) {
        if (!StringUtils.hasText(rawSkill)) {
            return null;
        }

        String cleaned = rawSkill.trim();
        String lowerCleaned = cleaned.toLowerCase();

        // 1. Kiểm tra trực tiếp theo canonical_name (case-insensitive)
        Optional<Skill> directSkill = skillRepository.findByCanonicalNameIgnoreCase(cleaned);
        if (directSkill.isPresent()) {
            return directSkill.get();
        }

        // 2. Tra cứu alias trong bảng skill_aliases
        Optional<Skill> aliasSkill = skillAliasRepository.findSkillByAliasIgnoreCase(lowerCleaned);
        if (aliasSkill.isPresent()) {
            return aliasSkill.get();
        }

        // 3. Fallback an toàn: Chưa có trong từ điển -> Tạo skill 'Unmapped' mà không làm hỏng pipeline
        log.info("Skill '{}' not found in dictionary. Creating unmapped entry.", cleaned);
        try {
            Skill unmapped = Skill.builder()
                    .canonicalName(cleaned)
                    .category("Unmapped")
                    .build();
            unmapped = skillRepository.save(unmapped);

            try {
                SkillAlias alias = SkillAlias.builder()
                        .skillId(unmapped.getId())
                        .alias(lowerCleaned)
                        .build();
                skillAliasRepository.save(alias);
            } catch (DataIntegrityViolationException ex) {
                log.debug("Alias '{}' already exists concurrently", lowerCleaned);
            }

            return unmapped;
        } catch (DataIntegrityViolationException e) {
            // Trường hợp tranh chấp ghi đồng thời (concurrency)
            return skillRepository.findByCanonicalNameIgnoreCase(cleaned)
                    .orElseGet(() -> skillAliasRepository.findSkillByAliasIgnoreCase(lowerCleaned).orElse(null));
        }
    }

    @Override
    @Transactional
    public List<Skill> normalizeSkills(Collection<String> rawSkills) {
        if (rawSkills == null || rawSkills.isEmpty()) {
            return List.of();
        }

        Map<Long, Skill> uniqueMap = new LinkedHashMap<>();
        for (String raw : rawSkills) {
            Skill normalized = normalizeSkill(raw);
            if (normalized != null && normalized.getId() != null) {
                uniqueMap.put(normalized.getId(), normalized);
            }
        }

        return new ArrayList<>(uniqueMap.values());
    }

    @Override
    @Transactional(readOnly = true)
    public boolean areSkillsRelated(Long skillId1, Long skillId2) {
        if (skillId1 == null || skillId2 == null) {
            return false;
        }
        if (skillId1.equals(skillId2)) {
            return true;
        }
        return skillRelationRepository.areSkillsRelated(skillId1, skillId2);
    }

    @Override
    @Transactional(readOnly = true)
    public Set<Long> getRelatedSkillIds(Long skillId) {
        if (skillId == null) {
            return Set.of();
        }
        List<Long> related = skillRelationRepository.findRelatedSkillIds(skillId);
        return new HashSet<>(related);
    }
}
