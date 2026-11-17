package com.screenly.common.config;

import com.screenly.ai.embedding.QueryCachingEmbeddingModel;
import com.screenly.ai.metrics.AiMetrics;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.embedding.EmbeddingModel;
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
                                   AiMetrics aiMetrics,
                                   @Value("${screenly.vector-store.type:redis}") String type,
                                   @Value("${spring.data.redis.host:localhost}") String host,
                                   @Value("${spring.data.redis.port:6379}") int port,
                                   @Value("${spring.data.redis.username:}") String username,
                                   @Value("${spring.data.redis.password:}") String password,
                                   @Value("${screenly.ai.embedding-dim:768}") int dimensions,
                                   @Value("${screenly.vector-store.query-cache-size:256}") int queryCacheSize) {
        if (!"redis".equalsIgnoreCase(type.trim())) {
            return simpleVectorStore(new QueryCachingEmbeddingModel(embeddingModel, null, queryCacheSize, aiMetrics),
                    "screenly.vector-store.type=" + type);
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
            return simpleVectorStore(new QueryCachingEmbeddingModel(embeddingModel, null, queryCacheSize, aiMetrics), "Redis " + host + ":" + port + " unreachable ("
                    + e.getClass().getSimpleName() + ")");
        }

        log.info("Configuring RedisVectorStore: index={}, dim={}, redis={}:{}", INDEX_NAME, dimensions, host, port);
        // Ghim số chiều theo cấu hình (G05) + cache vector truy vấn, tức text JD khi match (P2, G08)
        return RedisVectorStore.builder(client, new QueryCachingEmbeddingModel(embeddingModel, dimensions, queryCacheSize, aiMetrics))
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

    private static VectorStore simpleVectorStore(EmbeddingModel embeddingModel, String reason) {
        log.warn("Using in-memory SimpleVectorStore ({}): embeddings are lost on restart", reason);
        return SimpleVectorStore.builder(embeddingModel).build();
    }
}
