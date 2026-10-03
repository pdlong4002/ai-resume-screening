package com.screenly.task.repository;

import com.screenly.task.entity.ProcessingTask;
import com.screenly.task.enums.TaskStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProcessingTaskRepository extends JpaRepository<ProcessingTask, Long> {

    Optional<ProcessingTask> findByIdAndOwnerId(Long id, Long ownerId);

    List<ProcessingTask> findByOwnerId(Long ownerId);

    List<ProcessingTask> findByOwnerIdAndStatus(Long ownerId, TaskStatus status);
}
