package com.screenly.storage;

import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Lưu ảnh đại diện trên đĩa (N14a, G95), thư mục riêng với CV ({@code uploads/avatars} ở gốc repo).
 * Tên file do server đặt (UUID + đuôi theo định dạng thật), nên không thể path traversal qua tên file.
 */
@Slf4j
@Service
public class AvatarStorage {

    private static final Pattern KEY = Pattern.compile("[0-9a-f-]{36}\\.(jpg|png|webp)");

    @Value("${screenly.storage.avatar-dir:./uploads/avatars}")
    private String avatarDir;

    private Path root;

    @PostConstruct
    void init() {
        try {
            Path configured = Paths.get(avatarDir);
            root = (configured.isAbsolute() ? configured : LocalFileStorage.projectRoot(Paths.get("")).resolve(configured))
                    .toAbsolutePath().normalize();
            Files.createDirectories(root);
        } catch (IOException e) {
            throw new AppException(ErrorCode.FILE_STORAGE_ERROR, "Cannot initialize avatar storage");
        }
    }

    public String store(AvatarImage image) {
        String key = UUID.randomUUID() + "." + image.extension();
        try {
            Files.write(root.resolve(key), image.bytes());
            return key;
        } catch (IOException e) {
            log.error("Failed to store avatar", e);
            throw new AppException(ErrorCode.FILE_STORAGE_ERROR, "Could not save the image");
        }
    }

    public Resource load(String key) {
        Path file = resolve(key);
        if (file == null || !Files.isReadable(file)) {
            throw new AppException(ErrorCode.USER_NOT_FOUND, "Avatar not found");
        }
        return new FileSystemResource(file);
    }

    public void delete(String key) {
        Path file = resolve(key);
        if (file == null) {
            return;
        }
        try {
            Files.deleteIfExists(file);
        } catch (IOException e) {
            log.warn("Failed to delete avatar file: {}", e.getClass().getSimpleName());
        }
    }

    private Path resolve(String key) {
        if (!StringUtils.hasText(key) || !KEY.matcher(key).matches()) {
            return null;
        }
        return root.resolve(key).normalize();
    }
}
