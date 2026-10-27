package com.screenly.jd.repository;

import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.enums.JdSourceType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface JobDescriptionRepository extends JpaRepository<JobDescription, Long> {

    List<JobDescription> findByOwnerIdOrderByCreatedAtDesc(Long ownerId);

    List<JobDescription> findBySourceType(JdSourceType sourceType);

    Optional<JobDescription> findByIdAndOwnerId(Long id, Long ownerId);

    List<JobDescription> findByStatusOrderByCreatedAtDesc(com.screenly.jd.enums.JdStatus status);

    List<JobDescription> findAllByOrderByCreatedAtDesc();
}
