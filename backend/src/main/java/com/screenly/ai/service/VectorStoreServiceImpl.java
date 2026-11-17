package com.screenly.ai.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.filter.FilterExpressionBuilder;
import org.springframework.ai.vectorstore.redis.RedisVectorStore;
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
                    .similarityThreshold(toStoreScore(vectorStore, threshold))
                    // F1b: chỉ lấy CV ngay trong truy vấn, để top-K không bị JD chiếm chỗ
                    .filterExpression(new FilterExpressionBuilder().eq("type", "RESUME").build())
                    .build();

            return vectorStore.similaritySearch(searchRequest);
        } catch (Exception e) {
            log.error("Error executing similarity search in VectorStore for queryText", e);
            return Collections.emptyList();
        }
    }

    @Override
    public List<SemanticSearchResultDto> searchSimilar(String queryText, int topK, double threshold) {
        VectorStore vectorStore = getVectorStore();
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

            Double score = doc.getScore() != null ? toCosine(vectorStore, doc.getScore()) : 0.0;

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
            // F1b: filter đúng CV cần so (không lấy top-K toàn hệ thống rồi dò), nên CV nào đã index cũng có điểm
            FilterExpressionBuilder filter = new FilterExpressionBuilder();
            SearchRequest searchRequest = SearchRequest.builder()
                    .query(jdContent)
                    .topK(1)
                    .similarityThresholdAll()
                    .filterExpression(filter.and(filter.eq("type", "RESUME"), filter.eq("resumeId", resumeId)).build())
                    .build();

            List<Document> documents = vectorStore.similaritySearch(searchRequest);
            if (!documents.isEmpty() && documents.getFirst().getScore() != null) {
                return Math.max(0.0, Math.min(1.0, toCosine(vectorStore, documents.getFirst().getScore())));
            }

            log.warn("Resume {} not indexed in VectorStore: semantic score not applicable", resumeId);
            return null;
        } catch (Exception e) {
            log.error("Failed to compute similarity score for resumeId={}: semantic score not applicable", resumeId, e);
            return null;
        }
    }

    /*
     * Thang điểm (G05): RedisVectorStore (COSINE) trả score = (1 + cos) / 2, còn SimpleVectorStore trả cos.
     * Calibration semantic [lo=0.50, hi=0.90] (SPEC §6) tính trên cos, nên quy score của Redis về cos
     * để hai store cho cùng một điểm. Đây chỉ là đổi thang tuyến tính; cosine vẫn do VectorStore tính.
     */
    static double toCosine(VectorStore store, double storeScore) {
        return store instanceof RedisVectorStore ? 2 * storeScore - 1 : storeScore;
    }

    static double toStoreScore(VectorStore store, double cosine) {
        return store instanceof RedisVectorStore ? (1 + cosine) / 2 : cosine;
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
