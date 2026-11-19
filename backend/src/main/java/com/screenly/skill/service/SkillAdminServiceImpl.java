package com.screenly.skill.service;

import com.screenly.audit.enums.AuditAction;
import com.screenly.audit.service.AuditLogService;
import com.screenly.common.dto.PageResponse;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.skill.dto.request.SkillUpsertRequest;
import com.screenly.skill.dto.response.AdminSkillResponse;
import com.screenly.skill.entity.Skill;
import com.screenly.skill.entity.SkillAlias;
import com.screenly.skill.entity.SkillRelation;
import com.screenly.skill.entity.SkillRelationId;
import com.screenly.skill.repository.SkillAliasRepository;
import com.screenly.skill.repository.SkillRelationRepository;
import com.screenly.skill.repository.SkillRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;

@Slf4j
@Service
@RequiredArgsConstructor
public class SkillAdminServiceImpl implements SkillAdminService {

    static final int MAX_PAGE_SIZE = 100;

    private final SkillRepository skillRepository;
    private final SkillAliasRepository aliasRepository;
    private final SkillRelationRepository relationRepository;
    private final AuditLogService auditLogService;

    @Override
    @Transactional(readOnly = true)
    public PageResponse<AdminSkillResponse> search(String query, String category, boolean unmappedOnly, int page, int size) {
        int safePage = Math.max(page, 1);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        String pattern = StringUtils.hasText(query) ? "%" + query.trim().toLowerCase(Locale.ROOT) + "%" : null;
        String categoryFilter = unmappedOnly ? SkillServiceImpl.UNMAPPED_CATEGORY : (StringUtils.hasText(category) ? category.trim() : null);
        Page<Skill> result = skillRepository.searchForAdmin(pattern, categoryFilter, PageRequest.of(safePage - 1, safeSize));
        return PageResponse.<AdminSkillResponse>builder()
                .page(safePage)
                .size(safeSize)
                .totalElements(result.getTotalElements())
                .totalPages(result.getTotalPages())
                .items(result.getContent().stream().map(this::toResponse).toList())
                .build();
    }

    @Override
    @Transactional
    public AdminSkillResponse create(SkillUpsertRequest request) {
        String name = request.getCanonicalName().trim();
        assertNameFree(name, null);
        Skill skill = skillRepository.save(Skill.builder().canonicalName(name).category(cleanCategory(request.getCategory())).build());
        return toResponse(skill);
    }

    @Override
    @Transactional
    public AdminSkillResponse update(Long id, SkillUpsertRequest request) {
        Skill skill = find(id);
        String name = request.getCanonicalName().trim();
        assertNameFree(name, id);
        skill.setCanonicalName(name);
        skill.setCategory(cleanCategory(request.getCategory()));
        return toResponse(skillRepository.save(skill));
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Skill skill = find(id);
        long used = skillRepository.countResumeUsages(id) + skillRepository.countJdUsages(id);
        if (used > 0) {
            throw new AppException(ErrorCode.INVALID_INPUT,
                    "This skill is used by " + used + " CV(s)/job(s). Merge it into another skill instead of deleting it.");
        }
        skillRepository.deleteRelationsOf(id);
        skillRepository.deleteSkillRow(id);
        auditLogService.record(AuditAction.SKILL_DELETED, "SKILL", id, Map.of("name", skill.getCanonicalName()));
    }

    @Override
    @Transactional
    public AdminSkillResponse addAlias(Long skillId, String alias) {
        Skill skill = find(skillId);
        String cleaned = alias.trim();
        if (aliasRepository.findByAliasIgnoreCase(cleaned).isPresent()
                || skillRepository.findByCanonicalNameIgnoreCase(cleaned).isPresent()) {
            throw new AppException(ErrorCode.INVALID_INPUT, "\"" + cleaned + "\" is already a skill name or an alias");
        }
        aliasRepository.save(SkillAlias.builder().skillId(skill.getId()).alias(cleaned).build());
        return toResponse(skill);
    }

    @Override
    @Transactional
    public AdminSkillResponse removeAlias(Long skillId, Long aliasId) {
        Skill skill = find(skillId);
        SkillAlias alias = aliasRepository.findById(aliasId)
                .filter(a -> Objects.equals(a.getSkillId(), skillId))
                .orElseThrow(() -> new AppException(ErrorCode.INVALID_INPUT, "Alias not found for this skill"));
        aliasRepository.delete(alias);
        return toResponse(skill);
    }

