package com.screenly.resume.service;

import com.screenly.resume.entity.Resume;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/**
 * F12c: cửa truy cập CV cho các module khác (matching, jd, screening) thay vì dùng thẳng repository của module resume.
 * Không kiểm tra quyền: nơi gọi tự kiểm tra như trước.
 */
public interface ResumeLookupService {

    Optional<Resume> findById(Long id);

    List<Resume> findAllById(Collection<Long> ids);

    /** Id các skill đã chuẩn hóa của CV (bảng resume_skills). */
    List<Long> findSkillIds(Long resumeId);

    /** N26: CV trong Kho ứng viên của người dùng (CV của họ + CV đã ứng tuyển vào tin của họ; ADMIN: tất cả), mới nhất trước. */
    List<Resume> talentPool(Long userId, boolean allAccess, int limit);

    /** N28: CV đã phân tích xong mà ứng viên công khai cho nhà tuyển dụng, mới nhất trước. */
    List<Resume> openPool(int limit);

    /** Lưu bản ghi CV (screening tạo CV khi tải lên hàng loạt). */
    Resume save(Resume resume);
}
