package com.screenly.audit.service;

import java.util.stream.Collectors;
import java.util.Set;
import java.util.Objects;
import com.fasterxml.jackson.core.type.TypeReference;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Page;
import com.screenly.common.dto.PageResponse;
import com.screenly.audit.dto.response.AuditLogResponse;
import com.screenly.auth.service.UserLookupService;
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
    private final UserLookupService userLookupService;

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

    /** Kích thước trang tối đa của Nhật ký hoạt động. */
    static final int MAX_PAGE_SIZE = 100;

    @Override
    @Transactional(readOnly = true)
    public PageResponse<AuditLogResponse> list(AuditAction action, int page, int size) {
        int safePage = Math.max(page, 1);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        PageRequest pageable = PageRequest.of(safePage - 1, safeSize);
        Page<AuditLog> result = action == null
                ? auditLogRepository.findAllByOrderByCreatedAtDescIdDesc(pageable)
                : auditLogRepository.findByActionOrderByCreatedAtDescIdDesc(action, pageable);

        Set<Long> actorIds = result.getContent().stream().map(AuditLog::getActorId)
                .filter(Objects::nonNull).collect(Collectors.toSet());
        Map<Long, String> emails = actorIds.isEmpty() ? Map.of() : userLookupService.findAllById(actorIds).stream()
                .collect(Collectors.toMap(User::getId, User::getEmail));

        return PageResponse.<AuditLogResponse>builder()
                .page(safePage)
                .size(safeSize)
                .totalElements(result.getTotalElements())
                .totalPages(result.getTotalPages())
                .items(result.getContent().stream().map(entry -> AuditLogResponse.builder()
                        .id(entry.getId())
                        .actorId(entry.getActorId())
                        .actorEmail(emails.get(entry.getActorId()))
                        .action(entry.getAction())
                        .entityType(entry.getEntityType())
                        .entityId(entry.getEntityId())
                        .metadata(readMetadata(entry.getMetadata()))
                        .createdAt(entry.getCreatedAt())
                        .build()).toList())
                .build();
    }

    private Map<String, Object> readMetadata(String json) {
        if (json == null || json.isBlank()) {
            return Map.of();
        }
        try {
            String value = json.trim();
            // Cột JSON map vào String: H2 (test) trả về chuỗi JSON có nháy bao ngoài
            if (value.startsWith("\"")) {
                value = objectMapper.readValue(value, String.class);
            }
            return objectMapper.readValue(value, new TypeReference<Map<String, Object>>() { });
        } catch (Exception e) {
            return Map.of();
        }
    }
}
