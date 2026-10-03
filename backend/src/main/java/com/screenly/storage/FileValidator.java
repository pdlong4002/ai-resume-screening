package com.screenly.storage;

import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.util.Arrays;
import java.util.Set;

@Slf4j
@Component
public class FileValidator {

    public static final long MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

    private static final byte[] PDF_MAGIC_BYTES = new byte[]{0x25, 0x50, 0x44, 0x46}; // "%PDF"
    private static final byte[] DOCX_MAGIC_BYTES = new byte[]{0x50, 0x4B, 0x03, 0x04}; // "PK\x03\x04" (ZIP)

    private static final Set<String> ALLOWED_MIME_TYPES = Set.of(
            "application/pdf",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "application/x-tika-ooxml",
            "application/octet-stream" // Một số trình duyệt gửi docx dưới dạng octet-stream, sẽ kiểm tra kỹ qua magic bytes
    );

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("pdf", "docx");

    /**
     * Xác thực toàn diện file upload: dung lượng <= 5MB, định dạng extension, MIME type và Magic Bytes thực tế.
     * Ném AppException tương ứng nếu không hợp lệ.
     */
    public void validate(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Uploaded file must not be empty");
        }

        // 1. Kiểm tra kích thước file (tối đa 5MB)
        if (file.getSize() > MAX_FILE_SIZE) {
            log.warn("File rejected: size {} exceeds max allowed 5MB", file.getSize());
            throw new AppException(ErrorCode.FILE_TOO_LARGE);
        }

        // 2. Kiểm tra phần mở rộng file (Extension)
        String originalFilename = file.getOriginalFilename();
        if (!StringUtils.hasText(originalFilename) || !originalFilename.contains(".")) {
            throw new AppException(ErrorCode.INVALID_FILE_TYPE, "Invalid filename or missing extension");
        }

        String extension = originalFilename.substring(originalFilename.lastIndexOf('.') + 1).toLowerCase();
        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            log.warn("File rejected: extension '.{}' is not allowed", extension);
            throw new AppException(ErrorCode.INVALID_FILE_TYPE);
        }

        // 3. Kiểm tra MIME type gửi lên
        String contentType = file.getContentType();
        if (contentType != null && !ALLOWED_MIME_TYPES.contains(contentType.toLowerCase())) {
            log.warn("File rejected: MIME type '{}' is not supported", contentType);
            throw new AppException(ErrorCode.INVALID_FILE_TYPE);
        }

        // 4. Kiểm tra Magic Bytes thực tế từ nội dung file
        validateMagicBytes(file, extension);
    }

    private void validateMagicBytes(MultipartFile file, String extension) {
        byte[] header = new byte[4];
        try (InputStream inputStream = file.getInputStream()) {
            int bytesRead = inputStream.readNBytes(header, 0, 4);
            if (bytesRead < 4) {
                log.warn("File rejected: unable to read magic bytes (file too short)");
                throw new AppException(ErrorCode.INVALID_FILE_TYPE, "File content is corrupted or too short");
            }
        } catch (IOException e) {
            log.error("Failed to read file stream for magic bytes check", e);
            throw new AppException(ErrorCode.FILE_STORAGE_ERROR, "Failed to read file content for validation");
        }

        if ("pdf".equals(extension)) {
            if (!Arrays.equals(header, PDF_MAGIC_BYTES)) {
                log.warn("File rejected: extension is .pdf but magic bytes do not match %PDF");
                throw new AppException(ErrorCode.INVALID_FILE_TYPE, "File content is not a valid PDF");
            }
        } else if ("docx".equals(extension)) {
            if (!Arrays.equals(header, DOCX_MAGIC_BYTES)) {
                log.warn("File rejected: extension is .docx but magic bytes do not match ZIP signature PK\\x03\\x04");
                throw new AppException(ErrorCode.INVALID_FILE_TYPE, "File content is not a valid DOCX");
            }
        } else {
            throw new AppException(ErrorCode.INVALID_FILE_TYPE);
        }
    }
}
