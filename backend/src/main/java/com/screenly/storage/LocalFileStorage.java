package com.screenly.storage;

import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

@Slf4j
@Service
public class LocalFileStorage implements FileStorage {

    @Value("${screenly.storage.upload-dir:./uploads/resumes}")
    private String uploadDir;

    private Path rootLocation;

    @PostConstruct
    public void init() {
        try {
            Path configured = Paths.get(uploadDir);
            this.rootLocation = (configured.isAbsolute() ? configured : projectRoot(Paths.get("")).resolve(configured))
                    .toAbsolutePath().normalize();
            Files.createDirectories(this.rootLocation);
            log.info("Initialized local file storage at: {}", this.rootLocation);
        } catch (IOException e) {
            log.error("Failed to initialize storage directory: {}", uploadDir, e);
            throw new AppException(ErrorCode.FILE_STORAGE_ERROR, "Cannot initialize local file storage");
        }
    }

    /**
     * Thư mục gốc để tính đường dẫn upload tương đối: chạy từ {@code backend/} (bên cạnh có {@code frontend/})
     * thì lấy thư mục cha, để file CV luôn nằm ở {@code uploads/} của gốc repo dù chạy từ đâu (giống {@code .env}).
     * Môi trường khác (Docker, server) thì giữ thư mục hiện tại; ở đó nên đặt STORAGE_UPLOAD_DIR tuyệt đối.
     */
    static Path projectRoot(Path workingDir) {
        Path cwd = workingDir.toAbsolutePath().normalize();
        Path parent = cwd.getParent();
        boolean insideBackend = cwd.getFileName() != null && "backend".equals(cwd.getFileName().toString())
                && parent != null && Files.isDirectory(parent.resolve("frontend"));
        return insideBackend ? parent : cwd;
    }

    @Override
    public String store(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Cannot store an empty file");
        }

        String originalFilename = StringUtils.cleanPath(file.getOriginalFilename() != null ? file.getOriginalFilename() : "");
        String extension = "";
        int dotIndex = originalFilename.lastIndexOf('.');
        if (dotIndex >= 0) {
            extension = originalFilename.substring(dotIndex).toLowerCase();
        }

        // Đổi tên file ngẫu nhiên bằng UUID để tránh trùng lặp và path traversal
        String storageKey = UUID.randomUUID() + extension;
        Path destinationFile = this.rootLocation.resolve(storageKey).normalize().toAbsolutePath();

        // Kiểm tra chống Path Traversal
        if (!destinationFile.getParent().equals(this.rootLocation)) {
            log.warn("Path traversal attempt detected with filename: {}", originalFilename);
            throw new AppException(ErrorCode.FILE_STORAGE_ERROR, "Cannot store file outside configured directory");
        }

        try (InputStream inputStream = file.getInputStream()) {
            Files.copy(inputStream, destinationFile, StandardCopyOption.REPLACE_EXISTING);
            log.info("Stored file successfully: original='{}', storageKey='{}'", originalFilename, storageKey);
            return storageKey;
        } catch (IOException e) {
            log.error("Failed to store file: {}", originalFilename, e);
            throw new AppException(ErrorCode.FILE_STORAGE_ERROR);
        }
    }

    @Override
    public Resource loadAsResource(String storageKey) {
        if (!StringUtils.hasText(storageKey)) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Storage key cannot be blank");
        }

        try {
            Path file = this.rootLocation.resolve(storageKey).normalize().toAbsolutePath();
            if (!file.startsWith(this.rootLocation)) {
                log.warn("Path traversal attempt detected with storageKey: {}", storageKey);
                throw new AppException(ErrorCode.INVALID_INPUT, "Invalid storage key");
            }

            Resource resource = new UrlResource(file.toUri());
            if (resource.exists() && resource.isReadable()) {
                return resource;
            } else {
                log.warn("File not found or unreadable: {}", storageKey);
                throw new AppException(ErrorCode.RESUME_NOT_FOUND, "File not found on storage");
            }
        } catch (MalformedURLException e) {
            log.error("Malformed URL for storageKey: {}", storageKey, e);
            throw new AppException(ErrorCode.FILE_STORAGE_ERROR, "Error reading file resource");
        }
    }

    @Override
    public void delete(String storageKey) {
        if (!StringUtils.hasText(storageKey)) {
            return;
        }

        try {
            Path file = this.rootLocation.resolve(storageKey).normalize().toAbsolutePath();
            if (!file.startsWith(this.rootLocation)) {
                log.warn("Path traversal attempt detected while deleting storageKey: {}", storageKey);
                throw new AppException(ErrorCode.INVALID_INPUT, "Invalid storage key");
            }

            Files.deleteIfExists(file);
            log.info("Deleted file successfully: {}", storageKey);
        } catch (IOException e) {
            log.error("Failed to delete file: {}", storageKey, e);
            throw new AppException(ErrorCode.FILE_STORAGE_ERROR, "Failed to delete file from storage");
        }
    }

    public Path getRootLocation() {
        return rootLocation;
    }
}
