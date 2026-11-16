package com.screenly.jd.repository;

import com.screenly.jd.entity.JobApplication;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface JobApplicationRepository extends JpaRepository<JobApplication, Long> {

    List<JobApplication> findByJdIdOrderByCreatedAtDesc(Long jdId);

    List<JobApplication> findByCandidateIdOrderByCreatedAtDesc(Long candidateId);

    Optional<JobApplication> findByJdIdAndCandidateId(Long jdId, Long candidateId);

    boolean existsByJdIdAndCandidateId(Long jdId, Long candidateId);

    boolean existsByJdIdAndResumeId(Long jdId, Long resumeId);

    /** CV đã được dùng để ứng tuyển vào ít nhất một JD do ownerId sở hữu hay chưa. */
    @org.springframework.data.jpa.repository.Query("""
            SELECT COUNT(a) > 0 FROM JobApplication a, JobDescription j
            WHERE a.jdId = j.id AND a.resumeId = :resumeId AND j.ownerId = :jdOwnerId
            """)
    boolean existsByResumeIdAndJdOwnerId(@org.springframework.data.repository.query.Param("resumeId") Long resumeId,
                                         @org.springframework.data.repository.query.Param("jdOwnerId") Long jdOwnerId);

    long countByJdId(Long jdId);
}
