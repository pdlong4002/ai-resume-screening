package com.screenly.screening.service;

/** F12e: cửa đọc phiên lọc cho module khác (jd) thay vì dùng thẳng ScreeningRepository. Chỉ đọc. */
public interface ScreeningLookupService {

    boolean existsByJdId(Long jdId);

    boolean existsByJdIdAndRecruiterId(Long jdId, Long recruiterId);
}
