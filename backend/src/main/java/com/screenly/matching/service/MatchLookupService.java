package com.screenly.matching.service;

import com.screenly.matching.entity.MatchResult;

import java.util.Collection;
import java.util.List;

/** F12e: cửa đọc kết quả so khớp cho module khác (screening) thay vì dùng thẳng MatchResultRepository. Chỉ đọc. */
public interface MatchLookupService {

    List<MatchResult> findByResumeIdsAndJd(Collection<Long> resumeIds, Long jdId);
}
