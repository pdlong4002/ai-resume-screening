package com.screenly.jd.repository;

import com.screenly.jd.entity.CvLinkRequest;
import com.screenly.jd.enums.CvLinkStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CvLinkRequestRepository extends JpaRepository<CvLinkRequest, Long> {

    List<CvLinkRequest> findByCandidateIdAndStatusOrderByCreatedAtDesc(Long candidateId, CvLinkStatus status);

    boolean existsByApplicationIdAndCandidateId(Long applicationId, Long candidateId);

    List<CvLinkRequest> findByApplicationIdAndStatus(Long applicationId, CvLinkStatus status);
}
