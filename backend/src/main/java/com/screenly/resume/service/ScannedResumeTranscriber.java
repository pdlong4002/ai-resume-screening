package com.screenly.resume.service;

import com.screenly.ai.client.LlmClient;
import com.screenly.ai.prompt.PromptTemplates;
import com.screenly.resume.entity.Resume;
import com.screenly.storage.FileStorage;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.MimeType;
import org.springframework.util.MimeTypeUtils;

import java.util.Locale;

/**
 * A8b (G45): phương án dự phòng khi Tika không đọc được chữ từ CV dạng PDF (thường là PDF scan / ảnh).
 * Gửi thẳng file PDF cho Gemini để chép lại chữ, rồi kiểm tra chất lượng lại như text thường (A8a).
 * Chỉ dùng cho PDF; lỗi gọi model hoặc kết quả vẫn kém thì giữ nguyên text của Tika để báo lỗi thân thiện như cũ.
 * Tắt bằng {@code screenly.ai.pdf-vision-fallback=false}. Không log nội dung CV.
 */
@Slf4j
@Service
public class ScannedResumeTranscriber {

    static final MimeType PDF = MimeTypeUtils.parseMimeType("application/pdf");

    private final LlmClient llmClient;
    private final FileStorage fileStorage;
    private final boolean enabled;

    public ScannedResumeTranscriber(LlmClient llmClient, FileStorage fileStorage,
                                    @Value("${screenly.ai.pdf-vision-fallback:true}") boolean enabled) {
        this.llmClient = llmClient;
        this.fileStorage = fileStorage;
        this.enabled = enabled;
    }

    /**
     * @return text đọc được (của Tika nếu đã ổn, hoặc bản Gemini chép lại nếu tốt hơn); không bao giờ ném lỗi
     */
    public String recoverIfUnreadable(Resume resume, String tikaText) {
        ResumeTextQuality.Verdict verdict = ResumeTextQuality.assess(tikaText);
        if (verdict == ResumeTextQuality.Verdict.OK || !enabled || !isPdf(resume)) {
            return tikaText;
        }

        try {
            String transcribed = llmClient.transcribeDocument(
                    PromptTemplates.RESUME_TRANSCRIPTION_SYSTEM_PROMPT,
                    PromptTemplates.RESUME_TRANSCRIPTION_USER_PROMPT,
                    fileStorage.loadAsResource(resume.getStorageKey()),
                    PDF);
            if (ResumeTextQuality.assess(transcribed) == ResumeTextQuality.Verdict.OK) {
                log.info("Recovered text of resume id={} with the PDF vision fallback (tika verdict={}, chars={})",
                        resume.getId(), verdict, transcribed.length());
                return transcribed.trim();
            }
            log.warn("PDF vision fallback still unreadable for resume id={} (tika verdict={})", resume.getId(), verdict);
        } catch (Exception e) {
            log.warn("PDF vision fallback failed for resume id={}: {}", resume.getId(), e.getClass().getSimpleName());
        }
        return tikaText;
    }

    static boolean isPdf(Resume resume) {
        String contentType = resume.getContentType();
        if (contentType != null && contentType.toLowerCase(Locale.ROOT).startsWith("application/pdf")) {
            return true;
        }
        String name = resume.getOriginalFilename();
        return name != null && name.toLowerCase(Locale.ROOT).endsWith(".pdf");
    }
}
