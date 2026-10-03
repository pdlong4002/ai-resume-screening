package com.screenly.storage;

import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import static org.junit.jupiter.api.Assertions.*;

public class FileValidatorTest {

    private FileValidator fileValidator;

    @BeforeEach
    void setUp() {
        fileValidator = new FileValidator();
    }

    @Test
    void validate_ValidPdf_Success() {
        byte[] validPdfContent = "%PDF-1.4 sample content".getBytes();
        MockMultipartFile file = new MockMultipartFile(
                "file", "my_cv.pdf", "application/pdf", validPdfContent
        );

        assertDoesNotThrow(() -> fileValidator.validate(file));
    }

    @Test
    void validate_ValidDocx_Success() {
        byte[] validDocxContent = new byte[]{0x50, 0x4B, 0x03, 0x04, 0x14, 0x00, 0x06, 0x00};
        MockMultipartFile file = new MockMultipartFile(
                "file", "my_cv.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", validDocxContent
        );

        assertDoesNotThrow(() -> fileValidator.validate(file));
    }

    @Test
    void validate_EmptyFile_ThrowsInvalidInput() {
        MockMultipartFile file = new MockMultipartFile(
                "file", "empty.pdf", "application/pdf", new byte[0]
        );

        AppException ex = assertThrows(AppException.class, () -> fileValidator.validate(file));
        assertEquals(ErrorCode.INVALID_INPUT, ex.getErrorCode());
    }

    @Test
    void validate_FileTooLarge_ThrowsFileTooLarge() {
        byte[] largeContent = new byte[(int) (FileValidator.MAX_FILE_SIZE + 1024)];
        // Add PDF magic bytes so it only fails on size
        System.arraycopy("%PDF".getBytes(), 0, largeContent, 0, 4);

        MockMultipartFile file = new MockMultipartFile(
                "file", "large.pdf", "application/pdf", largeContent
        );

        AppException ex = assertThrows(AppException.class, () -> fileValidator.validate(file));
        assertEquals(ErrorCode.FILE_TOO_LARGE, ex.getErrorCode());
    }

    @Test
    void validate_DisallowedExtension_ThrowsInvalidFileType() {
        byte[] content = "some malicious script".getBytes();
        MockMultipartFile file = new MockMultipartFile(
                "file", "malicious.exe", "application/octet-stream", content
        );

        AppException ex = assertThrows(AppException.class, () -> fileValidator.validate(file));
        assertEquals(ErrorCode.INVALID_FILE_TYPE, ex.getErrorCode());
    }

    @Test
    void validate_FakePdf_ThrowsInvalidFileType() {
        // Name is .pdf, but content is plain text without %PDF
        byte[] fakeContent = "This is not a pdf file at all".getBytes();
        MockMultipartFile file = new MockMultipartFile(
                "file", "fake.pdf", "application/pdf", fakeContent
        );

        AppException ex = assertThrows(AppException.class, () -> fileValidator.validate(file));
        assertEquals(ErrorCode.INVALID_FILE_TYPE, ex.getErrorCode());
    }

    @Test
    void validate_FakeDocx_ThrowsInvalidFileType() {
        // Name is .docx, but content lacks PK\x03\x04
        byte[] fakeContent = "Just plain text pretend docx".getBytes();
        MockMultipartFile file = new MockMultipartFile(
                "file", "fake.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", fakeContent
        );

        AppException ex = assertThrows(AppException.class, () -> fileValidator.validate(file));
        assertEquals(ErrorCode.INVALID_FILE_TYPE, ex.getErrorCode());
    }
}
