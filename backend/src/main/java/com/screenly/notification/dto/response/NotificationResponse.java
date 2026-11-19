package com.screenly.notification.dto.response;

import com.screenly.notification.enums.NotificationType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.Map;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NotificationResponse {
    private Long id;
    private NotificationType type;
    private Long refId;
    /** Dữ liệu để frontend dựng câu theo ngôn ngữ (ví dụ jdTitle, from, to). */
    private Map<String, Object> metadata;
    private boolean read;
    private Instant createdAt;
}
