package com.screenly.resume.listener;

/**
 * Phát ra khi một CV có bản cũ ({@code previousResumeId}) đã xử lý xong (READY), để module matching
 * match lại bản mới với các JD mà bản cũ đã match (N10a, G27).
 */
public record ResumeVersionReadyEvent(Long resumeId, Long previousResumeId) {
}
