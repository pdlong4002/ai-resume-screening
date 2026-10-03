package com.screenly.resume.repository;

import com.screenly.resume.entity.ResumeSkill;
import com.screenly.resume.entity.ResumeSkillId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ResumeSkillRepository extends JpaRepository<ResumeSkill, ResumeSkillId> {

    List<ResumeSkill> findByResumeId(Long resumeId);

    List<ResumeSkill> findBySkillId(Long skillId);

    void deleteByResumeId(Long resumeId);

    boolean existsByResumeIdAndSkillId(Long resumeId, Long skillId);
}
