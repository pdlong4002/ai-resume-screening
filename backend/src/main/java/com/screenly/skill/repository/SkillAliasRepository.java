package com.screenly.skill.repository;

import com.screenly.skill.entity.Skill;
import com.screenly.skill.entity.SkillAlias;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface SkillAliasRepository extends JpaRepository<SkillAlias, Long> {

    Optional<SkillAlias> findByAlias(String alias);

    Optional<SkillAlias> findByAliasIgnoreCase(String alias);

    List<SkillAlias> findBySkillId(Long skillId);

    List<SkillAlias> findBySkillIdIn(Collection<Long> skillIds);

    boolean existsByAliasIgnoreCase(String alias);

    @Query("SELECT s FROM Skill s JOIN SkillAlias a ON s.id = a.skillId WHERE LOWER(a.alias) = LOWER(:alias)")
    Optional<Skill> findSkillByAliasIgnoreCase(@Param("alias") String alias);
}
