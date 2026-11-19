package com.screenly.jd.repository;

import com.screenly.jd.entity.ApplicationStageEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ApplicationStageEventRepository extends JpaRepository<ApplicationStageEvent, Long> {

    List<ApplicationStageEvent> findByApplicationIdOrderByCreatedAtAscIdAsc(Long applicationId);
}
