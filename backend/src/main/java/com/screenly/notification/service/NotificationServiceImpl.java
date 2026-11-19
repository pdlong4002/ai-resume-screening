package com.screenly.notification.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.screenly.common.dto.PageResponse;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.common.utils.FindAuthenticatedUser;
import com.screenly.notification.dto.response.NotificationResponse;
import com.screenly.notification.entity.Notification;
import com.screenly.notification.enums.NotificationType;
import com.screenly.notification.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationServiceImpl implements NotificationService {

    static final int MAX_PAGE_SIZE = 50;

    private final NotificationRepository notificationRepository;
    private final FindAuthenticatedUser securityUtils;
    private final ObjectMapper objectMapper;

    @Override
    @Transactional
    public void notify(Long userId, NotificationType type, Long refId, Map<String, Object> metadata) {
        String json = null;
        if (metadata != null && !metadata.isEmpty()) {
            try {
                json = objectMapper.writeValueAsString(metadata);
            } catch (Exception e) {
                log.warn("Failed to serialize notification metadata for type={}: {}", type, e.getClass().getSimpleName());
            }
        }
        notificationRepository.save(Notification.builder()
                .userId(userId)
                .type(type)
                .refId(refId)
                .metadata(json)
                .build());
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<NotificationResponse> getMyNotifications(int page, int size) {
        Long userId = securityUtils.getAuthenticatedUser().getId();
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        int safePage = Math.max(page, 1);
        Page<NotificationResponse> result = notificationRepository
                .findByUserIdOrderByCreatedAtDescIdDesc(userId, PageRequest.of(safePage - 1, safeSize))
                .map(this::toResponse);
        return PageResponse.fromPage(result);
    }

    @Override
    @Transactional(readOnly = true)
    public long countMyUnread() {
        return notificationRepository.countByUserIdAndReadAtIsNull(securityUtils.getAuthenticatedUser().getId());
    }

    @Override
    @Transactional
    public NotificationResponse markRead(Long id) {
        Long userId = securityUtils.getAuthenticatedUser().getId();
        // Thông báo của người khác cũng báo "không tìm thấy" để không lộ id
        Notification notification = notificationRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new AppException(ErrorCode.NOTIFICATION_NOT_FOUND, "Notification not found"));
        if (notification.getReadAt() == null) {
            notification.setReadAt(Instant.now());
            notification = notificationRepository.save(notification);
        }
        return toResponse(notification);
    }

    @Override
    @Transactional
    public int markAllRead() {
        return notificationRepository.markAllRead(securityUtils.getAuthenticatedUser().getId(), Instant.now());
    }

    private NotificationResponse toResponse(Notification n) {
        return NotificationResponse.builder()
                .id(n.getId())
                .type(n.getType())
                .refId(n.getRefId())
                .metadata(readMetadata(n.getMetadata()))
                .read(n.getReadAt() != null)
                .createdAt(n.getCreatedAt())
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
