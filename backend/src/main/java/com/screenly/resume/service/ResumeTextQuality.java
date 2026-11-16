package com.screenly.resume.service;

import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;

/**
 * Kiểm tra chất lượng text sau khi Tika đọc file CV (A8a, G44).
 * <p>
 * Nếu text quá ngắn (thường là PDF scan / ảnh) hoặc phần lớn là ký tự lỗi (font nhúng không giải mã được)
 * thì dừng sớm với thông báo rõ ràng, thay vì gửi rác cho LLM: vừa tốn token vừa cho ra dữ liệu bịa.
 */
public final class ResumeTextQuality {

    /** Số ký tự chữ/số tối thiểu: một CV thật hiếm khi ít hơn mức này. */
    static final int MIN_MEANINGFUL_CHARS = 150;
    /** Tỉ lệ tối đa của ký tự lỗi (U+FFFD, ký tự điều khiển, vùng private-use) trên tổng ký tự không trắng. */
    static final double MAX_GARBLED_RATIO = 0.20;

    public enum Verdict { OK, TOO_SHORT, GARBLED }

    private ResumeTextQuality() {
    }

    public static Verdict assess(String text) {
        if (text == null) {
            return Verdict.TOO_SHORT;
        }
        int meaningful = 0;
        int garbled = 0;
        int nonWhitespace = 0;
        for (int i = 0; i < text.length(); ) {
            int cp = text.codePointAt(i);
            i += Character.charCount(cp);
            if (Character.isWhitespace(cp)) {
                continue;
            }
            nonWhitespace++;
            if (isGarbled(cp)) {
                garbled++;
            } else if (Character.isLetterOrDigit(cp)) {
                meaningful++;
            }
        }
        if (nonWhitespace > 0 && (double) garbled / nonWhitespace > MAX_GARBLED_RATIO) {
            return Verdict.GARBLED;
        }
        return meaningful < MIN_MEANINGFUL_CHARS ? Verdict.TOO_SHORT : Verdict.OK;
    }

    /** Ném lỗi thân thiện nếu text không dùng được. */
    public static void requireReadable(String text) {
        switch (assess(text)) {
            case TOO_SHORT -> throw new AppException(ErrorCode.RESUME_TEXT_UNREADABLE,
                    "Could not read enough text from this file. It may be a scanned image or an empty document. "
                            + "Please upload a text-based PDF or DOCX.");
            case GARBLED -> throw new AppException(ErrorCode.RESUME_TEXT_UNREADABLE,
                    "The text in this file looks garbled (unsupported font or encoding). "
                            + "Please export the CV again as PDF or DOCX and re-upload it.");
            default -> {
                // OK
            }
        }
    }

    private static boolean isGarbled(int cp) {
        if (cp == 0xFFFD) {
            return true;
        }
        int type = Character.getType(cp);
        return type == Character.CONTROL || type == Character.PRIVATE_USE || type == Character.UNASSIGNED
                || type == Character.SURROGATE;
    }
}
