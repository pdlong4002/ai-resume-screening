package com.screenly.resume.listener;

/**
 * Event published when a new resume has been uploaded and is ready for background parsing.
 */
public record ResumeUploadEvent(
        Long resumeId,
        Long taskId
) {}
