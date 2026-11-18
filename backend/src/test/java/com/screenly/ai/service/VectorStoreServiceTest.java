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
import org.springframework.ai.vectorstore.filter.Filter;
import org.springframework.ai.vectorstore.filter.FilterExpressionBuilder;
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

        // A5b: xóa vector cũ của CV theo filter rồi mới thêm chunk mới
        verify(vectorStore).delete(any(Filter.Expression.class));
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

        Double score = vectorStoreService.calculateSimilarity(resumeId, jdContent, 3);

        assertNotNull(score);
        assertEquals(0.79, score);
    }

    @Test
    void calculateSimilarity_FiltersByResumeIdInsteadOfScanningTopK() {
        when(vectorStore.similaritySearch(any(SearchRequest.class))).thenReturn(List.of());

        vectorStoreService.calculateSimilarity(7L, "Need a Java developer", 3);

        ArgumentCaptor<SearchRequest> request = ArgumentCaptor.forClass(SearchRequest.class);
        verify(vectorStore).similaritySearch(request.capture());
        assertEquals(VectorStoreServiceImpl.MAX_CHUNKS_PER_DOC, request.getValue().getTopK());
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

        Double best = vectorStoreService.calculateSimilarity(1L, "java java java spring", 3);
        Double worst = vectorStoreService.calculateSimilarity(3L, "java java java spring", 3);

        assertNotNull(best);
        assertNotNull(worst);
        assertTrue(best > worst, "best=" + best + ", worst=" + worst);
        assertNull(vectorStoreService.calculateSimilarity(99L, "java java java spring", 3));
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
        assertNull(vectorStoreService.calculateSimilarity(resumeId, jdContent, 3));
    }

    @Test
    void calculateSimilarity_SearchFails_ReturnsNull() {
        when(vectorStore.similaritySearch(any(SearchRequest.class))).thenThrow(new RuntimeException("Redis down"));

        assertNull(vectorStoreService.calculateSimilarity(1L, "Need a Java developer", 3));
    }

    @Test
    void calculateSimilarity_BlankJd_ReturnsNull() {
        assertNull(vectorStoreService.calculateSimilarity(1L, "   ", 3));
    }

    @Test
    void deleteResume_DeletesByFilterNotSingleId() {
        vectorStoreService.deleteResume(1L);

        ArgumentCaptor<Filter.Expression> filter = ArgumentCaptor.forClass(Filter.Expression.class);
        verify(vectorStore).delete(filter.capture());
        assertTrue(filter.getValue().toString().contains("resumeId"));
    }

    /** A5b: điểm = trung bình 3 chunk cao nhất, chunk thấp hơn không kéo điểm xuống. */
    @Test
    void calculateSimilarity_AveragesTopChunks() {
        when(vectorStore.similaritySearch(any(SearchRequest.class))).thenReturn(List.of(
                chunk("resume:4#0", 4L, 0.90), chunk("resume:4#1", 4L, 0.40),
                chunk("resume:4#2", 4L, 0.80), chunk("resume:4#3", 4L, 0.70)));

        assertEquals(0.80, vectorStoreService.calculateSimilarity(4L, "Need a Java developer", 3), 1e-9);
        assertEquals(0.90, vectorStoreService.calculateSimilarity(4L, "Need a Java developer", 1), 1e-9);
        assertEquals(0.70, vectorStoreService.calculateSimilarity(4L, "Need a Java developer", 10), 1e-9);
    }

    /** Chunk HEADER (tên, email) không tính vào điểm, trừ khi CV chỉ có HEADER. */
    @Test
    void calculateSimilarity_IgnoresHeaderChunkUnlessItIsTheOnlyOne() {
        Document header = Document.builder().id("resume:5#0").text("Name, email")
                .metadata(Map.of("type", "RESUME", "resumeId", 5L, "section", "HEADER")).score(0.10).build();
        when(vectorStore.similaritySearch(any(SearchRequest.class)))
                .thenReturn(List.of(chunk("resume:5#1", 5L, 0.80), chunk("resume:5#2", 5L, 0.60), header))
                .thenReturn(List.of(header));

        assertEquals(0.70, vectorStoreService.calculateSimilarity(5L, "Need a Java developer", 3), 1e-9);
        assertEquals(0.10, vectorStoreService.calculateSimilarity(5L, "Need a Java developer", 3), 1e-9);
    }

    /** A5b: mỗi CV chỉ một dòng trong kết quả tìm kiếm (chunk điểm cao nhất), giới hạn đúng topK CV. */
    @Test
    void searchSimilar_DedupesChunksOfSameResume() {
        when(vectorStore.similaritySearch(any(SearchRequest.class))).thenReturn(List.of(
                chunk("resume:1#0", 1L, 0.95), chunk("resume:1#2", 1L, 0.90),
                chunk("resume:2#0", 2L, 0.85), chunk("resume:3#1", 3L, 0.60)));

        List<SemanticSearchResultDto> results = vectorStoreService.searchSimilar("java", 2, 0.1);

        assertEquals(List.of(1L, 2L), results.stream().map(SemanticSearchResultDto::getResumeId).toList());
        assertEquals("resume:1", results.getFirst().getDocumentId());
        assertEquals(0.95, results.getFirst().getSimilarityScore());
        ArgumentCaptor<SearchRequest> request = ArgumentCaptor.forClass(SearchRequest.class);
        verify(vectorStore).similaritySearch(request.capture());
        assertEquals(2 * VectorStoreServiceImpl.SEARCH_CHUNK_OVERSAMPLE, request.getValue().getTopK());
    }

    /** A5b với store thật: index lại ít chunk hơn không để sót chunk cũ; vector cả-CV kiểu cũ bị thay. */
    @Test
    void saveResume_RealStore_ReplacesOldChunksAndLegacyVector() {
        SimpleVectorStore realStore = SimpleVectorStore.builder(new KeywordEmbeddingModel()).build();
        when(vectorStoreProvider.getIfAvailable()).thenReturn(realStore);
        // vector cả-CV từ trước A5
        realStore.add(List.of(Document.builder().id("resume:1").text("python cooking")
                .metadata(Map.of("type", "RESUME", "resumeId", 1L)).build()));

        String threeSections = "Experience\njava spring java spring java spring java spring\n"
                + "Projects\njava java java java java java java java java java\n"
                + "Skills\nspring spring spring spring spring spring spring";
        vectorStoreService.saveResume(1L, threeSections, Map.of("ownerId", 10L));
        assertEquals(3, chunkIdsOf(realStore, 1L).size());

        vectorStoreService.saveResume(1L, "Skills\njava spring java spring java spring java", Map.of("ownerId", 10L));
        assertEquals(List.of("resume:1#0"), chunkIdsOf(realStore, 1L));

        vectorStoreService.deleteResume(1L);
        assertTrue(chunkIdsOf(realStore, 1L).isEmpty());
    }

    private static List<String> chunkIdsOf(VectorStore store, Long resumeId) {
        return store.similaritySearch(SearchRequest.builder().query("java spring").topK(50).similarityThresholdAll()
                        .filterExpression(new FilterExpressionBuilder().eq("resumeId", resumeId).build()).build())
                .stream().map(Document::getId).sorted().toList();
    }

    private static Document chunk(String id, Long resumeId, double score) {
        return Document.builder().id(id).text("chunk " + id)
                .metadata(Map.of("type", "RESUME", "resumeId", resumeId)).score(score).build();
    }
}
