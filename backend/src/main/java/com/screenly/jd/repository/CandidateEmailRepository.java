package com.screenly.jd.repository;

import com.screenly.jd.entity.CandidateEmail;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CandidateEmailRepository extends JpaRepository<CandidateEmail, Long> {

    List<CandidateEmail> findByApplicationIdOrderByCreatedAtDesc(Long applicationId);
}
