package com.screenly.audit.service;

import com.screenly.audit.dto.response.AuditLogResponse;
import com.screenly.common.dto.PageResponse;
import com.screenly.audit.enums.AuditAction;

import java.util.Map;

/**
 * Ghi audit log cho các hành động quan trọng (F7).
 * Log được ghi SAU KHI transaction của hành động commit; hành động bị rollback thì không có log.
 * Lỗi khi ghi log không bao giờ làm hỏng hành động chính.
 */
public interface AuditLogService {

    /**
     * @param entityType loại đối tượng, ví dụ "RESUME", "SCREENING", "SCREENING_ITEM"
     * @param metadata   thông tin phụ nhỏ (id, số lượng, trạng thái). Không truyền nội dung / tên file CV.
     */
    void record(AuditAction action, String entityType, Long entityId, Map<String, Object> metadata);

    /** N17: nhật ký cho trang Quản trị, mới nhất trước; {@code action} null = mọi loại. */
    PageResponse<AuditLogResponse> list(AuditAction action, int page, int size);
}
