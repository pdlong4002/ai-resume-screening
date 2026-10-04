package com.screenly.matching.repository;

import com.screenly.matching.entity.MatchResult;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MatchResultRepository extends JpaRepository<MatchResult, Long> {

    Optional<MatchResult> findByResumeIdAndJdIdAndFormulaVersion(Long resumeId, Long jdId, String formulaVersion);

    List<MatchResult> findByResumeId(Long resumeId);

    List<MatchResult> findByJdId(Long jdId);

    List<MatchResult> findByJdIdOrderByScoreDesc(Long jdId);

    @Query("SELECT m FROM MatchResult m JOIN Resume r ON m.resumeId = r.id WHERE r.ownerId = :ownerId ORDER BY m.createdAt DESC")
    List<MatchResult> findByResumeOwnerIdOrderByCreatedAtDesc(@Param("ownerId") Long ownerId);

    List<MatchResult> findByResumeIdInAndJdId(java.util.Collection<Long> resumeIds, Long jdId);

    boolean existsByResumeIdAndJdIdAndFormulaVersion(Long resumeId, Long jdId, String formulaVersion);
}
