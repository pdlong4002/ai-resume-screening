package com.screenly.resume.service;

import org.springframework.core.io.Resource;

import java.io.InputStream;

public interface TikaExtractionService {

    /**
     * Trích xuất văn bản từ Spring Resource (PDF / DOCX) bằng Spring AI Tika Document Reader.
     *
     * @param resource Resource của file cần trích xuất
     * @return Văn bản thô đã được làm sạch cơ bản
     */
    String extractText(Resource resource);

    /**
     * Trích xuất văn bản từ InputStream (PDF / DOCX) bằng Apache Tika.
     *
     * @param inputStream Luồng dữ liệu của file
     * @return Văn bản thô đã được làm sạch cơ bản
     */
    String extractText(InputStream inputStream);
}
