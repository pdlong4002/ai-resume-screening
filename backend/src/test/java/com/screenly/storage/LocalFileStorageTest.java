package com.screenly.storage;

import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.core.io.Resource;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

public class LocalFileStorageTest {

    private LocalFileStorage fileStorage;

    @TempDir
    Path tempDir;

    @BeforeEach
    void setUp() {
        fileStorage = new LocalFileStorage();
        ReflectionTestUtils.setField(fileStorage, "uploadDir", tempDir.toString());
        fileStorage.init();
    }

    @Test
    void store_ValidFile_SavesWithUniqueKey() throws IOException {
        MockMultipartFile file = new MockMultipartFile(
                "file", "sample_cv.pdf", "application/pdf", "dummy pdf content".getBytes()
        );

        String storageKey = fileStorage.store(file);
        assertNotNull(storageKey);
        assertTrue(storageKey.endsWith(".pdf"));
        assertNotEquals("sample_cv.pdf", storageKey); // Đổi tên file ngẫu nhiên

        Path savedPath = tempDir.resolve(storageKey);
        assertTrue(Files.exists(savedPath));
        assertEquals("dummy pdf content", Files.readString(savedPath));
    }

    @Test
    void loadAsResource_ExistingFile_ReturnsReadableResource() {
        MockMultipartFile file = new MockMultipartFile(
                "file", "sample_cv.pdf", "application/pdf", "dummy pdf content".getBytes()
        );

        String storageKey = fileStorage.store(file);
        Resource resource = fileStorage.loadAsResource(storageKey);

        assertNotNull(resource);
        assertTrue(resource.exists());
        assertTrue(resource.isReadable());
    }

    @Test
    void loadAsResource_NonExistingFile_ThrowsResumeNotFound() {
        AppException ex = assertThrows(AppException.class, () -> fileStorage.loadAsResource("non-existent-file.pdf"));
        assertEquals(ErrorCode.RESUME_NOT_FOUND, ex.getErrorCode());
    }

    @Test
    void delete_ExistingFile_RemovesFile() {
        MockMultipartFile file = new MockMultipartFile(
                "file", "sample_cv.pdf", "application/pdf", "dummy content".getBytes()
        );

        String storageKey = fileStorage.store(file);
        assertTrue(Files.exists(tempDir.resolve(storageKey)));

        fileStorage.delete(storageKey);
        assertFalse(Files.exists(tempDir.resolve(storageKey)));
    }

    @Test
    void loadAsResource_PathTraversalAttempt_ThrowsInvalidInput() {
        AppException ex = assertThrows(AppException.class, () -> fileStorage.loadAsResource("../../../etc/passwd"));
        assertEquals(ErrorCode.INVALID_INPUT, ex.getErrorCode());
    }

    @Test
    void projectRoot_FromBackendFolderNextToFrontend_IsRepoRoot() throws Exception {
        Path repo = Files.createDirectories(tempDir.resolve("repo"));
        Files.createDirectories(repo.resolve("frontend"));
        Path backend = Files.createDirectories(repo.resolve("backend"));

        assertEquals(repo.toAbsolutePath().normalize(), LocalFileStorage.projectRoot(backend));
        assertEquals(repo.toAbsolutePath().normalize(), LocalFileStorage.projectRoot(repo));
    }

    @Test
    void projectRoot_OtherFolder_StaysPut() throws Exception {
        Path app = Files.createDirectories(tempDir.resolve("app").resolve("backend")); // không có frontend bên cạnh

        assertEquals(app.toAbsolutePath().normalize(), LocalFileStorage.projectRoot(app));
    }
}
