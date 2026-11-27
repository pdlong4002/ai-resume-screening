package com.screenly.jd.service;

import com.screenly.jd.entity.JdSkill;
import com.screenly.jd.entity.JobApplication;
import com.screenly.jd.entity.JobDescription;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/**
 * F12d: cửa đọc JD cho các module khác (matching, screening) thay vì dùng thẳng repository của module jd.
 * Chỉ đọc, không kiểm tra quyền (nơi gọi tự kiểm tra như trước).
 */
public interface JdLookupService {

    Optional<JobDescription> findById(Long id);

    List<JobDescription> findAllById(Collection<Long> ids);

    /** N26: các tin đang mở tuyển, mới nhất trước. */
    List<JobDescription> findOpen();

    /** Skill bắt buộc / ưu tiên của JD. */
    List<JdSkill> findSkills(Long jdId);

    /** Hồ sơ ứng tuyển vào JD bằng các CV này. */
    List<JobApplication> findApplications(Long jdId, Collection<Long> resumeIds);
}
