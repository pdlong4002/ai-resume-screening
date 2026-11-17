package com.screenly.ai.embedding;

import com.screenly.ai.metrics.AiMetrics;
import org.springframework.ai.document.Document;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.embedding.EmbeddingRequest;
import org.springframework.ai.embedding.EmbeddingResponse;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * EmbeddingModel bọc ngoài model thật, dùng cho VectorStore (G05, G08).
 * <ul>
 *   <li><b>P2 (G08):</b> cache vector của câu truy vấn ({@link #embed(String)}) theo nội dung text. Khi match,
 *       câu truy vấn chính là text JD, nên một batch 50 CV với cùng một JD chỉ gọi API embedding 1 lần thay vì 50.
 *       Cache LRU trong RAM, key là SHA-256 của text (không giữ nguyên văn); restart thì mỗi JD embed lại 1 lần.</li>
 *   <li><b>G05:</b> ghim {@link #dimensions()} theo cấu hình: model Google GenAI trả số chiều mặc định (3072) thay vì
 *       số chiều đã cấu hình, lệch với index Redis thì mọi vector bị bỏ qua.</li>
 * </ul>
 * Embed tài liệu khi index ({@code embed(List, ...)}) không đi qua cache.
 */
public class QueryCachingEmbeddingModel implements EmbeddingModel {

    private final EmbeddingModel delegate;
    private final Integer dimensions;
    private final Map<String, float[]> cache;
    /** A9: đếm hit/miss của cache; null = không đo (test). */
    private final AiMetrics metrics;

    /**
     * @param dimensions số chiều ghim cố định, hoặc {@code null} để dùng của model thật
     * @param maxEntries số vector truy vấn tối đa giữ trong cache (0 = tắt cache)
     */
    public QueryCachingEmbeddingModel(EmbeddingModel delegate, Integer dimensions, int maxEntries) {
        this(delegate, dimensions, maxEntries, null);
    }

    public QueryCachingEmbeddingModel(EmbeddingModel delegate, Integer dimensions, int maxEntries, AiMetrics metrics) {
        this.metrics = metrics;
        this.delegate = delegate;
        this.dimensions = dimensions;
        this.cache = new LinkedHashMap<>(16, 0.75f, true) {
            @Override
            protected boolean removeEldestEntry(Map.Entry<String, float[]> eldest) {
                return size() > maxEntries;
            }
        };
    }

    @Override
    public float[] embed(String text) {
        String key = sha256(text);
        synchronized (cache) {
            float[] hit = cache.get(key);
            if (hit != null) {
                record(true);
                return hit.clone();
            }
        }
        record(false);
        // Gọi API ngoài khóa: hai luồng cùng miss thì embed 2 lần, chấp nhận được (không chặn các truy vấn khác)
        float[] vector = delegate.embed(text);
        synchronized (cache) {
            cache.put(key, vector.clone());
        }
        return vector;
    }

    @Override
    public EmbeddingResponse call(EmbeddingRequest request) {
        return delegate.call(request);
    }

    @Override
    public float[] embed(Document document) {
        return delegate.embed(document);
    }

    @Override
    public int dimensions() {
        return dimensions != null ? dimensions : delegate.dimensions();
    }

    private void record(boolean hit) {
        if (metrics != null) {
            metrics.recordEmbeddingQuery(hit);
        }
    }

    int cacheSize() {
        synchronized (cache) {
            return cache.size();
        }
    }

    private static String sha256(String text) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest((text == null ? "" : text).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 not available", e);
        }
    }
}
