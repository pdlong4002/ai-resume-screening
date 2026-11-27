package com.screenly.resume.service;

import com.screenly.resume.entity.Resume;
import com.screenly.resume.entity.ResumeSkill;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.resume.repository.ResumeRepository;
import com.screenly.resume.repository.ResumeSkillRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class ResumeLookupServiceImpl implements ResumeLookupService {

    private final ResumeRepository resumeRepository;
    private final ResumeSkillRepository resumeSkillRepository;

    @Override
    public Optional<Resume> findById(Long id) {
        return id == null ? Optional.empty() : resumeRepository.findById(id);
    }

    @Override
    public List<Resume> findAllById(Collection<Long> ids) {
        return ids == null || ids.isEmpty() ? List.of() : resumeRepository.findAllById(ids);
    }

    @Override
    public List<Long> findSkillIds(Long resumeId) {
        return resumeSkillRepository.findByResumeId(resumeId).stream().map(ResumeSkill::getSkillId).toList();
    }

    @Override
    public Resume save(Resume resume) {
        return resumeRepository.save(resume);
    }

    @Override
    public List<Resume> talentPool(Long userId, boolean allAccess, int limit) {
        return resumeRepository.searchTalentPool(allAccess, userId, null, null, false, List.of(-1L),
                PageRequest.of(0, Math.max(1, limit))).getContent();
    }

    @Override
    public List<Resume> openPool(int limit) {
        return resumeRepository.findByOpenToRecruitersTrueAndStatusOrderByIdDesc(ResumeStatus.READY,
                PageRequest.of(0, Math.max(1, limit))).getContent();
    }
}
