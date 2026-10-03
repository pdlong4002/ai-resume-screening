package com.screenly.skill.repository;

import com.screenly.skill.entity.SkillRelation;
import com.screenly.skill.entity.SkillRelationId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SkillRelationRepository extends JpaRepository<SkillRelation, SkillRelationId> {

    List<SkillRelation> findBySkillId(Long skillId);

    List<SkillRelation> findByRelatedSkillId(Long relatedSkillId);

    @Query("SELECT r.relatedSkillId FROM SkillRelation r WHERE r.skillId = :skillId")
    List<Long> findRelatedSkillIds(@Param("skillId") Long skillId);

    @Query("SELECT CASE WHEN COUNT(r) > 0 THEN true ELSE false END FROM SkillRelation r " +
            "WHERE (r.skillId = :s1 AND r.relatedSkillId = :s2) OR (r.skillId = :s2 AND r.relatedSkillId = :s1)")
    boolean areSkillsRelated(@Param("s1") Long s1, @Param("s2") Long s2);
}
