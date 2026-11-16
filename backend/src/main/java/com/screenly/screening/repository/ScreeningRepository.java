package com.screenly.screening.repository;

import com.screenly.screening.entity.Screening;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ScreeningRepository extends JpaRepository<Screening, Long> {

    List<Screening> findByRecruiterIdOrderByCreatedAtDesc(Long recruiterId);

    Page<Screening> findByRecruiterIdOrderByCreatedAtDesc(Long recruiterId, Pageable pageable);

    Optional<Screening> findByIdAndRecruiterId(Long id, Long recruiterId);

    boolean existsByJdId(Long jdId);

    boolean existsByJdIdAndRecruiterId(Long jdId, Long recruiterId);
}
