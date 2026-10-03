package com.screenly.resume.service;

import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ByteArrayResource;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.*;

public class TikaExtractionServiceTest {

    private TikaExtractionServiceImpl tikaExtractionService;

    @BeforeEach
    void setUp() {
        tikaExtractionService = new TikaExtractionServiceImpl();
    }

    @Test
    void extractText_FromInputStream_Success() {
        String content = "Senior Java Developer with 5 years experience\nSpring Boot, MySQL, Docker.";
        InputStream is = new ByteArrayInputStream(content.getBytes(StandardCharsets.UTF_8));

        String extracted = tikaExtractionService.extractText(is);
        assertNotNull(extracted);
        assertTrue(extracted.contains("Senior Java Developer"));
        assertTrue(extracted.contains("Spring Boot"));
    }

    @Test
    void extractText_FromResource_Success() {
        String content = "Candidate Profile: Nguyen Van A\nEducation: Bachelor of Computer Science";
        ByteArrayResource resource = new ByteArrayResource(content.getBytes(StandardCharsets.UTF_8), "resume.txt");

        String extracted = tikaExtractionService.extractText(resource);
        assertNotNull(extracted);
        assertTrue(extracted.contains("Nguyen Van A"));
    }

    @Test
    void cleanExtractedText_SanitizesNullBytesAndConsecutiveNewlines() {
        String dirtyText = "Hello\u0000World!\r\n\r\n\r\n\r\nLine    Two\u0000";
        String cleaned = tikaExtractionService.cleanExtractedText(dirtyText);
        assertFalse(cleaned.contains("\u0000"));
        assertFalse(cleaned.contains("\r"));
        assertTrue(cleaned.contains("HelloWorld!"));
        assertTrue(cleaned.contains("Line Two"));
    }

    @Test
    void extractText_EmptyContent_ThrowsInvalidInput() {
        ByteArrayResource emptyResource = new ByteArrayResource(new byte[0], "empty.pdf");

        AppException ex = assertThrows(AppException.class, () -> tikaExtractionService.extractText(emptyResource));
        assertEquals(ErrorCode.INVALID_INPUT, ex.getErrorCode());
    }

    @Test
    void extractText_NullInputStream_ThrowsInvalidInput() {
        AppException ex = assertThrows(AppException.class, () -> tikaExtractionService.extractText((InputStream) null));
        assertEquals(ErrorCode.INVALID_INPUT, ex.getErrorCode());
    }
}
