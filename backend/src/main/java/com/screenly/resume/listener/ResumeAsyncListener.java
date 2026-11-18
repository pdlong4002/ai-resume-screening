package com.screenly.resume.listener;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.screenly.ai.client.LlmClient;
import com.screenly.ai.dto.ResumeStructuredData;
import com.screenly.ai.prompt.PromptTemplates;
import com.screenly.ai.service.SkillEvidenceVerifier;
import com.screenly.ai.service.StructuredDataValidator;
import com.screenly.ai.service.VectorStoreService;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.resume.repository.ResumeRepository;
import com.screenly.resume.service.ResumeTextQuality;
import com.screenly.resume.service.ScannedResumeTranscriber;
import com.screenly.resume.service.TikaExtractionService;
import com.screenly.storage.FileStorage;
import com.screenly.task.service.TaskTrackingService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.event.EventListener;
import org.springframework.core.io.Resource;
import org.springframework.scheduling.annotation.Async;
import com.screenly.resume.entity.ResumeSkill;
import com.screenly.resume.repository.ResumeSkillRepository;
import com.screenly.skill.entity.Skill;
import com.screenly.skill.service.SkillService;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Slf4j
@Component
@RequiredArgsConstructor
public class ResumeAsyncListener {

    private final ResumeRepository resumeRepository;
    private final FileStorage fileStorage;
    private final TikaExtractionService tikaExtractionService;
    private final LlmClient llmClient;
    private final StructuredDataValidator structuredDataValidator;
    private final VectorStoreService vectorStoreService;
    private final TaskTrackingService taskTrackingService;
    private final SkillService skillService;
    private final ResumeSkillRepository resumeSkillRepository;
    private final ObjectMapper objectMapper;
    private final ApplicationEventPublisher eventPublisher;
    private final ScannedResumeTranscriber scannedResumeTranscriber;

    /**
     * Lắng nghe Spring ApplicationEvent khi có hồ sơ mới được upload.
     */
    @Async("taskExecutor")
    @EventListener
    public void onResumeUploaded(ResumeUploadEvent event) {
        log.info("Received ResumeUploadEvent: resumeId={}, taskId={}", event.resumeId(), event.taskId());
        processResume(event.resumeId(), event.taskId());
    }

    /**
     * Phương thức xử lý trực tiếp bất đồng bộ cho tác vụ trích xuất CV.
     */
    @Async("taskExecutor")
    public void processResume(Long resumeId, Long taskId) {
        processResumeDirect(resumeId, taskId);
    }

