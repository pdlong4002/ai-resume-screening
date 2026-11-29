package com.screenly.jd.controller;

import com.screenly.common.dto.ApiResponse;
import com.screenly.jd.dto.MessageTemplateDto;
import com.screenly.jd.service.MessageTemplateService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** N38: mẫu tin nhắn cho ứng viên (RECRUITER / ADMIN, xem SecurityConfig). */
@RestController
@RequestMapping("/api/message-templates")
@RequiredArgsConstructor
@Tag(name = "Message templates", description = "Recruiter message templates for interview / offer / rejection (N38)")
public class MessageTemplateController {

    private final MessageTemplateService service;

    @GetMapping
    @Operation(summary = "Mẫu tin nhắn của tôi")
    public ResponseEntity<ApiResponse<List<MessageTemplateDto>>> list() {
        return ResponseEntity.ok(ApiResponse.success(service.list()));
    }

    @PostMapping
    @Operation(summary = "Tạo mẫu tin nhắn")
    public ResponseEntity<ApiResponse<MessageTemplateDto>> create(@RequestBody @Valid MessageTemplateDto request) {
        return ResponseEntity.ok(ApiResponse.success(service.create(request)));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Sửa mẫu tin nhắn")
    public ResponseEntity<ApiResponse<MessageTemplateDto>> update(@PathVariable("id") Long id,
                                                                  @RequestBody @Valid MessageTemplateDto request) {
        return ResponseEntity.ok(ApiResponse.success(service.update(id, request)));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Xóa mẫu tin nhắn")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable("id") Long id) {
        service.delete(id);
        return ResponseEntity.ok(ApiResponse.success("OK", null));
    }
}
