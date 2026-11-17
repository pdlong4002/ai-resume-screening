package com.screenly.ai.service;

import com.screenly.matching.dto.response.SemanticSearchResultDto;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.ai.document.Document;
import org.springframework.ai.embedding.Embedding;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.embedding.EmbeddingRequest;
import org.springframework.ai.embedding.EmbeddingResponse;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.SimpleVectorStore;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.beans.factory.ObjectProvider;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class VectorStoreServiceTest {

    @Mock
    private ObjectProvider<VectorStore> vectorStoreProvider;

    @Mock
    private VectorStore vectorStore;

    private VectorStoreServiceImpl vectorStoreService;

    @BeforeEach
    void setUp() {
        // lenient: có test (JD rỗng) trả về sớm, không cần tới VectorStore
        lenient().when(vectorStoreProvider.getIfAvailable()).thenReturn(vectorStore);
        vectorStoreService = new VectorStoreServiceImpl(vectorStoreProvider);
    }

    @Test
    void saveResume_Success() {
        Long resumeId = 1L;
        String content = "Experienced Java Developer";
        Map<String, Object> metadata = Map.of("ownerId", 10L);

        vectorStoreService.saveResume(resumeId, content, metadata);

        verify(vectorStore).add(anyList());
    }

    @Test
    void searchSimilar_Success() {
        String query = "Spring Boot developer";
        Document doc1 = Document.builder()
                .id("resume:1")
                .text("Spring Boot and Java 21 experience")
                .metadata(Map.of("type", "RESUME", "resumeId", 1L))
                .score(0.88)
                .build();

        when(vectorStore.similaritySearch(any(SearchRequest.class))).thenReturn(List.of(doc1));

        List<SemanticSearchResultDto> results = vectorStoreService.searchSimilar(query, 5, 0.5);

        assertNotNull(results);
        assertEquals(1, results.size());
        assertEquals("resume:1", results.get(0).getDocumentId());
        assertEquals(1L, results.get(0).getResumeId());
        assertEquals(0.88, results.get(0).getSimilarityScore());
        assertTrue(results.get(0).getSnippet().contains("Spring Boot"));
    }

    @Test
    void calculateSimilarity_FoundInResults() {
        Long resumeId = 2L;
        String jdContent = "Need a Python developer with FastAPI";

        Document doc = Document.builder()
                .id("resume:2")
                .text("Python FastAPI backend engineer")
                .metadata(Map.of("type", "RESUME", "resumeId", 2L))
                .score(0.79)
                .build();

        when(vectorStore.similaritySearch(any(SearchRequest.class))).thenReturn(List.of(doc));

        Double score = vectorStoreService.calculateSimilarity(resumeId, jdContent);

        assertNotNull(score);
        assertEquals(0.79, score);
    }

    @Test
    void calculateSimilarity_FiltersByResumeIdInsteadOfScanningTopK() {
        when(vectorStore.similaritySearch(any(SearchRequest.class))).thenReturn(List.of());

        vectorStoreService.calculateSimilarity(7L, "Need a Java developer");

        ArgumentCaptor<SearchRequest> request = ArgumentCaptor.forClass(SearchRequest.class);
        verify(vectorStore).similaritySearch(request.capture());
        assertEquals(1, request.getValue().getTopK());
        assertNotNull(request.getValue().getFilterExpression());
        assertTrue(request.getValue().getFilterExpression().toString().contains("resumeId"));
    }

    /**
     * F1b: với store thật (SimpleVectorStore + embedding giả), CV ít giống JD nhất vẫn có điểm của chính nó,
     * dù nó không nằm trong top kết quả và JD cũng được index cùng store.
     */
    @Test
    void calculateSimilarity_RealStore_ReturnsScoreOfRequestedResumeEvenWhenNotTopRanked() {
        VectorStore realStore = SimpleVectorStore.builder(new KeywordEmbeddingModel()).build();
        when(vectorStoreProvider.getIfAvailable()).thenReturn(realStore);

        vectorStoreService.saveResume(1L, "java java java spring", Map.of("ownerId", 10L));
        vectorStoreService.saveResume(2L, "java spring", Map.of("ownerId", 10L));
        vectorStoreService.saveResume(3L, "python cooking", Map.of("ownerId", 11L));
        vectorStoreService.saveJobDescription(5L, "java java java spring", Map.of("ownerId", 20L));

        Double best = vectorStoreService.calculateSimilarity(1L, "java java java spring");
        Double worst = vectorStoreService.calculateSimilarity(3L, "java java java spring");

        assertNotNull(best);
        assertNotNull(worst);
        assertTrue(best > worst, "best=" + best + ", worst=" + worst);
        assertNull(vectorStoreService.calculateSimilarity(99L, "java java java spring"));
    }

    /** Embedding giả: đếm số lần xuất hiện của vài từ khóa cố định. */
    private static final class KeywordEmbeddingModel implements EmbeddingModel {
        private static final List<String> KEYWORDS = List.of("java", "spring", "python", "cooking");

        @Override
        public EmbeddingResponse call(EmbeddingRequest request) {
            List<Embedding> embeddings = new ArrayList<>();
            for (int i = 0; i < request.getInstructions().size(); i++) {
                embeddings.add(new Embedding(vector(request.getInstructions().get(i)), i));
            }
            return new EmbeddingResponse(embeddings);
        }

        @Override
        public float[] embed(Document document) {
            return vector(document.getText());
        }

        private static float[] vector(String text) {
            float[] v = new float[KEYWORDS.size()];
            for (String word : text.toLowerCase().split("\\s+")) {
                int idx = KEYWORDS.indexOf(word);
                if (idx >= 0) {
                    v[idx] += 1f;
                }
            }
            return v;
        }
    }

    @Test
    void calculateSimilarity_NotFound_ReturnsNullInsteadOfFakeScore() {
        Long resumeId = 999L;
        String jdContent = "Need a C++ developer";

        when(vectorStore.similaritySearch(any(SearchRequest.class))).thenReturn(List.of());

        // Không còn điểm giả 0.5: null = semantic "không áp dụng" (F1a)
        assertNull(vectorStoreService.calculateSimilarity(resumeId, jdContent));
    }

    @Test
    void calculateSimilarity_SearchFails_ReturnsNull() {
        when(vectorStore.similaritySearch(any(SearchRequest.class))).thenThrow(new RuntimeException("Redis down"));

        assertNull(vectorStoreService.calculateSimilarity(1L, "Need a Java developer"));
    }

    @Test
    void calculateSimilarity_BlankJd_ReturnsNull() {
        assertNull(vectorStoreService.calculateSimilarity(1L, "   "));
    }

    @Test
    void deleteDocument_Success() {
        vectorStoreService.deleteDocument("resume:1");
        verify(vectorStore).delete(List.of("resume:1"));
    }
}
