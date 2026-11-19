package com.screenly.jd.repository;

import com.screenly.jd.entity.JobApplication;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

@Repository
public interface JobApplicationRepository extends JpaRepository<JobApplication, Long> {

    List<JobApplication> findByJdIdOrderByCreatedAtDesc(Long jdId);

    List<JobApplication> findByCandidateIdOrderByCreatedAtDesc(Long candidateId);

    Optional<JobApplication> findByJdIdAndCandidateId(Long jdId, Long candidateId);

    boolean existsByJdIdAndCandidateId(Long jdId, Long candidateId);

    boolean existsByJdIdAndResumeId(Long jdId, Long resumeId);

    Optional<JobApplication> findByJdIdAndResumeId(Long jdId, Long resumeId);

    List<JobApplication> findByJdIdAndResumeIdIn(Long jdId, Collection<Long> resumeIds);

    /** CV đã được dùng để ứng tuyển vào ít nhất một JD do ownerId sở hữu hay chưa. */
    @Query("""
            SELECT COUNT(a) > 0 FROM JobApplication a, JobDescription j
            WHERE a.jdId = j.id AND a.resumeId = :resumeId AND j.ownerId = :jdOwnerId
            """)
    boolean existsByResumeIdAndJdOwnerId(@Param("resumeId") Long resumeId,
                                         @Param("jdOwnerId") Long jdOwnerId);

    long countByJdId(Long jdId);
}
