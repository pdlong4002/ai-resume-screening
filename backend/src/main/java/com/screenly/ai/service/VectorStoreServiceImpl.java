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
import com.screenly.ai.chunking.SectionChunker;
import com.screenly.ai.chunking.TextChunk;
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

    /** Số chunk tối đa của một tài liệu được xét khi tính điểm (CV rất dài vẫn đủ). */
    static final int MAX_CHUNKS_PER_DOC = 64;
    /** Lấy dư chunk khi tìm kiếm ngữ nghĩa, vì một CV có thể chiếm nhiều chunk trong top-K. */
    static final int SEARCH_CHUNK_OVERSAMPLE = 4;
    static final int SEARCH_MAX_CHUNKS = 800;

    @Override
    public void saveResume(Long resumeId, String content, Map<String, Object> metadata) {
        index("RESUME", "resumeId", resumeId, "resume:", SectionChunker.chunkResume(content), metadata);
    }

    @Override
    public void saveJobDescription(Long jdId, String content, Map<String, Object> metadata) {
        index("JD", "jdId", jdId, "jd:", SectionChunker.chunkJobDescription(content), metadata);
    }

    /**
     * A5b: xóa mọi vector cũ của tài liệu (chunk lần trước, vector cả-CV trước A5) rồi thêm chunk mới.
     * Xóa trước để index lại (retry task, reindex, bản CV xử lý lại) không để sót chunk thừa.
     * Không log nội dung chunk (dữ liệu cá nhân).
     */
    private void index(String type, String idKey, Long id, String idPrefix, List<TextChunk> chunks,
                       Map<String, Object> metadata) {
        VectorStore vectorStore = getVectorStore();
        if (vectorStore == null) {
            log.warn("VectorStore is unavailable. Skipped indexing {} id={}", type, id);
            return;
        }
        if (chunks.isEmpty()) {
            log.warn("No text to index for {} id={}", type, id);
            return;
        }

        try {
            deleteAllOf(vectorStore, type, idKey, id);

            List<Document> docs = new ArrayList<>();
            for (TextChunk chunk : chunks) {
                Map<String, Object> meta = new HashMap<>(metadata != null ? metadata : Collections.emptyMap());
                meta.put("type", type);
                meta.put(idKey, id);
                meta.put("section", chunk.section());
                meta.put("chunkIndex", chunk.index());
                docs.add(Document.builder()
                        .id(idPrefix + id + "#" + chunk.index())
                        .text(chunk.text())
                        .metadata(meta)
                        .build());
            }
            // VectorStore embed cả danh sách theo lô (BatchingStrategy), không gọi từng chunk
            vectorStore.add(docs);
            log.info("Indexed {} id={} into VectorStore: chunks={}", type, id, docs.size());
        } catch (Exception e) {
            log.error("Failed to index {} id={} into VectorStore", type, id, e);
        }
    }

    private static void deleteAllOf(VectorStore vectorStore, String type, String idKey, Long id) {
        FilterExpressionBuilder f = new FilterExpressionBuilder();
        vectorStore.delete(f.and(f.eq("type", type), f.eq(idKey, id)).build());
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
        int chunkCount = Math.min(Math.max(topK, 1) * SEARCH_CHUNK_OVERSAMPLE, SEARCH_MAX_CHUNKS);
        List<Document> documents = searchSimilarResumes(queryText, chunkCount, threshold);

        // A5b: nhiều chunk của cùng một CV -> giữ chunk điểm cao nhất (kết quả đã xếp giảm dần theo điểm)
        Map<Long, SemanticSearchResultDto> bestByResume = new LinkedHashMap<>();
        for (Document doc : documents) {
            Long resumeId = resumeIdOf(doc);
            if (resumeId == null || bestByResume.containsKey(resumeId)) {
                continue;
            }
            double score = doc.getScore() != null ? toCosine(vectorStore, doc.getScore()) : 0.0;
            String text = doc.getText();
            String snippet = text != null ? (text.length() > 250 ? text.substring(0, 250) + "..." : text) : "";
            bestByResume.put(resumeId, SemanticSearchResultDto.builder()
                    .documentId("resume:" + resumeId)
                    .resumeId(resumeId)
                    .similarityScore(score)
                    .snippet(snippet)
                    .metadata(doc.getMetadata())
                    .build());
        }
        return bestByResume.values().stream()
                .sorted(Comparator.comparing(SemanticSearchResultDto::getSimilarityScore).reversed())
                .limit(topK)
                .toList();
    }

    private static Long resumeIdOf(Document doc) {
        Object idObj = doc.getMetadata().get("resumeId");
        if (idObj instanceof Number num) {
            return num.longValue();
        }
        if (idObj != null) {
            try {
                return Long.parseLong(idObj.toString());
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
    }

    /**
     * Trả về similarity trong [0, 1], hoặc {@code null} khi không tính được
     * (thiếu dữ liệu, VectorStore không khả dụng, CV chưa được index, hoặc lỗi).
     * {@code null} nghĩa là thành phần semantic "không áp dụng": ScoringEngine sẽ bỏ nó và chuẩn hóa lại trọng số.
     * Không bao giờ tự gán điểm giả (trước đây là 0.5 / 0.7, F1a).
     * <p>
     * A5b: lấy mọi chunk của CV (filter theo resumeId, F1b), cosine do VectorStore tính, điểm = trung bình
     * {@code topChunks} chunk cao nhất. CV còn vector cả-CV từ trước A5 (chưa reindex) có đúng một "chunk" đó.
     */
    @Override
    public Double calculateSimilarity(Long resumeId, String jdContent, int topChunks) {
        if (resumeId == null || !StringUtils.hasText(jdContent)) {
            return null;
        }

        VectorStore vectorStore = getVectorStore();
        if (vectorStore == null) {
            log.warn("VectorStore unavailable: semantic score not applicable for resumeId={}", resumeId);
            return null;
        }

        try {
            FilterExpressionBuilder filter = new FilterExpressionBuilder();
            SearchRequest searchRequest = SearchRequest.builder()
                    .query(jdContent)
                    .topK(MAX_CHUNKS_PER_DOC)
                    .similarityThresholdAll()
                    .filterExpression(filter.and(filter.eq("type", "RESUME"), filter.eq("resumeId", resumeId)).build())
                    .build();

            List<Document> chunks = vectorStore.similaritySearch(searchRequest);
            // Phần đầu CV (tên, email, SĐT) không mang nghĩa nghề nghiệp: không cho nó kéo điểm TB xuống,
            // trừ khi CV chỉ có đúng phần đó
            List<Document> scored = chunks.stream()
                    .filter(d -> !SectionChunker.HEADER.equals(d.getMetadata().get("section")))
                    .toList();
            List<Double> cosines = (scored.isEmpty() ? chunks : scored).stream()
                    .map(Document::getScore)
                    .filter(Objects::nonNull)
                    .map(score -> toCosine(vectorStore, score))
                    .sorted(Comparator.reverseOrder())
                    .toList();
            if (cosines.isEmpty()) {
                log.warn("Resume {} not indexed in VectorStore: semantic score not applicable", resumeId);
                return null;
            }

            int k = Math.min(Math.max(topChunks, 1), cosines.size());
            double mean = cosines.subList(0, k).stream().mapToDouble(Double::doubleValue).average().orElse(0.0);
            return Math.max(0.0, Math.min(1.0, mean));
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
    public void deleteResume(Long resumeId) {
        delete("RESUME", "resumeId", resumeId);
    }

    @Override
    public void deleteJobDescription(Long jdId) {
        delete("JD", "jdId", jdId);
    }

    private void delete(String type, String idKey, Long id) {
        VectorStore vectorStore = getVectorStore();
        if (vectorStore == null || id == null) {
            return;
        }
        try {
            deleteAllOf(vectorStore, type, idKey, id);
            log.info("Deleted vectors of {} id={}", type, id);
        } catch (Exception e) {
            log.error("Failed to delete vectors of {} id={}", type, id, e);
        }
    }
}
