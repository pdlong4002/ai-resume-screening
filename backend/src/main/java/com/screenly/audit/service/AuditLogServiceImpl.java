package com.screenly.audit.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.screenly.audit.entity.AuditLog;
import com.screenly.audit.enums.AuditAction;
import com.screenly.audit.repository.AuditLogRepository;
import com.screenly.auth.entity.User;
import com.screenly.common.utils.FindAuthenticatedUser;
import com.screenly.common.utils.FindAuthenticatedUserImpl;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuditLogServiceImpl implements AuditLogService {

    /** Sự kiện nội bộ: actor được xác định ngay lúc gọi (còn SecurityContext), ghi DB sau khi commit. */
    record AuditEvent(Long actorId, AuditAction action, String entityType, Long entityId, Map<String, Object> metadata) {}

    private final AuditLogRepository auditLogRepository;
    private final ApplicationEventPublisher eventPublisher;
    private final FindAuthenticatedUser securityUtils;
    private final ObjectMapper objectMapper;

    @Override
    public void record(AuditAction action, String entityType, Long entityId, Map<String, Object> metadata) {
        try {
            eventPublisher.publishEvent(new AuditEvent(currentActorId(), action, entityType, entityId, metadata));
        } catch (Exception e) {
            log.warn("Failed to publish audit event {} for {}#{}: {}", action, entityType, entityId, e.getClass().getSimpleName());
        }
    }

    /** Chạy sau khi transaction của hành động commit (hoặc ngay lập tức nếu không có transaction). */
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onAuditEvent(AuditEvent event) {
        try {
            auditLogRepository.save(AuditLog.builder()
                    .actorId(event.actorId())
                    .action(event.action())
                    .entityType(event.entityType())
                    .entityId(event.entityId())
                    .metadata(event.metadata() == null || event.metadata().isEmpty()
                            ? null : objectMapper.writeValueAsString(event.metadata()))
                    .build());
        } catch (Exception e) {
            log.warn("Failed to write audit log {} for {}#{}: {}",
                    event.action(), event.entityType(), event.entityId(), e.getClass().getSimpleName());
        }
    }

    private Long currentActorId() {
        if (!FindAuthenticatedUserImpl.isAuthenticated()) {
            return null;
        }
        try {
            User user = securityUtils.getAuthenticatedUser();
            return user != null ? user.getId() : null;
        } catch (Exception e) {
            return null;
        }
    }
}
