package com.screenly.skill.service;

import java.util.List;
import java.util.Collection;
import java.util.Set;
import java.util.HashSet;
import java.util.ArrayList;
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

    static final String UNMAPPED_CATEGORY = "Unmapped";

    @Override
    @Transactional
    public Skill normalizeSkill(String rawSkill) {
        return normalizeSkill(rawSkill, new DictionaryCache());
    }

    /**
     * Từ điển cho fuzzy match, chỉ nạp khi thật sự cần và dùng lại trong một lượt normalizeSkills.
     * Bỏ qua skill "Unmapped" để lỗi chính tả không khớp với một lỗi chính tả khác (G40).
     */
    private final class DictionaryCache {
        private List<SkillFuzzyMatcher.Entry> entries;

        List<SkillFuzzyMatcher.Entry> get() {
            if (entries == null) {
                Set<Long> mappedIds = new HashSet<>();
                entries = new ArrayList<>();
                for (Skill skill : skillRepository.findAll()) {
                    if (!UNMAPPED_CATEGORY.equalsIgnoreCase(skill.getCategory())) {
                        mappedIds.add(skill.getId());
                        entries.add(new SkillFuzzyMatcher.Entry(skill.getCanonicalName(), skill.getId()));
                    }
                }
                for (SkillAlias alias : skillAliasRepository.findAll()) {
                    if (mappedIds.contains(alias.getSkillId())) {
                        entries.add(new SkillFuzzyMatcher.Entry(alias.getAlias(), alias.getSkillId()));
                    }
                }
            }
            return entries;
        }
    }

    private Skill normalizeSkill(String rawSkill, DictionaryCache dictionary) {
        if (!StringUtils.hasText(rawSkill)) {
            return null;
        }

        String cleaned = rawSkill.trim();
        String lowerCleaned = cleaned.toLowerCase();

        // 1-3. Skill đã có trong từ điển (canonical, alias, fuzzy)
        Optional<Skill> existing = findExisting(cleaned, dictionary);
        if (existing.isPresent()) {
            return existing.get();
        }

        // 4. Fallback an toàn: Chưa có trong từ điển -> Tạo skill 'Unmapped' mà không làm hỏng pipeline
        log.info("Skill '{}' not found in dictionary. Creating unmapped entry.", cleaned);
        try {
            Skill unmapped = Skill.builder()
                    .canonicalName(cleaned)
                    .category(UNMAPPED_CATEGORY)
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

    /** Tra skill đã có, không tạo mới: canonical_name -> alias -> fuzzy (G40). */
    private Optional<Skill> findExisting(String cleaned, DictionaryCache dictionary) {
        // 1. Kiểm tra trực tiếp theo canonical_name (case-insensitive)
        Optional<Skill> directSkill = skillRepository.findByCanonicalNameIgnoreCase(cleaned);
        if (directSkill.isPresent()) {
            return directSkill;
        }

        // 2. Tra cứu alias trong bảng skill_aliases
        Optional<Skill> aliasSkill = skillAliasRepository.findSkillByAliasIgnoreCase(cleaned.toLowerCase());
        if (aliasSkill.isPresent()) {
            return aliasSkill;
        }

        // 3. Fuzzy match (G40): lỗi chính tả / cách viết khác ("Postgress", "Spring-Boot") -> skill đã có
        Optional<Skill> fuzzySkill = SkillFuzzyMatcher.findBestMatch(cleaned, dictionary.get())
                .flatMap(skillRepository::findById);
        fuzzySkill.ifPresent(skill -> log.debug("Skill '{}' fuzzy-matched to '{}'", cleaned, skill.getCanonicalName()));
        return fuzzySkill;
    }

    @Override
    @Transactional(readOnly = true)
    public Set<Long> resolveSkillIds(Collection<String> rawNames) {
        if (rawNames == null || rawNames.isEmpty()) {
            return Set.of();
        }
        DictionaryCache dictionary = new DictionaryCache();
        Set<String> seen = new HashSet<>();
        Set<Long> ids = new HashSet<>();
        for (String raw : rawNames) {
            if (!StringUtils.hasText(raw) || !seen.add(raw.trim().toLowerCase())) {
                continue;
            }
            findExisting(raw.trim(), dictionary).map(Skill::getId).ifPresent(ids::add);
        }
        return ids;
    }

    @Override
    @Transactional
    public List<Skill> normalizeSkills(Collection<String> rawSkills) {
        if (rawSkills == null || rawSkills.isEmpty()) {
            return List.of();
        }

        Map<Long, Skill> uniqueMap = new LinkedHashMap<>();
        DictionaryCache dictionary = new DictionaryCache();
        for (String raw : rawSkills) {
            Skill normalized = normalizeSkill(raw, dictionary);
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

    @Override
    @Transactional(readOnly = true)
    public Map<Long, List<String>> getAliasesBySkillIds(Collection<Long> skillIds) {
        if (skillIds == null || skillIds.isEmpty()) {
            return Map.of();
        }
        Map<Long, List<String>> result = new HashMap<>();
        for (SkillAlias alias : skillAliasRepository.findBySkillIdIn(skillIds)) {
            result.computeIfAbsent(alias.getSkillId(), k -> new ArrayList<>()).add(alias.getAlias());
        }
        return result;
    }

    @Override
    @Transactional(readOnly = true)
    public List<Skill> findAllById(Collection<Long> ids) {
        return ids == null || ids.isEmpty() ? List.of() : skillRepository.findAllById(ids);
    }

    @Override
    @Transactional(readOnly = true)
    public List<String> getSkillDictionary() {
        Set<String> names = new HashSet<>();
        skillRepository.findAll().forEach(sk -> {
            if (StringUtils.hasText(sk.getCanonicalName())) names.add(sk.getCanonicalName().trim());
        });
        skillAliasRepository.findAll().forEach(a -> {
            if (StringUtils.hasText(a.getAlias())) names.add(a.getAlias().trim());
        });
        List<String> sorted = new ArrayList<>(names);
        sorted.sort((a, b) -> Integer.compare(b.length(), a.length()));
        return sorted;
    }
}
