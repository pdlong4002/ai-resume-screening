package com.screenly.jd.repository;

import com.screenly.jd.entity.ApplicationStageEvent;
import com.screenly.jd.enums.JobApplicationStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface ApplicationStageEventRepository extends JpaRepository<ApplicationStageEvent, Long> {

    List<ApplicationStageEvent> findByApplicationIdOrderByCreatedAtAscIdAsc(Long applicationId);

    List<ApplicationStageEvent> findByApplicationIdIn(Collection<Long> applicationIds);

    boolean existsByApplicationIdAndToStatus(Long applicationId, JobApplicationStatus toStatus);
}
