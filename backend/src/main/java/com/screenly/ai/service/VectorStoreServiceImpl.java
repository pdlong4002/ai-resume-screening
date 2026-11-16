package com.screenly.ai.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import com.screenly.matching.dto.response.SemanticSearchResultDto;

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
    public List<SemanticSearchResultDto> searchSimilar(String queryText, int topK, double threshold) {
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

            return SemanticSearchResultDto.builder()
                    .documentId(doc.getId())
                    .resumeId(resumeId)
                    .similarityScore(score)
                    .snippet(snippet)
                    .metadata(doc.getMetadata())
                    .build();
        }).toList();
    }

    /**
     * Trả về similarity trong [0, 1], hoặc {@code null} khi không tính được
     * (thiếu dữ liệu, VectorStore không khả dụng, CV chưa được index, hoặc lỗi).
     * {@code null} nghĩa là thành phần semantic "không áp dụng": ScoringEngine sẽ bỏ nó và chuẩn hóa lại trọng số.
     * Không bao giờ tự gán điểm giả (trước đây là 0.5 / 0.7, F1a).
     */
    @Override
    public Double calculateSimilarity(Long resumeId, String jdContent) {
        if (resumeId == null || !StringUtils.hasText(jdContent)) {
            return null;
        }

        VectorStore vectorStore = getVectorStore();
        if (vectorStore == null) {
            log.warn("VectorStore unavailable: semantic score not applicable for resumeId={}", resumeId);
            return null;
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
                if (matches && doc.getScore() != null) {
                    return Math.max(0.0, Math.min(1.0, doc.getScore()));
                }
            }

            log.warn("Resume {} not found in VectorStore results: semantic score not applicable", resumeId);
            return null;
        } catch (Exception e) {
            log.error("Failed to compute similarity score for resumeId={}: semantic score not applicable", resumeId, e);
            return null;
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
