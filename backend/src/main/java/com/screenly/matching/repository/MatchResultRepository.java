package com.screenly.matching.repository;

import com.screenly.matching.entity.MatchResult;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Page;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface MatchResultRepository extends JpaRepository<MatchResult, Long> {

    Optional<MatchResult> findByResumeIdAndJdIdAndFormulaVersion(Long resumeId, Long jdId, String formulaVersion);

    List<MatchResult> findByResumeId(Long resumeId);

    /** N10: mọi match của các bản CV trong một chuỗi phiên bản. */
    List<MatchResult> findByResumeIdIn(Collection<Long> resumeIds);

    /** N10a: các JD mà một CV đã match, JD match gần nhất trước. */
    @Query("SELECT m.jdId FROM MatchResult m WHERE m.resumeId = :resumeId GROUP BY m.jdId ORDER BY MAX(m.createdAt) DESC")
    List<Long> findRecentJdIdsByResumeId(@Param("resumeId") Long resumeId, Pageable pageable);

    List<MatchResult> findByJdId(Long jdId);

    List<MatchResult> findByJdIdOrderByScoreDesc(Long jdId);

    @Query("SELECT m FROM MatchResult m JOIN Resume r ON m.resumeId = r.id WHERE r.ownerId = :ownerId ORDER BY m.createdAt DESC")
    List<MatchResult> findByResumeOwnerIdOrderByCreatedAtDesc(@Param("ownerId") Long ownerId);

    List<MatchResult> findByResumeIdInAndJdId(Collection<Long> resumeIds, Long jdId);

    boolean existsByResumeIdAndJdIdAndFormulaVersion(Long resumeId, Long jdId, String formulaVersion);

    /**
     * Lịch sử match của một user, phân trang trong DB (P4b, G35).
     * Mỗi cặp (CV, JD) chỉ lấy kết quả mới nhất (một cặp có thể có cả dòng v1 và v2).
     */
    @Query(value = """
            SELECT m.* FROM match_results m
            JOIN resumes r ON r.id = m.resume_id
            WHERE r.owner_id = :ownerId
              AND m.id = (SELECT MAX(m2.id) FROM match_results m2
                          WHERE m2.resume_id = m.resume_id AND m2.jd_id = m.jd_id)
            ORDER BY m.created_at DESC, m.id DESC
            """,
            countQuery = """
            SELECT COUNT(*) FROM match_results m
            JOIN resumes r ON r.id = m.resume_id
            WHERE r.owner_id = :ownerId
              AND m.id = (SELECT MAX(m2.id) FROM match_results m2
                          WHERE m2.resume_id = m.resume_id AND m2.jd_id = m.jd_id)
            """,
            nativeQuery = true)
    Page<MatchResult> findLatestByResumeOwner(@Param("ownerId") Long ownerId, Pageable pageable);
}
