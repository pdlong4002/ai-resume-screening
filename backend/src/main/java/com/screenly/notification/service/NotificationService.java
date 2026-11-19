package com.screenly.notification.service;

import com.screenly.common.dto.PageResponse;
import com.screenly.notification.dto.response.NotificationResponse;
import com.screenly.notification.enums.NotificationType;

import java.util.Map;

/** N5b (G84): thông báo in-app. Mọi thao tác đọc/đánh dấu chỉ trên thông báo của người đang đăng nhập. */
public interface NotificationService {

    /** Tạo thông báo cho một người dùng (gọi từ listener, trong transaction của hành động gây ra nó). */
    void notify(Long userId, NotificationType type, Long refId, Map<String, Object> metadata);

    PageResponse<NotificationResponse> getMyNotifications(int page, int size);

    long countMyUnread();

    NotificationResponse markRead(Long id);

    /** @return số thông báo vừa được đánh dấu đã đọc */
    int markAllRead();
}
