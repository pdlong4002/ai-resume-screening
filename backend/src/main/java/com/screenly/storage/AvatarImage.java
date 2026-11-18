package com.screenly.storage;

import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Arrays;

/**
 * Ảnh đại diện hợp lệ (N14a, G95): chỉ JPG, PNG, WebP, tối đa 2MB. Định dạng xác định bằng byte đầu file
 * (magic bytes), không tin tên file hay content-type do trình duyệt gửi lên.
 *
 * @param bytes       nội dung ảnh
 * @param extension   đuôi file chuẩn ({@code jpg}, {@code png}, {@code webp})
 * @param contentType MIME type tương ứng để trả về khi xem ảnh
 */
public record AvatarImage(byte[] bytes, String extension, String contentType) {

    public static final long MAX_SIZE = 2 * 1024 * 1024; // 2MB

    private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF};
    private static final byte[] PNG = {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};
    private static final byte[] RIFF = {0x52, 0x49, 0x46, 0x46}; // "RIFF"
    private static final byte[] WEBP = {0x57, 0x45, 0x42, 0x50}; // "WEBP" ở byte 8..11

    public static AvatarImage from(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Please choose an image file");
        }
        if (file.getSize() > MAX_SIZE) {
            throw new AppException(ErrorCode.INVALID_INPUT, "The image must be 2MB or smaller");
        }
        try {
            return detect(file.getBytes());
        } catch (IOException e) {
            throw new AppException(ErrorCode.FILE_STORAGE_ERROR, "Could not read the uploaded image");
        }
    }

    static AvatarImage detect(byte[] bytes) {
        if (startsWith(bytes, 0, JPEG)) {
            return new AvatarImage(bytes, "jpg", "image/jpeg");
        }
        if (startsWith(bytes, 0, PNG)) {
            return new AvatarImage(bytes, "png", "image/png");
        }
        if (startsWith(bytes, 0, RIFF) && startsWith(bytes, 8, WEBP)) {
            return new AvatarImage(bytes, "webp", "image/webp");
        }
        throw new AppException(ErrorCode.INVALID_INPUT, "Only JPG, PNG or WebP images are allowed");
    }

    /** MIME type theo đuôi file đã lưu (đuôi do server đặt khi lưu, không do người dùng). */
    public static String contentTypeOf(String storageKey) {
        if (storageKey == null) {
            return "application/octet-stream";
        }
        if (storageKey.endsWith(".png")) {
            return "image/png";
        }
        if (storageKey.endsWith(".webp")) {
            return "image/webp";
        }
        return "image/jpeg";
    }

    private static boolean startsWith(byte[] bytes, int offset, byte[] prefix) {
        return bytes != null && bytes.length >= offset + prefix.length
                && Arrays.equals(Arrays.copyOfRange(bytes, offset, offset + prefix.length), prefix);
    }
}
