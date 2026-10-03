package com.screenly.ai.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;

import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class VectorStoreServiceImpl implements VectorStoreService {

    private final ObjectProvider<VectorStore> vectorStoreProvider;

    private VectorStore getVectorStore() {
        return vectorStoreProvider.getIfAvailable();
    }

    @Override
    public void saveResume(Long resumeId, String content, Map<String, Object> metadata) {
        VectorStore vectorStore = getVectorStore();
        if (vectorStore == null) {
            log.warn("VectorStore is unavailable. Skipped indexing resume with id={}", resumeId);
            return;
        }

        Map<String, Object> meta = new HashMap<>(metadata != null ? metadata : Collections.emptyMap());
        meta.put("type", "RESUME");
        meta.put("resumeId", resumeId);

        String docId = "resume:" + resumeId;
        Document doc = Document.builder()
                .id(docId)
                .text(content)
                .metadata(meta)
                .build();

        try {
            vectorStore.add(List.of(doc));
            log.info("Successfully indexed resume into VectorStore: docId={}", docId);
        } catch (Exception e) {
            log.error("Failed to index resume into VectorStore: docId={}", docId, e);
        }
    }

    @Override
    public void saveJobDescription(Long jdId, String content, Map<String, Object> metadata) {
        VectorStore vectorStore = getVectorStore();
        if (vectorStore == null) {
            log.warn("VectorStore is unavailable. Skipped indexing JD with id={}", jdId);
            return;
        }

        Map<String, Object> meta = new HashMap<>(metadata != null ? metadata : Collections.emptyMap());
        meta.put("type", "JD");
        meta.put("jdId", jdId);

        String docId = "jd:" + jdId;
        Document doc = Document.builder()
                .id(docId)
                .text(content)
                .metadata(meta)
                .build();

        try {
            vectorStore.add(List.of(doc));
            log.info("Successfully indexed JD into VectorStore: docId={}", docId);
        } catch (Exception e) {
            log.error("Failed to index JD into VectorStore: docId={}", docId, e);
        }
    }

    @Override
    public List<Document> searchSimilarResumes(String queryText, int topK, double threshold) {
        VectorStore vectorStore = getVectorStore();
        if (vectorStore == null) {
            log.warn("VectorStore is unavailable. Returning empty search results for query");
            return Collections.emptyList();
        }

        try {
            SearchRequest searchRequest = SearchRequest.builder()
                    .query(queryText)
                    .topK(topK)
                    .similarityThreshold(threshold)
                    .build();

            List<Document> documents = vectorStore.similaritySearch(searchRequest);
            // Lọc ra các document thuộc loại RESUME
            return documents.stream()
                    .filter(doc -> "RESUME".equals(doc.getMetadata().get("type")))
                    .toList();
        } catch (Exception e) {
            log.error("Error executing similarity search in VectorStore for queryText", e);
            return Collections.emptyList();
        }
    }

    @Override
    public List<com.screenly.matching.dto.response.SemanticSearchResultDto> searchSimilar(String queryText, int topK, double threshold) {
        List<Document> documents = searchSimilarResumes(queryText, topK, threshold);
        return documents.stream().map(doc -> {
            Long resumeId = null;
            Object idObj = doc.getMetadata().get("resumeId");
            if (idObj instanceof Number num) {
                resumeId = num.longValue();
            } else if (idObj != null) {
                try {
                    resumeId = Long.parseLong(idObj.toString());
                } catch (NumberFormatException ignored) {}
            }

            Double score = doc.getScore();
            if (score == null) {
                score = 0.0;
            }

            String text = doc.getText();
            String snippet = text != null ? (text.length() > 250 ? text.substring(0, 250) + "..." : text) : "";

            return com.screenly.matching.dto.response.SemanticSearchResultDto.builder()
                    .documentId(doc.getId())
                    .resumeId(resumeId)
                    .similarityScore(score)
                    .snippet(snippet)
                    .metadata(doc.getMetadata())
                    .build();
        }).toList();
    }

    @Override
    public Double calculateSimilarity(Long resumeId, String jdContent) {
        if (resumeId == null || !org.springframework.util.StringUtils.hasText(jdContent)) {
            return 0.0;
        }

        VectorStore vectorStore = getVectorStore();
        if (vectorStore == null) {
            log.warn("VectorStore unavailable, returning fallback similarity score 0.7");
            return 0.7;
        }

        try {
            String targetDocId = "resume:" + resumeId;
            SearchRequest searchRequest = SearchRequest.builder()
                    .query(jdContent)
                    .topK(100)
                    .similarityThreshold(0.0)
                    .build();

            List<Document> documents = vectorStore.similaritySearch(searchRequest);
            for (Document doc : documents) {
                Object metaResumeId = doc.getMetadata().get("resumeId");
                boolean matches = targetDocId.equals(doc.getId()) ||
                        (metaResumeId != null && resumeId.toString().equals(metaResumeId.toString()));
                if (matches) {
                    Double score = doc.getScore();
                    if (score != null) {
                        return Math.max(0.0, Math.min(1.0, score));
                    }
                }
            }

            log.info("Resume {} not found in top 100 similarity results for query, returning baseline score 0.5", resumeId);
            return 0.5;
        } catch (Exception e) {
            log.error("Failed to compute similarity score for resumeId={}", resumeId, e);
            return 0.5;
        }
    }

    @Override
    public void deleteDocument(String documentId) {
        VectorStore vectorStore = getVectorStore();
        if (vectorStore == null) {
            return;
        }

        try {
            vectorStore.delete(List.of(documentId));
            log.info("Successfully deleted document from VectorStore: docId={}", documentId);
        } catch (Exception e) {
            log.error("Failed to delete document from VectorStore: docId={}", documentId, e);
        }
    }
}
