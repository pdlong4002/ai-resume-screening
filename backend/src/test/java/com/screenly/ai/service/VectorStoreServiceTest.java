package com.screenly.ai.service;

import com.screenly.matching.dto.response.SemanticSearchResultDto;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.beans.factory.ObjectProvider;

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
