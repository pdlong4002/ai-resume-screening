package com.screenly.common.config;

import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.vectorstore.SimpleVectorStore;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Slf4j
@Configuration
public class VectorStoreConfig {

    /**
     * Fallback VectorStore bean: Khi chưa có Redis VectorStore (ví dụ môi trường local/dev/test),
     * tự động khởi tạo SimpleVectorStore trong bộ nhớ để hệ thống hoạt động bình thường mà không bị crash.
     */
    @Bean
    @ConditionalOnMissingBean(VectorStore.class)
    @ConditionalOnBean(EmbeddingModel.class)
    public VectorStore simpleVectorStore(EmbeddingModel embeddingModel) {
        log.info("Configuring in-memory SimpleVectorStore as default VectorStore (Redis VectorStore fallback)");
        return SimpleVectorStore.builder(embeddingModel).build();
    }
}
