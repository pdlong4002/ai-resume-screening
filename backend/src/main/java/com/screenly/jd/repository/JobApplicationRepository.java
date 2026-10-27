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

    long countByJdId(Long jdId);
}
