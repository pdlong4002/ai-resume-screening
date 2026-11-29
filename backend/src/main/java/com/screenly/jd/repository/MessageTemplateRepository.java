package com.screenly.jd.repository;

import com.screenly.jd.entity.MessageTemplate;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MessageTemplateRepository extends JpaRepository<MessageTemplate, Long> {

    List<MessageTemplate> findByOwnerIdOrderByKindAscNameAsc(Long ownerId);

    long countByOwnerId(Long ownerId);
}
