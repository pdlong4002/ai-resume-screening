package com.screenly.audit.service;

import com.screenly.audit.dto.response.AuditLogResponse;
import com.screenly.audit.entity.AuditLog;
import com.screenly.audit.enums.AuditAction;
import com.screenly.audit.repository.AuditLogRepository;
import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.repository.UserRepository;
import com.screenly.common.dto.PageResponse;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import static org.assertj.core.api.Assertions.assertThat;

/** N17 (G101): nhật ký hoạt động cho trang Quản trị. */
@SpringBootTest
@ActiveProfiles("test")
class AuditLogQueryTest {

    @Autowired private AuditLogService auditLogService;
    @Autowired private AuditLogRepository auditLogRepository;
    @Autowired private UserRepository userRepository;

    private User actor;

    @BeforeEach
    void setUp() {
        auditLogRepository.deleteAll();
        userRepository.findByEmail("audit_actor@example.com").ifPresent(userRepository::delete);
        actor = userRepository.save(User.builder().email("audit_actor@example.com").passwordHash("x")
                .fullName("Actor").role(Role.RECRUITER).build());
        save(AuditAction.RESUME_UPLOADED, 1L, "{\"size\":1}");
        save(AuditAction.JD_DELETED, 2L, null);
        save(AuditAction.RESUME_UPLOADED, 3L, null);
    }

    @AfterEach
    void tearDown() {
        auditLogRepository.deleteAll();
        userRepository.delete(actor);
    }

    @Test
    void newestFirst_paged_withActorEmail() {
        PageResponse<AuditLogResponse> page = auditLogService.list(null, 1, 2);

        assertThat(page.getTotalElements()).isEqualTo(3);
        assertThat(page.getItems()).hasSize(2);
        assertThat(page.getItems()).extracting(AuditLogResponse::getEntityId).containsExactly(3L, 2L);
        assertThat(page.getItems().getFirst().getActorEmail()).isEqualTo("audit_actor@example.com");
    }

    @Test
    void filterByAction_andMetadataIsParsed() {
        PageResponse<AuditLogResponse> page = auditLogService.list(AuditAction.RESUME_UPLOADED, 1, 20);

        assertThat(page.getItems()).extracting(AuditLogResponse::getEntityId).containsExactly(3L, 1L);
        assertThat(page.getItems().getLast().getMetadata()).containsEntry("size", 1);
    }

    private void save(AuditAction action, Long entityId, String metadata) {
        auditLogRepository.save(AuditLog.builder().actorId(actor.getId()).action(action)
                .entityType("TEST").entityId(entityId).metadata(metadata).build());
    }
}
