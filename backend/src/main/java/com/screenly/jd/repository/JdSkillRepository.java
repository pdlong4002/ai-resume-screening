package com.screenly.jd.repository;

import com.screenly.jd.entity.JdSkill;
import com.screenly.jd.entity.JdSkillId;
import com.screenly.jd.enums.SkillRequirementType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface JdSkillRepository extends JpaRepository<JdSkill, JdSkillId> {

    List<JdSkill> findByJdId(Long jdId);

    List<JdSkill> findByJdIdAndType(Long jdId, SkillRequirementType type);

    List<JdSkill> findBySkillId(Long skillId);

    void deleteByJdId(Long jdId);

    boolean existsByJdIdAndSkillId(Long jdId, Long skillId);
}
