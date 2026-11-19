package com.screenly.audit.controller;

import com.screenly.audit.dto.response.AuditLogResponse;
import com.screenly.audit.enums.AuditAction;
import com.screenly.audit.service.AuditLogService;
import com.screenly.common.dto.ApiResponse;
import com.screenly.common.dto.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Nhật ký hoạt động cho ADMIN (N17, G101). {@code /api/admin/**} chỉ ADMIN (SecurityConfig). */
@RestController
@RequestMapping("/api/admin/audit-logs")
@RequiredArgsConstructor
@Tag(name = "Admin: Audit log", description = "Read the activity log")
public class AdminAuditLogController {

    private final AuditLogService auditLogService;

    @GetMapping
    @Operation(summary = "List audit log entries, newest first (optional filter by action)")
    public ResponseEntity<ApiResponse<PageResponse<AuditLogResponse>>> list(
            @RequestParam(required = false) AuditAction action,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.success(auditLogService.list(action, page, size)));
    }
}
