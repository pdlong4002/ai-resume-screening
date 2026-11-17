package com.screenly.screening.repository;

import com.screenly.screening.entity.ScreeningItem;
import com.screenly.screening.enums.ScreeningDecision;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ScreeningItemRepository extends JpaRepository<ScreeningItem, Long> {

    /** F19: CV có nằm trong một screening đang bật ẩn danh của recruiter này không. */
    @Query("SELECT COUNT(i) > 0 FROM ScreeningItem i JOIN Screening s ON i.screeningId = s.id "
            + "WHERE i.resumeId = :resumeId AND s.recruiterId = :recruiterId AND s.blindMode = true")
    boolean existsInBlindScreeningOfRecruiter(@Param("resumeId") Long resumeId, @Param("recruiterId") Long recruiterId);

    List<ScreeningItem> findByScreeningIdOrderByCreatedAtDesc(Long screeningId);

    Page<ScreeningItem> findByScreeningId(Long screeningId, Pageable pageable);

    Page<ScreeningItem> findByScreeningIdAndDecision(Long screeningId, ScreeningDecision decision, Pageable pageable);

    Optional<ScreeningItem> findByScreeningIdAndResumeId(Long screeningId, Long resumeId);

    Optional<ScreeningItem> findByIdAndScreeningId(Long id, Long screeningId);

    long countByScreeningId(Long screeningId);

    long countByScreeningIdAndDecision(Long screeningId, ScreeningDecision decision);

    void deleteByScreeningId(Long screeningId);

    /**
     * Kết quả screening lọc + sắp xếp + phân trang ngay trong DB (P4a, G33).
     * Mỗi item ghép với kết quả match MỚI NHẤT của cặp (CV, JD) (một cặp có thể có cả dòng v1 và v2).
     * sortKey: score_desc | score_asc | created_desc | created_asc. CV chưa có điểm được coi là -1.
     */
    @Query(value = """
            SELECT i.* FROM screening_items i
            LEFT JOIN match_results m ON m.id = (
                SELECT MAX(m2.id) FROM match_results m2
                WHERE m2.resume_id = i.resume_id AND m2.jd_id = :jdId)
            WHERE i.screening_id = :screeningId
              AND (:decision IS NULL OR i.decision = :decision)
              AND (:minScore IS NULL OR m.score >= :minScore)
              AND (:maxScore IS NULL OR m.score <= :maxScore)
            ORDER BY
              CASE WHEN :sortKey = 'score_desc' THEN COALESCE(m.score, -1) END DESC,
              CASE WHEN :sortKey = 'score_asc' THEN COALESCE(m.score, -1) END ASC,
              CASE WHEN :sortKey = 'created_desc' THEN i.created_at END DESC,
              CASE WHEN :sortKey = 'created_asc' THEN i.created_at END ASC,
              i.id DESC
            """,
            countQuery = """
            SELECT COUNT(*) FROM screening_items i
            LEFT JOIN match_results m ON m.id = (
                SELECT MAX(m2.id) FROM match_results m2
                WHERE m2.resume_id = i.resume_id AND m2.jd_id = :jdId)
            WHERE i.screening_id = :screeningId
              AND (:decision IS NULL OR i.decision = :decision)
              AND (:minScore IS NULL OR m.score >= :minScore)
              AND (:maxScore IS NULL OR m.score <= :maxScore)
            """,
            nativeQuery = true)
    Page<ScreeningItem> searchResults(@Param("screeningId") Long screeningId,
                                      @Param("jdId") Long jdId,
                                      @Param("decision") String decision,
                                      @Param("minScore") Integer minScore,
                                      @Param("maxScore") Integer maxScore,
                                      @Param("sortKey") String sortKey,
                                      Pageable pageable);
}
