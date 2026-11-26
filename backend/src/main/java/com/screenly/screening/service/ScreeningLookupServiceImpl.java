package com.screenly.screening.service;

import com.screenly.screening.repository.ScreeningRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class ScreeningLookupServiceImpl implements ScreeningLookupService {

    private final ScreeningRepository screeningRepository;

    @Override
    public boolean existsByJdId(Long jdId) {
        return screeningRepository.existsByJdId(jdId);
    }

    @Override
    public boolean existsByJdIdAndRecruiterId(Long jdId, Long recruiterId) {
        return screeningRepository.existsByJdIdAndRecruiterId(jdId, recruiterId);
    }
}
