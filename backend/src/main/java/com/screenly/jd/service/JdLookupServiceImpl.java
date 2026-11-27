package com.screenly.jd.service;

import com.screenly.jd.entity.JdSkill;
import com.screenly.jd.entity.JobApplication;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.repository.JdSkillRepository;
import com.screenly.jd.repository.JobApplicationRepository;
import com.screenly.jd.repository.JobDescriptionRepository;
import com.screenly.jd.enums.JdStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class JdLookupServiceImpl implements JdLookupService {

    private final JobDescriptionRepository jdRepository;
    private final JdSkillRepository jdSkillRepository;
    private final JobApplicationRepository jobApplicationRepository;

    @Override
    public Optional<JobDescription> findById(Long id) {
        return id == null ? Optional.empty() : jdRepository.findById(id);
    }

    @Override
    public List<JobDescription> findAllById(Collection<Long> ids) {
        return ids == null || ids.isEmpty() ? List.of() : jdRepository.findAllById(ids);
    }

    @Override
    public List<JdSkill> findSkills(Long jdId) {
        return jdSkillRepository.findByJdId(jdId);
    }

    @Override
    public List<JobApplication> findApplications(Long jdId, Collection<Long> resumeIds) {
        return resumeIds == null || resumeIds.isEmpty() ? List.of() : jobApplicationRepository.findByJdIdAndResumeIdIn(jdId, resumeIds);
    }

    @Override
    public List<JobDescription> findOpen() {
        return jdRepository.findByStatusOrderByCreatedAtDesc(JdStatus.OPEN);
    }
}
