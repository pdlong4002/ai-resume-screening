package com.screenly.ai.embedding;

import com.screenly.ai.metrics.AiMetrics;
import org.junit.jupiter.api.Test;
import org.springframework.ai.document.Document;
import org.springframework.ai.embedding.Embedding;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.embedding.EmbeddingRequest;
import org.springframework.ai.embedding.EmbeddingResponse;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.SimpleVectorStore;
import org.springframework.ai.vectorstore.VectorStore;

import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;

class QueryCachingEmbeddingModelTest {

    /** Model giả đếm số lần bị gọi; vector phụ thuộc độ dài text. */
    private static final class CountingModel implements EmbeddingModel {
        final AtomicInteger calls = new AtomicInteger();

        @Override
        public EmbeddingResponse call(EmbeddingRequest request) {
            calls.addAndGet(request.getInstructions().size());
            return new EmbeddingResponse(request.getInstructions().stream()
                    .map(t -> new Embedding(new float[]{t.length(), 1f, 0.5f}, 0)).toList());
        }

        @Override
        public float[] embed(Document document) {
            calls.incrementAndGet();
            return new float[]{document.getText().length(), 1f, 0.5f};
        }

        @Override
        public int dimensions() {
            return 3072;
        }
    }

    @Test
    void sameQueryText_IsEmbeddedOnce_DifferentTextAgain() {
        CountingModel model = new CountingModel();
        QueryCachingEmbeddingModel cached = new QueryCachingEmbeddingModel(model, 768, 10);

        float[] first = cached.embed("Java backend JD");
        float[] second = cached.embed("Java backend JD");
        cached.embed("Python data JD");

        assertThat(second).containsExactly(first);
        assertThat(model.calls.get()).isEqualTo(2);
        assertThat(cached.dimensions()).isEqualTo(768);
    }

    @Test
    void cachedVector_CannotBeCorruptedByCaller() {
        QueryCachingEmbeddingModel cached = new QueryCachingEmbeddingModel(new CountingModel(), null, 10);
        float[] first = cached.embed("jd");
        first[0] = -999f;

        assertThat(cached.embed("jd")[0]).isEqualTo(2f);
        assertThat(cached.dimensions()).isEqualTo(3072);
    }

    @Test
    void lruEvictsOldestBeyondCapacity() {
        CountingModel model = new CountingModel();
        QueryCachingEmbeddingModel cached = new QueryCachingEmbeddingModel(model, null, 2);

        cached.embed("a");
        cached.embed("b");
        cached.embed("c");   // đẩy "a" ra
        cached.embed("a");   // gọi lại model

        assertThat(cached.cacheSize()).isEqualTo(2);
        assertThat(model.calls.get()).isEqualTo(4);
    }

    /** P2: 50 lần tìm similarity với cùng một JD (như một batch 50 CV) chỉ embed JD đúng 1 lần. */
    @Test
    void batchOfSearchesWithSameJd_EmbedsJdOnce() {
        CountingModel model = new CountingModel();
        VectorStore store = SimpleVectorStore.builder(new QueryCachingEmbeddingModel(model, null, 10)).build();
        store.add(List.of(new Document("resume:1", "Java Spring", Map.of("type", "RESUME"))));
        int afterIndexing = model.calls.get();

        for (int i = 0; i < 50; i++) {
            store.similaritySearch(SearchRequest.builder().query("Backend JD: Java, Spring").topK(1).build());
        }

        assertThat(model.calls.get() - afterIndexing).isEqualTo(1);
    }

    @Test
    void metrics_CountHitsAndMisses() {
        AiMetrics metrics = AiMetrics.inMemory();
        QueryCachingEmbeddingModel cached = new QueryCachingEmbeddingModel(new CountingModel(), null, 10, metrics);

        cached.embed("jd");
        cached.embed("jd");
        cached.embed("jd");

        assertThat(metrics.registry().get(AiMetrics.EMBEDDING_QUERY).tag("result", "miss").counter().count()).isEqualTo(1.0);
        assertThat(metrics.registry().get(AiMetrics.EMBEDDING_QUERY).tag("result", "hit").counter().count()).isEqualTo(2.0);
    }
}
