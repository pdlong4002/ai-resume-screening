package com.screenly.screening.repository;

import com.screenly.screening.entity.ScreeningItem;
import com.screenly.screening.enums.ScreeningDecision;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ScreeningItemRepository extends JpaRepository<ScreeningItem, Long> {

    List<ScreeningItem> findByScreeningIdOrderByCreatedAtDesc(Long screeningId);

    Page<ScreeningItem> findByScreeningId(Long screeningId, Pageable pageable);

    Page<ScreeningItem> findByScreeningIdAndDecision(Long screeningId, ScreeningDecision decision, Pageable pageable);

    Optional<ScreeningItem> findByScreeningIdAndResumeId(Long screeningId, Long resumeId);

    Optional<ScreeningItem> findByIdAndScreeningId(Long id, Long screeningId);

    long countByScreeningId(Long screeningId);

    long countByScreeningIdAndDecision(Long screeningId, ScreeningDecision decision);

    void deleteByScreeningId(Long screeningId);
}
