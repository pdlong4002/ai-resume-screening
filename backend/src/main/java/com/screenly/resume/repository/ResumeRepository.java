package com.screenly.resume.repository;

import com.screenly.resume.entity.Resume;
import com.screenly.resume.enums.ResumeStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ResumeRepository extends JpaRepository<Resume, Long> {

    List<Resume> findByOwnerIdOrderByCreatedAtDesc(Long ownerId);

    Optional<Resume> findByIdAndOwnerId(Long id, Long ownerId);

    List<Resume> findByScreeningId(Long screeningId);

    /** F1c: CV theo trạng thái, để index lại vào vector store theo từng trang. */
    Page<Resume> findByStatusOrderByIdAsc(ResumeStatus status, Pageable pageable);

    /** N28: CV ứng viên công khai cho nhà tuyển dụng, mới nhất trước. */
    Page<Resume> findByOpenToRecruitersTrueAndStatusOrderByIdDesc(ResumeStatus status, Pageable pageable);

    long countByStatus(ResumeStatus status);

    /** N10: các bản mới hơn trực tiếp của một CV (mới nhất trước). */
    List<Resume> findByPreviousResumeIdOrderByIdDesc(Long previousResumeId);

    /**
     * Talent Pool lọc bằng SQL (F5a, G34).
     * <ul>
     *   <li>Phạm vi: ADMIN ({@code allAccess = true}) thấy tất cả. Recruiter thấy CV mình sở hữu
     *       <b>và</b> CV đã apply vào JD của mình.</li>
     *   <li>{@code skillPattern} (dạng {@code %docker%}, chữ thường): khớp tên canonical hoặc alias của skill
     *       đã chuẩn hóa trong {@code resume_skills}.</li>
     *   <li>{@code minYears}: so với cột {@code total_years_experience} (V7).</li>
     *   <li>{@code idFilterEnabled}: khi true chỉ lấy các id trong {@code ids} (dùng cho kết quả semantic search).</li>
     * </ul>
     */
    @Query(value = """
            SELECT r.* FROM resumes r
            WHERE (:allAccess = TRUE
                   OR r.owner_id = :userId
                   OR EXISTS (SELECT 1 FROM job_applications a
                              JOIN job_descriptions j ON j.id = a.jd_id
                              WHERE a.resume_id = r.id AND j.owner_id = :userId))
              AND (:skillPattern IS NULL OR EXISTS (
                   SELECT 1 FROM resume_skills rs
                   JOIN skills s ON s.id = rs.skill_id
                   LEFT JOIN skill_aliases sa ON sa.skill_id = s.id
                   WHERE rs.resume_id = r.id
                     AND (LOWER(s.canonical_name) LIKE :skillPattern OR LOWER(sa.alias) LIKE :skillPattern)))
              AND (:minYears IS NULL OR r.total_years_experience >= :minYears)
              AND (:idFilterEnabled = FALSE OR r.id IN (:ids))
            ORDER BY r.created_at DESC, r.id DESC
            """,
            countQuery = """
            SELECT COUNT(*) FROM resumes r
            WHERE (:allAccess = TRUE
                   OR r.owner_id = :userId
                   OR EXISTS (SELECT 1 FROM job_applications a
                              JOIN job_descriptions j ON j.id = a.jd_id
                              WHERE a.resume_id = r.id AND j.owner_id = :userId))
              AND (:skillPattern IS NULL OR EXISTS (
                   SELECT 1 FROM resume_skills rs
                   JOIN skills s ON s.id = rs.skill_id
                   LEFT JOIN skill_aliases sa ON sa.skill_id = s.id
                   WHERE rs.resume_id = r.id
                     AND (LOWER(s.canonical_name) LIKE :skillPattern OR LOWER(sa.alias) LIKE :skillPattern)))
              AND (:minYears IS NULL OR r.total_years_experience >= :minYears)
              AND (:idFilterEnabled = FALSE OR r.id IN (:ids))
            """,
            nativeQuery = true)
    Page<Resume> searchTalentPool(@Param("allAccess") boolean allAccess,
                                  @Param("userId") Long userId,
                                  @Param("skillPattern") String skillPattern,
                                  @Param("minYears") Double minYears,
                                  @Param("idFilterEnabled") boolean idFilterEnabled,
                                  @Param("ids") List<Long> ids,
                                  Pageable pageable);
}
