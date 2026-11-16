package com.screenly.matching.service;

import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.service.JobDescriptionService;
import com.screenly.resume.entity.Resume;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.Objects;

/**
 * Quy tắc truy cập một cặp (CV, JD), dùng chung cho tạo / xem match, similarity và What-If (F4, F13, N1):
 * <ul>
 *   <li>ADMIN: luôn được phép.</li>
 *   <li>Chủ sở hữu CV (candidate với CV của mình, recruiter với CV upload trong screening): được phép.</li>
 *   <li>RECRUITER: được phép nếu sở hữu JD <b>và</b> CV đó đã được dùng để ứng tuyển vào JD.</li>
 *   <li>Còn lại: 403.</li>
 * </ul>
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class MatchAccessPolicy {

    private final JobDescriptionService jobDescriptionService;

    public void assertCanAccessPair(User user, Resume resume, JobDescription jd, String action) {
        if (user.getRole() == Role.ADMIN) {
            return;
        }
        if (isResumeOwner(user, resume)) {
            return;
        }
        if (user.getRole() == Role.RECRUITER
                && resume != null && jd != null
                && Objects.equals(jd.getOwnerId(), user.getId())
                && jobDescriptionService.hasApplicationWithResume(jd.getId(), resume.getId())) {
            return;
        }
        deny(user, resume, jd, action);
    }

    /** Chỉ chủ sở hữu CV hoặc ADMIN (xóa match, claim skill). */
    public void assertResumeOwnerOrAdmin(User user, Resume resume, JobDescription jd, String action) {
        if (user.getRole() == Role.ADMIN || isResumeOwner(user, resume)) {
            return;
        }
        deny(user, resume, jd, action);
    }

    private static boolean isResumeOwner(User user, Resume resume) {
        return resume != null && Objects.equals(resume.getOwnerId(), user.getId());
    }

    private static void deny(User user, Resume resume, JobDescription jd, String action) {
        log.warn("Access denied: userId={} role={} attempted to {} (resumeId={}, jdId={})",
                user.getId(), user.getRole(), action,
                resume != null ? resume.getId() : null,
                jd != null ? jd.getId() : null);
        throw new AppException(ErrorCode.UNAUTHORIZED, "You are not authorized to " + action);
    }
}