    @Override
    @Transactional
    public AdminSkillResponse addRelation(Long skillId, Long relatedSkillId) {
        Skill skill = find(skillId);
        Skill related = find(relatedSkillId);
        if (Objects.equals(skill.getId(), related.getId())) {
            throw new AppException(ErrorCode.INVALID_INPUT, "A skill cannot be related to itself");
        }
        saveRelation(skill.getId(), related.getId());
        saveRelation(related.getId(), skill.getId());
        return toResponse(skill);
    }

    @Override
    @Transactional
    public AdminSkillResponse removeRelation(Long skillId, Long relatedSkillId) {
        Skill skill = find(skillId);
        relationRepository.deleteById(new SkillRelationId(skillId, relatedSkillId));
        relationRepository.deleteById(new SkillRelationId(relatedSkillId, skillId));
        return toResponse(skill);
    }

    @Override
    @Transactional
    public AdminSkillResponse merge(Long sourceId, Long targetId) {
        if (Objects.equals(sourceId, targetId)) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Choose a different skill to merge into");
        }
        Skill source = find(sourceId);
        Skill target = find(targetId);
        String sourceName = source.getCanonicalName();
        long resumes = skillRepository.countResumeUsages(sourceId);
        long jds = skillRepository.countJdUsages(sourceId);

        skillRepository.dropResumeDuplicates(sourceId, targetId);
        skillRepository.moveResumeSkills(sourceId, targetId);
        skillRepository.dropJdDuplicates(sourceId, targetId);
        skillRepository.moveJdSkills(sourceId, targetId);
        skillRepository.moveAliases(sourceId, targetId);
        skillRepository.deleteRelationsOf(sourceId);
        skillRepository.deleteSkillRow(sourceId);

        // Tên cũ (thường là lỗi chính tả) trở thành alias, để lần sau tự khớp vào skill đích
        if (!sourceName.equalsIgnoreCase(target.getCanonicalName()) && aliasRepository.findByAliasIgnoreCase(sourceName).isEmpty()) {
            aliasRepository.save(SkillAlias.builder().skillId(targetId).alias(sourceName).build());
        }
        log.info("Merged skill id={} into id={} (resumes={}, jds={})", sourceId, targetId, resumes, jds);
        auditLogService.record(AuditAction.SKILL_MERGED, "SKILL", targetId,
                Map.of("from", sourceName, "into", target.getCanonicalName(), "resumes", resumes, "jds", jds));
        return toResponse(find(targetId));
    }

    private void saveRelation(Long skillId, Long relatedId) {
        if (!relationRepository.existsById(new SkillRelationId(skillId, relatedId))) {
            relationRepository.save(SkillRelation.builder().skillId(skillId).relatedSkillId(relatedId).build());
        }
    }

    private Skill find(Long id) {
        return skillRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.INVALID_INPUT, "Skill not found: " + id));
    }

    private void assertNameFree(String name, Long selfId) {
        skillRepository.findByCanonicalNameIgnoreCase(name)
                .filter(s -> !Objects.equals(s.getId(), selfId))
                .ifPresent(s -> {
                    throw new AppException(ErrorCode.INVALID_INPUT, "A skill named \"" + name + "\" already exists");
                });
        aliasRepository.findByAliasIgnoreCase(name)
                .filter(a -> !Objects.equals(a.getSkillId(), selfId))
                .ifPresent(a -> {
                    throw new AppException(ErrorCode.INVALID_INPUT, "\"" + name + "\" is already an alias of another skill");
                });
    }

    private static String cleanCategory(String category) {
        return StringUtils.hasText(category) ? category.trim() : null;
    }

    private AdminSkillResponse toResponse(Skill skill) {
        List<AdminSkillResponse.Alias> aliases = aliasRepository.findBySkillId(skill.getId()).stream()
                .sorted(Comparator.comparing(SkillAlias::getAlias, String.CASE_INSENSITIVE_ORDER))
                .map(a -> new AdminSkillResponse.Alias(a.getId(), a.getAlias()))
                .toList();
        List<AdminSkillResponse.Related> related = skillRepository.findAllById(relationRepository.findRelatedSkillIds(skill.getId())).stream()
                .sorted(Comparator.comparing(Skill::getCanonicalName, String.CASE_INSENSITIVE_ORDER))
                .map(s -> new AdminSkillResponse.Related(s.getId(), s.getCanonicalName()))
                .toList();
        return AdminSkillResponse.builder()
                .id(skill.getId())
                .canonicalName(skill.getCanonicalName())
                .category(skill.getCategory())
                .unmapped(SkillServiceImpl.UNMAPPED_CATEGORY.equalsIgnoreCase(skill.getCategory()))
                .aliases(aliases)
                .related(related)
                .resumeCount(skillRepository.countResumeUsages(skill.getId()))
                .jdCount(skillRepository.countJdUsages(skill.getId()))
                .build();
    }
}
