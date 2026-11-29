package com.screenly.jd.repository;

import com.screenly.jd.entity.SavedJob;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface SavedJobRepository extends JpaRepository<SavedJob, Long> {

    List<SavedJob> findByUserIdOrderByCreatedAtDesc(Long userId);

    boolean existsByUserIdAndJdId(Long userId, Long jdId);

    @Transactional
    void deleteByUserIdAndJdId(Long userId, Long jdId);

    @Transactional
    void deleteByJdId(Long jdId);
}
