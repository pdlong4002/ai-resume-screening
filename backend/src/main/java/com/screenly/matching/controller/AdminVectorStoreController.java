package com.screenly.matching.controller;

import com.screenly.common.dto.ApiResponse;
import com.screenly.matching.dto.response.ReindexResponse;
import com.screenly.matching.service.VectorReindexService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Công cụ vận hành vector store, chỉ ADMIN (quy tắc /api/admin/** trong SecurityConfig). */
@RestController
@RequestMapping("/api/admin/vector-store")
@RequiredArgsConstructor
@Tag(name = "Admin: Vector store", description = "Re-index resumes and job descriptions into the vector store")
public class AdminVectorStoreController {

    private final VectorReindexService vectorReindexService;

    @PostMapping("/reindex")
    @Operation(summary = "Re-index every READY resume and every JD into the vector store in the background (F1c)")
    public ResponseEntity<ApiResponse<ReindexResponse>> reindex() {
        return ResponseEntity.status(HttpStatus.ACCEPTED)
                .body(ApiResponse.success("Vector store reindex started", vectorReindexService.startReindex()));
    }
}
