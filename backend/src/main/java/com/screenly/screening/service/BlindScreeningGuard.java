package com.screenly.screening.service;

import com.screenly.screening.repository.ScreeningItemRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * F19: cho module khác hỏi "CV này có đang bị ẩn danh với recruiter này không" mà không cần biết
 * repository của screening (quy tắc phụ thuộc module, F12).
 */
@Component
@RequiredArgsConstructor
public class BlindScreeningGuard {

    private final ScreeningItemRepository screeningItemRepository;

    /** true nếu CV nằm trong một screening đang bật ẩn danh do recruiter này sở hữu. */
    public boolean isHiddenFrom(Long resumeId, Long recruiterId) {
        if (resumeId == null || recruiterId == null) {
            return false;
        }
        return screeningItemRepository.existsInBlindScreeningOfRecruiter(resumeId, recruiterId);
    }
}
