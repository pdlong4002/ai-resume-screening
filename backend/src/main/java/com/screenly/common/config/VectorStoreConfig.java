package com.screenly.common.config;

import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.document.Document;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.embedding.EmbeddingRequest;
import org.springframework.ai.embedding.EmbeddingResponse;
import org.springframework.ai.vectorstore.SimpleVectorStore;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.redis.RedisVectorStore;
import org.springframework.ai.vectorstore.redis.RedisVectorStore.MetadataField;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.util.StringUtils;
import redis.clients.jedis.DefaultJedisClientConfig;
import redis.clients.jedis.RedisClient;

/**
 * VectorStore của hệ thống (F1b).
 * <ul>
 *   <li>{@code screenly.vector-store.type=redis} (mặc định): Redis Stack (RediSearch), embedding lưu bền qua restart.
 *       Metadata {@code type}/{@code resumeId}/{@code jdId}/{@code ownerId} được khai báo làm field để filter được.</li>
 *   <li>{@code simple}: SimpleVectorStore trong RAM (test, hoặc máy không có Redis).</li>
 * </ul>
 * Redis là tùy chọn lúc chạy: nếu không kết nối được Redis lúc khởi động thì tự fallback về SimpleVectorStore.
 * Không dùng {@code @ConditionalOnBean(EmbeddingModel)}: trong {@code @Configuration} của app, điều kiện này được xét
 * trước khi autoconfig tạo EmbeddingModel nên luôn sai (đó là lý do trước đây không có VectorStore nào).
 */
@Slf4j
@Configuration
public class VectorStoreConfig {

    static final String INDEX_NAME = "screenly-index";
    static final String KEY_PREFIX = "screenly:doc:";

    @Bean
    public VectorStore vectorStore(EmbeddingModel embeddingModel,
                                   @Value("${screenly.vector-store.type:redis}") String type,
                                   @Value("${spring.data.redis.host:localhost}") String host,
                                   @Value("${spring.data.redis.port:6379}") int port,
                                   @Value("${spring.data.redis.username:}") String username,
                                   @Value("${spring.data.redis.password:}") String password,
                                   @Value("${screenly.ai.embedding-dim:768}") int dimensions) {
        if (!"redis".equalsIgnoreCase(type.trim())) {
            return simpleVectorStore(embeddingModel, "screenly.vector-store.type=" + type);
        }

        DefaultJedisClientConfig.Builder clientConfig = DefaultJedisClientConfig.builder()
                .connectionTimeoutMillis(2000)
                .timeoutMillis(5000);
        if (StringUtils.hasText(username)) {
            clientConfig.user(username);
        }
        if (StringUtils.hasText(password)) {
            clientConfig.password(password);
        }
        RedisClient client = RedisClient.builder()
                .hostAndPort(host, port)
                .clientConfig(clientConfig.build())
                .build();
        try {
            client.ping();
        } catch (Exception e) {
            client.close();
            return simpleVectorStore(embeddingModel, "Redis " + host + ":" + port + " unreachable ("
                    + e.getClass().getSimpleName() + ")");
        }

        log.info("Configuring RedisVectorStore: index={}, dim={}, redis={}:{}", INDEX_NAME, dimensions, host, port);
        return RedisVectorStore.builder(client, new FixedDimensionEmbeddingModel(embeddingModel, dimensions))
                .indexName(INDEX_NAME)
                .prefix(KEY_PREFIX)
                .metadataFields(
                        MetadataField.tag("type"),
                        MetadataField.numeric("resumeId"),
                        MetadataField.numeric("jdId"),
                        MetadataField.numeric("ownerId"))
                .initializeSchema(true)
                .build();
    }

    /**
     * Index Redis lấy số chiều từ {@link EmbeddingModel#dimensions()}, nhưng model Google GenAI trả số chiều mặc định
     * của model (3072) chứ không phải số chiều đã cấu hình. Lệch nhau thì Redis bỏ qua mọi vector, nên ghim lại ở đây.
     */
    static final class FixedDimensionEmbeddingModel implements EmbeddingModel {
        private final EmbeddingModel delegate;
        private final int dimensions;

        FixedDimensionEmbeddingModel(EmbeddingModel delegate, int dimensions) {
            this.delegate = delegate;
            this.dimensions = dimensions;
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
            return dimensions;
        }
    }

    private static VectorStore simpleVectorStore(EmbeddingModel embeddingModel, String reason) {
        log.warn("Using in-memory SimpleVectorStore ({}): embeddings are lost on restart", reason);
        return SimpleVectorStore.builder(embeddingModel).build();
    }
}
