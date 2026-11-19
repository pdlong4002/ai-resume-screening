package com.screenly.support;

import com.screenly.ai.client.FakeLlmClient;
import com.screenly.ai.client.LlmClient;
import com.screenly.ai.dto.ResumeStructuredData;
import com.screenly.ai.dto.SkillsDto;
import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.repository.UserRepository;
import com.screenly.resume.dto.response.ResumeUploadResponse;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.resume.repository.ResumeRepository;
import com.screenly.resume.repository.ResumeSkillRepository;
import com.screenly.resume.service.ResumeService;
import com.screenly.task.entity.ProcessingTask;
import com.screenly.task.enums.TaskStatus;
import com.screenly.task.repository.ProcessingTaskRepository;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.ai.document.Document;
import org.springframework.ai.embedding.Embedding;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.embedding.EmbeddingRequest;
import org.springframework.ai.embedding.EmbeddingResponse;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.bean.override.convention.TestBean;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;

/**
 * F11b (G39): luồng thật upload → ProcessingTask → listener async (Tika, LLM, chuẩn hóa skill, index Redis) → READY,
 * trên MySQL + Redis Stack trong container. Chỉ LLM và embedding là bản giả (không gọi Gemini).
 */
class ResumePipelineIntegrationTest extends ContainersIntegrationTest {

    /** Văn bản CV giả (không phải dữ liệu thật), đủ dài để qua kiểm tra chất lượng text (A8a). */
    private static final List<String> CV_LINES = List.of(
            "Nguyen Van Test - Backend Developer",
            "Email: pipeline.test@example.com",
            "Summary: Backend developer with four years of experience building REST APIs.",
            "Skills: Java, Spring Boot, MySQL, Docker",
            "Experience: Example Corp, Backend Developer, 2021 - 2025.",
            "Built order management services with Spring Boot and MySQL, deployed with Docker.",
            "Education: Bachelor of Computer Science, Example University, 2020.");

    /** Thay hẳn bean thật (SpringAiLlmClient đã là @Primary nên không thêm bean @Primary thứ hai được). */
    @TestBean
    private LlmClient llmClient;

    @TestBean
    private EmbeddingModel embeddingModel;

    static LlmClient llmClient() {
        FakeLlmClient client = new FakeLlmClient();
        client.setFixedResponse(ResumeStructuredData.class, new ResumeStructuredData(
                "Nguyen Van Test", "pipeline.test@example.com", List.of(), List.of(), List.of(),
                new SkillsDto(List.of("Java"), List.of("Spring Boot"), List.of("MySQL"),
                        List.of(), List.of("Docker"), List.of()),
                List.of(), 4.0, "BACHELOR"));
        return client;
    }

    static EmbeddingModel embeddingModel() {
        return new HashingEmbeddingModel(768);
    }

    @Autowired
    private ResumeService resumeService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ResumeRepository resumeRepository;

    @Autowired
    private ResumeSkillRepository resumeSkillRepository;

    @Autowired
    private ProcessingTaskRepository taskRepository;

    @Autowired
    private VectorStore vectorStore;

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void uploadedPdfIsParsedNormalizedIndexedAndBecomesReady() throws IOException {
        User candidate = userRepository.save(User.builder()
                .email("pipeline_it_" + System.nanoTime() + "@example.com")
                .passwordHash("hashed")
                .fullName("Pipeline Candidate")
                .role(Role.CANDIDATE)
                .build());
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(candidate, null, candidate.getAuthorities()));

        MockMultipartFile file = new MockMultipartFile(
                "file", "pipeline_cv.pdf", "application/pdf", textPdf(CV_LINES));
        ResumeUploadResponse upload = resumeService.uploadResume(file, null);

        assertThat(upload.getStatus()).isEqualTo(ResumeStatus.UPLOADED);
        assertThat(upload.getTaskId()).isNotNull();

        // Listener chạy trên taskExecutor sau khi transaction upload commit
        await().atMost(Duration.ofSeconds(60)).pollInterval(Duration.ofMillis(250)).untilAsserted(() -> {
            ProcessingTask task = taskRepository.findById(upload.getTaskId()).orElseThrow();
            assertThat(task.getStatus())
                    .as("task error: %s", task.getErrorMessage())
                    .isEqualTo(TaskStatus.DONE);
        });

        Resume resume = resumeRepository.findById(upload.getResumeId()).orElseThrow();
        assertThat(resume.getStatus()).isEqualTo(ResumeStatus.READY);
        assertThat(resume.getRawText()).contains("Spring Boot");
        assertThat(resume.getParsedJson()).contains("Nguyen Van Test");
        assertThat(resume.getTotalYearsExperience()).isEqualTo(4.0);

        // 4 skill đều có trong từ điển seed (V2) nên được map vào resume_skills
        assertThat(resumeSkillRepository.findByResumeId(resume.getId())).hasSize(4);

        // Các chunk của CV nằm trong Redis, lọc được theo metadata resumeId
        List<Document> hits = vectorStore.similaritySearch(SearchRequest.builder()
                .query("Spring Boot backend developer")
                .topK(10)
                .similarityThresholdAll()
                .filterExpression("resumeId == " + resume.getId())
                .build());
        assertThat(hits).isNotEmpty();
    }

    private static byte[] textPdf(List<String> lines) throws IOException {
        try (PDDocument document = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PDPage page = new PDPage();
            document.addPage(page);
            try (PDPageContentStream content = new PDPageContentStream(document, page)) {
                content.beginText();
                content.setFont(PDType1Font.HELVETICA, 11);
                content.setLeading(16);
                content.newLineAtOffset(50, 720);
                for (String line : lines) {
                    content.showText(line);
                    content.newLine();
                }
                content.endText();
            }
            document.save(out);
            return out.toByteArray();
        }
    }

    /** Embedding giả, tất định: băm từng từ vào một vector rồi chuẩn hóa, để text giống nhau cho vector gần nhau. */
    static final class HashingEmbeddingModel implements EmbeddingModel {

        private final int dimensions;

        HashingEmbeddingModel(int dimensions) {
            this.dimensions = dimensions;
        }

        @Override
        public EmbeddingResponse call(EmbeddingRequest request) {
            List<Embedding> embeddings = new ArrayList<>();
            List<String> inputs = request.getInstructions();
            for (int i = 0; i < inputs.size(); i++) {
                embeddings.add(new Embedding(vector(inputs.get(i)), i));
            }
            return new EmbeddingResponse(embeddings);
        }

        @Override
        public float[] embed(Document document) {
            return vector(document.getText());
        }

        @Override
        public int dimensions() {
            return dimensions;
        }

        private float[] vector(String text) {
            float[] v = new float[dimensions];
            for (String token : (text == null ? "" : text).toLowerCase().split("\\W+")) {
                if (!token.isEmpty()) {
                    v[Math.floorMod(token.hashCode(), dimensions)] += 1f;
                }
            }
            double norm = 0;
            for (float x : v) {
                norm += x * x;
            }
            if (norm == 0) {
                v[0] = 1f;
                return v;
            }
            float scale = (float) (1 / Math.sqrt(norm));
            for (int i = 0; i < dimensions; i++) {
                v[i] *= scale;
            }
            return v;
        }
    }
}
