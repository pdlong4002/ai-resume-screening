package com.screenly.matching.service;

import com.screenly.matching.entity.MatchResult;
import com.screenly.matching.repository.MatchResultRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.Collection;
import java.util.List;

@Service
@RequiredArgsConstructor
public class MatchLookupServiceImpl implements MatchLookupService {

    private final MatchResultRepository matchResultRepository;

    @Override
    public List<MatchResult> findByResumeIdsAndJd(Collection<Long> resumeIds, Long jdId) {
        return resumeIds == null || resumeIds.isEmpty() ? List.of() : matchResultRepository.findByResumeIdInAndJdId(resumeIds, jdId);
    }
}
