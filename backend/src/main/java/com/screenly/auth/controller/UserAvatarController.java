package com.screenly.auth.controller;

import com.screenly.auth.dto.response.UserResponse;
import com.screenly.auth.service.AvatarService;
import com.screenly.common.dto.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.time.Duration;

/** Ảnh đại diện (N14a, G95). Công tắc cho nhà tuyển dụng xem ảnh nằm trong {@code PUT /api/auth/profile}. */
@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@Tag(name = "User avatar", description = "Upload, view and remove profile pictures")
public class UserAvatarController {

    private final AvatarService avatarService;

    @PostMapping(value = "/me/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Upload or replace my profile picture (JPG, PNG or WebP, up to 2MB)")
    public ResponseEntity<ApiResponse<UserResponse>> upload(@RequestParam("file") MultipartFile file) {
        return ResponseEntity.ok(ApiResponse.success("Avatar updated", avatarService.upload(file)));
    }

    @DeleteMapping("/me/avatar")
    @Operation(summary = "Remove my profile picture")
    public ResponseEntity<ApiResponse<UserResponse>> remove() {
        return ResponseEntity.ok(ApiResponse.success("Avatar removed", avatarService.remove()));
    }

    @GetMapping("/{id}/avatar")
    @Operation(summary = "View a profile picture (yourself, ADMIN, or a recruiter the candidate allows)")
    public ResponseEntity<Resource> view(@PathVariable Long id) {
        AvatarService.AvatarFile file = avatarService.load(id);
        // private: ảnh có kiểm tra quyền, không cho proxy dùng chung lưu lại; URL có tham số phiên bản nên cache được
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(file.contentType()))
                .cacheControl(CacheControl.maxAge(Duration.ofHours(1)).cachePrivate())
                .header("X-Content-Type-Options", "nosniff")
                .body(file.resource());
    }
}
