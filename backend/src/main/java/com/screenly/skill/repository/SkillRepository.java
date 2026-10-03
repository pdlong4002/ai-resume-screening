package com.screenly.skill.repository;

import com.screenly.skill.entity.Skill;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SkillRepository extends JpaRepository<Skill, Long> {

    Optional<Skill> findByCanonicalName(String canonicalName);

    Optional<Skill> findByCanonicalNameIgnoreCase(String canonicalName);

    List<Skill> findByCategory(String category);

    boolean existsByCanonicalNameIgnoreCase(String canonicalName);
}
