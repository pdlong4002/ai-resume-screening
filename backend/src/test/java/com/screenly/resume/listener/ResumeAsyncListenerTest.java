package com.screenly.resume.listener;

import static org.junit.jupiter.api.Assertions.assertTrue;
import org.mockito.ArgumentCaptor;
import org.springframework.util.MimeType;
import com.screenly.resume.service.ScannedResumeTranscriber;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.screenly.ai.client.LlmClient;
import com.screenly.ai.dto.ResumeStructuredData;
import com.screenly.ai.dto.SkillsDto;
import com.screenly.ai.service.StructuredDataValidator;
import com.screenly.ai.service.VectorStoreService;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.resume.repository.ResumeRepository;
import com.screenly.resume.repository.ResumeSkillRepository;
import com.screenly.skill.service.SkillService;
import com.screenly.resume.service.TikaExtractionService;
import com.screenly.storage.FileStorage;
import com.screenly.task.service.TaskTrackingService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class ResumeAsyncListenerTest {

    /** CV giả có độ dài thực tế (đủ qua kiểm tra chất lượng text của G44). */
    private static final String CV_TEXT = """
            Alice Nguyen - Backend Developer. Email: alice@example.com
            Experience: 3 years building REST APIs with Java and Spring Boot at Acme Corp.
            Designed MySQL schemas, wrote integration tests, deployed services with Docker.
            Education: Bachelor of Computer Science, Hanoi University of Science and Technology.
            Skills: Java, Spring Boot, MySQL, Docker, Git.
            """;

    @Mock
    private ResumeRepository resumeRepository;

    @Mock
    private FileStorage fileStorage;

    @Mock
    private TikaExtractionService tikaExtractionService;

    @Mock
    private LlmClient llmClient;

    @Mock
    private StructuredDataValidator structuredDataValidator;

    @Mock
    private VectorStoreService vectorStoreService;

    @Mock
    private TaskTrackingService taskTrackingService;

    @Mock
    private SkillService skillService;

    @Mock
    private ResumeSkillRepository resumeSkillRepository;

    @Mock
    private ApplicationEventPublisher eventPublisher;

    private final ObjectMapper objectMapper = new ObjectMapper();

    private ResumeAsyncListener listener;

    @BeforeEach
    void setUp() {
        listener = new ResumeAsyncListener(
                resumeRepository,
                fileStorage,
                tikaExtractionService,
                llmClient,
                structuredDataValidator,
                vectorStoreService,
                taskTrackingService,
                skillService,
                resumeSkillRepository,
                objectMapper,
                eventPublisher,
                new ScannedResumeTranscriber(llmClient, fileStorage, true)
        );
    }

    @Test
    void processResume_Success() {
        Long resumeId = 1L;
        Long taskId = 100L;

        Resume resume = Resume.builder()
                .id(resumeId)
                .ownerId(10L)
                .originalFilename("cv.pdf")
                .storageKey("key-123.pdf")
                .status(ResumeStatus.UPLOADED)
                .build();

        when(resumeRepository.findById(resumeId)).thenReturn(Optional.of(resume));
        when(fileStorage.loadAsResource("key-123.pdf")).thenReturn(new ByteArrayResource("sample content".getBytes()));
        when(tikaExtractionService.extractText(any(Resource.class))).thenReturn(CV_TEXT);

        ResumeStructuredData mockData = new ResumeStructuredData(
                "Alice",
                "alice@example.com",
                List.of(),
                List.of(),
                List.of(),
                new SkillsDto(List.of("Java"), List.of("Spring"), List.of("MySQL"), List.of(), List.of(), List.of()),
                List.of(),
                3.0,
                "BACHELOR"
        );
        when(llmClient.extractJson(anyString(), anyString(), eq(ResumeStructuredData.class))).thenReturn(mockData);
        when(structuredDataValidator.validateAndSanitize(any(ResumeStructuredData.class))).thenReturn(mockData);

        listener.processResume(resumeId, taskId);

        verify(taskTrackingService).updateRunning(taskId);
        verify(vectorStoreService).saveResume(eq(resumeId), eq(CV_TEXT), anyMap());
        verify(taskTrackingService).updateCompleted(taskId);
        assertEquals(ResumeStatus.READY, resume.getStatus());
        // Bản đầu tiên (không có bản cũ) -> không match lại gì (N10a)
        verify(eventPublisher, never()).publishEvent(any(Object.class));
    }

    @Test
    void processResume_NewVersionOfOldResume_PublishesVersionReadyEvent() {
        Resume resume = Resume.builder()
                .id(2L).ownerId(10L).previousResumeId(1L)
                .originalFilename("cv_v2.pdf").storageKey("key-v2.pdf").status(ResumeStatus.UPLOADED)
                .build();
        ResumeStructuredData data = new ResumeStructuredData("Alice", "alice@example.com", List.of(), List.of(),
                List.of(), new SkillsDto(List.of("Java"), List.of(), List.of(), List.of(), List.of(), List.of()),
                List.of(), 3.0, "BACHELOR");
        when(resumeRepository.findById(2L)).thenReturn(Optional.of(resume));
        when(fileStorage.loadAsResource("key-v2.pdf")).thenReturn(new ByteArrayResource("x".getBytes()));
        when(tikaExtractionService.extractText(any(Resource.class))).thenReturn(CV_TEXT);
        when(llmClient.extractJson(anyString(), anyString(), eq(ResumeStructuredData.class))).thenReturn(data);
        when(structuredDataValidator.validateAndSanitize(any(ResumeStructuredData.class))).thenReturn(data);

        listener.processResumeDirect(2L, 200L);

        assertEquals(ResumeStatus.READY, resume.getStatus());
        verify(eventPublisher).publishEvent(new ResumeVersionReadyEvent(2L, 1L));
    }

    @Test
    void onResumeUploaded_EventTrigger_Success() {
        Long resumeId = 1L;
        Long taskId = 100L;

        Resume resume = Resume.builder()
                .id(resumeId)
                .ownerId(10L)
                .originalFilename("cv.pdf")
                .storageKey("key-123.pdf")
                .status(ResumeStatus.UPLOADED)
                .build();

        when(resumeRepository.findById(resumeId)).thenReturn(Optional.of(resume));
        when(fileStorage.loadAsResource("key-123.pdf")).thenReturn(new ByteArrayResource("sample content".getBytes()));
        when(tikaExtractionService.extractText(any(Resource.class))).thenReturn(CV_TEXT);

        ResumeStructuredData mockData = new ResumeStructuredData(
                "Alice",
                "alice@example.com",
                List.of(),
                List.of(),
                List.of(),
                new SkillsDto(List.of("Java"), List.of("Spring"), List.of("MySQL"), List.of(), List.of(), List.of()),
                List.of(),
                3.0,
                "BACHELOR"
        );
        when(llmClient.extractJson(anyString(), anyString(), eq(ResumeStructuredData.class))).thenReturn(mockData);
        when(structuredDataValidator.validateAndSanitize(any(ResumeStructuredData.class))).thenReturn(mockData);

        // Test event handling
        listener.onResumeUploaded(new ResumeUploadEvent(resumeId, taskId));

        verify(taskTrackingService).updateRunning(taskId);
        verify(vectorStoreService).saveResume(eq(resumeId), eq(CV_TEXT), anyMap());
        verify(taskTrackingService).updateCompleted(taskId);
        assertEquals(ResumeStatus.READY, resume.getStatus());
    }

    @Test
    void processResume_ScannedPdfWithAlmostNoText_FailsEarly_WithoutCallingLlm() {
        Long resumeId = 1L;
        Long taskId = 100L;
        Resume resume = Resume.builder()
                .id(resumeId)
                .ownerId(10L)
                .originalFilename("scan.pdf")
                .storageKey("scan.pdf")
                .status(ResumeStatus.UPLOADED)
                .build();
        when(resumeRepository.findById(resumeId)).thenReturn(Optional.of(resume));
        when(fileStorage.loadAsResource("scan.pdf")).thenReturn(new ByteArrayResource("x".getBytes()));
        when(tikaExtractionService.extractText(any(Resource.class))).thenReturn("Page 1    Page 2");

        listener.processResume(resumeId, taskId);

        verify(taskTrackingService).updateFailed(eq(taskId), contains("scanned image"));
        verify(llmClient, never()).extractJson(anyString(), anyString(), any());
        assertEquals(ResumeStatus.FAILED, resume.getStatus());
    }

    /** A8b (G45): PDF scan, Gemini chép lại được chữ -> dùng text đó cho cả pipeline thay vì báo lỗi. */
    @Test
    void processResume_ScannedPdf_UsesVisionTranscription() {
        Long resumeId = 1L;
        Long taskId = 100L;
        Resume resume = Resume.builder()
                .id(resumeId)
                .ownerId(10L)
                .originalFilename("scan.pdf")
                .contentType("application/pdf")
                .storageKey("scan.pdf")
                .status(ResumeStatus.UPLOADED)
                .build();
        String transcribed = "Experience\n" + "Backend developer building payment APIs with Java and Spring Boot. ".repeat(5);
        when(resumeRepository.findById(resumeId)).thenReturn(Optional.of(resume));
        when(fileStorage.loadAsResource("scan.pdf")).thenReturn(new ByteArrayResource("%PDF".getBytes()));
        when(tikaExtractionService.extractText(any(Resource.class))).thenReturn("Page 1    Page 2");
        when(llmClient.transcribeDocument(anyString(), anyString(), any(Resource.class), any(MimeType.class)))
                .thenReturn(transcribed);
        ResumeStructuredData data = new ResumeStructuredData("Scan Candidate", "scan@example.com", List.of(), List.of(),
                List.of(), null, List.of(), 2.0, "Bachelor", List.of());
        when(llmClient.extractJson(anyString(), anyString(), eq(ResumeStructuredData.class))).thenReturn(data);
        when(structuredDataValidator.validateAndSanitize(any(ResumeStructuredData.class))).thenReturn(data);

        listener.processResume(resumeId, taskId);

        ArgumentCaptor<String> userPrompt = ArgumentCaptor.forClass(String.class);
        verify(llmClient).extractJson(anyString(), userPrompt.capture(), eq(ResumeStructuredData.class));
        assertTrue(userPrompt.getValue().contains("payment APIs"));
        assertEquals(transcribed.trim(), resume.getRawText());
        assertEquals(ResumeStatus.READY, resume.getStatus());
    }

    @Test
    void processResume_ResumeNotFound() {
        Long resumeId = 999L;
        Long taskId = 200L;

        when(resumeRepository.findById(resumeId)).thenReturn(Optional.empty());

        listener.processResume(resumeId, taskId);

        verify(taskTrackingService).updateRunning(taskId);
        verify(taskTrackingService).updateFailed(eq(taskId), contains("Resume not found"));
        verifyNoInteractions(fileStorage, tikaExtractionService, llmClient, vectorStoreService);
    }

    @Test
    void processResume_FailureDuringExtraction() {
        Long resumeId = 2L;
        Long taskId = 300L;

        Resume resume = Resume.builder()
                .id(resumeId)
                .ownerId(10L)
                .originalFilename("corrupt.pdf")
                .storageKey("corrupt.pdf")
                .status(ResumeStatus.UPLOADED)
                .build();

        when(resumeRepository.findById(resumeId)).thenReturn(Optional.of(resume));
        when(fileStorage.loadAsResource("corrupt.pdf")).thenThrow(new RuntimeException("Storage disk error"));

        listener.processResume(resumeId, taskId);

        verify(taskTrackingService).updateRunning(taskId);
        verify(taskTrackingService).updateFailed(eq(taskId), eq("Storage disk error"));
        assertEquals(ResumeStatus.FAILED, resume.getStatus());
    }
}
