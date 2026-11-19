package com.screenly.jd.controller;

import com.screenly.common.dto.ApiResponse;
import com.screenly.jd.dto.request.OfferResponseRequest;
import com.screenly.jd.dto.response.JobApplicationResponse;
import com.screenly.jd.service.OfferService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** N18d: trả lời / rút offer. Gửi offer nằm ở POST /api/jds/applications/{id}/offers. Quyền kiểm tra ở service. */
@RestController
@RequestMapping("/api/offers")
@RequiredArgsConstructor
@Tag(name = "Offers", description = "Two-way job offers in the recruitment pipeline (N18)")
public class OfferController {

    private final OfferService offerService;

    @PostMapping("/{id}/withdraw")
    @Operation(summary = "Chủ tin rút offer đang chờ trả lời")
    public ResponseEntity<ApiResponse<JobApplicationResponse>> withdraw(@PathVariable("id") Long id) {
        return ResponseEntity.ok(ApiResponse.success(offerService.withdraw(id)));
    }

    @PostMapping("/{id}/respond")
    @Operation(summary = "Ứng viên nhận (→ Đã tuyển) hoặc từ chối (→ Đã loại) offer của mình")
    public ResponseEntity<ApiResponse<JobApplicationResponse>> respond(
            @PathVariable("id") Long id,
            @RequestBody @Valid OfferResponseRequest request) {
        return ResponseEntity.ok(ApiResponse.success(offerService.respond(id, request.getAccepted(), request.getReason())));
    }

    @PostMapping("/{id}/mark-response")
    @Operation(summary = "Chủ tin đánh dấu kết quả offer thay cho CV không có tài khoản ứng viên")
    public ResponseEntity<ApiResponse<JobApplicationResponse>> markResponse(
            @PathVariable("id") Long id,
            @RequestBody @Valid OfferResponseRequest request) {
        return ResponseEntity.ok(ApiResponse.success(offerService.markResponse(id, request.getAccepted())));
    }
}
