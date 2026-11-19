package com.screenly.notification.listener;

import com.screenly.jd.event.JobApplicationStatusChangedEvent;
import com.screenly.notification.enums.NotificationType;
import com.screenly.notification.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * N5b (G84): biến sự kiện của các module khác thành thông báo in-app.
 * Chạy đồng bộ trong transaction của hành động: đổi trạng thái thất bại thì không có thông báo lẻ.
 */
@Component
@RequiredArgsConstructor
public class NotificationEventListener {

    private final NotificationService notificationService;

    @EventListener
    public void onApplicationStatusChanged(JobApplicationStatusChangedEvent event) {
        Map<String, Object> metadata = new LinkedHashMap<>();
        metadata.put("jdId", event.jdId());
        metadata.put("jdTitle", event.jdTitle());
        metadata.put("from", String.valueOf(event.from()));
        metadata.put("to", event.to().name());
        notificationService.notify(event.candidateId(), NotificationType.APPLICATION_STATUS_CHANGED,
                event.applicationId(), metadata);
    }
}