    /**
     * Phương thức xử lý trích xuất CV trực tiếp (có thể gọi đồng bộ từ batch worker).
     */
    public void processResumeDirect(Long resumeId, Long taskId) {
        log.info("Starting direct resume processing: resumeId={}, taskId={}", resumeId, taskId);

        try {
            // 1. Cập nhật task sang RUNNING nếu có taskId
            if (taskId != null) {
                taskTrackingService.updateRunning(taskId);
            }

            Resume resume = resumeRepository.findById(resumeId).orElse(null);
            if (resume == null) {
                if (taskId != null) {
                    taskTrackingService.updateFailed(taskId, "Resume not found with id: " + resumeId);
                }
                return;
            }

            resume.setStatus(ResumeStatus.PROCESSING);
            resumeRepository.save(resume);

            // 2. Tika extract raw text từ file đã lưu
            Resource resource = fileStorage.loadAsResource(resume.getStorageKey());
            String rawText = tikaExtractionService.extractText(resource);
            resume.setRawText(rawText);
            resumeRepository.save(resume);

            // A8b (G45): PDF scan -> nhờ Gemini đọc thẳng file; được text tốt hơn thì dùng text đó
            String recovered = scannedResumeTranscriber.recoverIfUnreadable(resume, rawText);
            if (!Objects.equals(recovered, rawText)) {
                rawText = recovered;
                resume.setRawText(rawText);
                resumeRepository.save(resume);
            }

            // A8a (G44): vẫn không đọc được -> dừng sớm với thông báo rõ ràng, không gửi rác cho LLM
            ResumeTextQuality.requireReadable(rawText);

            // 3. LLM trích xuất JSON theo schema chống Prompt Injection
            String systemPrompt = PromptTemplates.RESUME_EXTRACTION_SYSTEM_PROMPT;
            String userPrompt = PromptTemplates.buildResumeExtractionUserPrompt(rawText);

            ResumeStructuredData rawExtracted = llmClient.extractJson(systemPrompt, userPrompt, ResumeStructuredData.class);

            // 4. Validate và chuẩn hóa schema dữ liệu
            ResumeStructuredData sanitized = structuredDataValidator.validateAndSanitize(rawExtracted);
            // G19: chỉ giữ đoạn trích bằng chứng THẬT SỰ có trong text CV (loại đoạn LLM bịa / sửa)
            sanitized = sanitized.withSkillEvidence(SkillEvidenceVerifier.verify(sanitized.skillEvidence(), rawText));
            String json = objectMapper.writeValueAsString(sanitized);
            resume.setParsedJson(json);
            resume.setTotalYearsExperience(sanitized.totalYearsExperience());

            // 5. Chuẩn hóa danh sách kỹ năng qua SkillService và lưu vào bảng nối resume_skills
            List<String> rawSkillsList = new ArrayList<>();
            if (sanitized.skills() != null) {
                if (sanitized.skills().languages() != null) rawSkillsList.addAll(sanitized.skills().languages());
                if (sanitized.skills().frameworks() != null) rawSkillsList.addAll(sanitized.skills().frameworks());
                if (sanitized.skills().databases() != null) rawSkillsList.addAll(sanitized.skills().databases());
                if (sanitized.skills().cloud() != null) rawSkillsList.addAll(sanitized.skills().cloud());
                if (sanitized.skills().tools() != null) rawSkillsList.addAll(sanitized.skills().tools());
                if (sanitized.skills().other() != null) rawSkillsList.addAll(sanitized.skills().other());
            }

            List<Skill> normalizedSkills = skillService.normalizeSkills(rawSkillsList);
            resumeSkillRepository.deleteByResumeId(resume.getId());
            if (!normalizedSkills.isEmpty()) {
                List<ResumeSkill> resumeSkills = normalizedSkills.stream()
                        .map(s -> ResumeSkill.builder()
                                .resumeId(resumeId)
                                .skillId(s.getId())
                                .build())
                        .toList();
                resumeSkillRepository.saveAll(resumeSkills);
                log.info("Persisted {} normalized skills for resumeId={}", resumeSkills.size(), resume.getId());
            }

            // 6. Index văn bản CV vào VectorStore để phục vụ Semantic Matching
            vectorStoreService.saveResume(
                    resume.getId(),
                    rawText,
                    Map.of(
                            "ownerId", resume.getOwnerId(),
                            "originalFilename", resume.getOriginalFilename()
                    )
            );

            // 7. Cập nhật trạng thái READY và hoàn tất task
            resume.setStatus(ResumeStatus.READY);
            resumeRepository.save(resume);
            if (taskId != null) {
                taskTrackingService.updateCompleted(taskId);
            }
            log.info("Resume processing finished successfully: resumeId={}, taskId={}", resumeId, taskId);

            // 8. N10a: bản mới của một CV cũ -> match lại với các JD bản cũ đã match (chạy nền, ở module matching)
            if (resume.getPreviousResumeId() != null) {
                eventPublisher.publishEvent(new ResumeVersionReadyEvent(resume.getId(), resume.getPreviousResumeId()));
            }

        } catch (Exception e) {
            log.error("Failed to process resume: resumeId={}, taskId={}", resumeId, taskId, e);
            if (taskId != null) {
                taskTrackingService.updateFailed(taskId, e.getMessage());
            }

            resumeRepository.findById(resumeId).ifPresent(r -> {
                r.setStatus(ResumeStatus.FAILED);
                resumeRepository.save(r);
            });
        }
    }
}
