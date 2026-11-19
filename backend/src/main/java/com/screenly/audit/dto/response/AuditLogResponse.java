package com.screenly.audit.dto.response;

import com.screenly.audit.enums.AuditAction;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.Map;

/** Một dòng nhật ký hoạt động cho trang Quản trị (N17, G101). Metadata không chứa nội dung / tên file CV (F7). */
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AuditLogResponse {
    private Long id;
    private Long actorId;
    /** Email người thực hiện; null nếu tài khoản đã bị xóa hoặc do hệ thống. */
    private String actorEmail;
    private AuditAction action;
    private String entityType;
    private Long entityId;
    private Map<String, Object> metadata;
    private Instant createdAt;
}
