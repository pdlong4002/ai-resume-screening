package com.screenly.resume.service;

import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import lombok.extern.slf4j.Slf4j;
import org.apache.tika.Tika;
import org.springframework.ai.document.Document;
import org.springframework.ai.reader.tika.TikaDocumentReader;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.io.InputStream;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
public class TikaExtractionServiceImpl implements TikaExtractionService {

    private final Tika tika = new Tika();

    @Override
    public String extractText(Resource resource) {
        if (resource == null || !resource.exists()) {
            throw new AppException(ErrorCode.INVALID_INPUT, "File resource does not exist or is unreadable");
        }

        try {
            // Sử dụng Spring AI TikaDocumentReader
            TikaDocumentReader reader = new TikaDocumentReader(resource);
            List<Document> documents = reader.get();

            String rawText = documents.stream()
                    .map(Document::getText)
                    .filter(StringUtils::hasText)
                    .collect(Collectors.joining("\n\n"));

            // Nếu Spring AI reader không lấy được text, thử fallback qua Apache Tika trực tiếp
            if (!StringUtils.hasText(rawText)) {
                try (InputStream is = resource.getInputStream()) {
                    rawText = tika.parseToString(is);
                }
            }

            return cleanExtractedText(rawText);
        } catch (AppException e) {
            throw e;
        } catch (Exception e) {
            log.error("Error extracting text from resource: {}", resource.getFilename(), e);
            throw new AppException(ErrorCode.INVALID_INPUT, "Failed to read file content: " + e.getMessage());
        }
    }

    @Override
    public String extractText(InputStream inputStream) {
        if (inputStream == null) {
            throw new AppException(ErrorCode.INVALID_INPUT, "InputStream must not be null");
        }

        try {
            String rawText = tika.parseToString(inputStream);
            return cleanExtractedText(rawText);
        } catch (Exception e) {
            log.error("Error extracting text from InputStream via Apache Tika", e);
            throw new AppException(ErrorCode.INVALID_INPUT, "Failed to extract text from file: " + e.getMessage());
        }
    }

    /**
     * Làm sạch văn bản thô:
     * - Loại bỏ null bytes (\0, \u0000) chống lỗi MySQL utf8mb4.
     * - Chuẩn hóa ký tự xuống dòng (\r\n -> \n).
     * - Rút gọn khoảng trắng thừa và dòng trống liên tiếp.
     */
    String cleanExtractedText(String text) {
        if (!StringUtils.hasText(text)) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Document is empty or does not contain a text layer");
        }

        String cleaned = text.replace("\u0000", "")
                .replace("\r\n", "\n")
                .replace("\r", "\n")
                .replaceAll("[ \t]+", " ")
                .replaceAll("\n{3,}", "\n\n")
                .trim();

        if (cleaned.isBlank()) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Document does not contain valid text content");
        }

        log.info("Extracted and cleaned text successfully, length: {} characters", cleaned.length());
        return cleaned;
    }
}
