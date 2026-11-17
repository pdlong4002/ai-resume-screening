package com.screenly.common.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.data.redis.autoconfigure.DataRedisAutoConfiguration;
import org.springframework.cache.CacheManager;
import org.springframework.cache.concurrent.ConcurrentMapCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.data.redis.cache.RedisCacheConfiguration;
import org.springframework.data.redis.cache.RedisCacheManager;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.serializer.GenericJackson2JsonRedisSerializer;
import org.springframework.data.redis.serializer.RedisSerializationContext;
import org.springframework.data.redis.serializer.StringRedisSerializer;

import java.time.Duration;
import java.util.HashMap;
import java.util.Map;

/**
 * Bean Redis của Screenly (F18, G90): RedisTemplate cho cache match + rate limit, và CacheManager.
 * <p>
 * Phải là auto-configuration chạy SAU {@link DataRedisAutoConfiguration}: trước đây các bean này nằm trong
 * {@code @Configuration} thường với {@code @ConditionalOnBean(RedisConnectionFactory)}, điều kiện được xét trước khi
 * Boot tạo RedisConnectionFactory nên luôn sai, và Redis cache / rate limit chưa từng chạy.
 * Đăng ký trong {@code META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports}
 * (Boot tự loại class này khỏi component scan).
 * <p>
 * Redis vẫn là tùy chọn: không có RedisConnectionFactory (test) thì dùng cache trong RAM; Redis tắt lúc chạy thì
 * {@link CustomCacheErrorHandler} và các service dùng {@code ObjectProvider} tự bỏ qua lỗi.
 */
@Slf4j
@AutoConfiguration(after = DataRedisAutoConfiguration.class)
public class ScreenlyRedisAutoConfiguration {

    /**
     * Đặt tên riêng: Boot đã có bean {@code redisTemplate} kiểu {@code RedisTemplate<Object, Object>}.
     * Nơi dùng lấy qua {@code ObjectProvider<RedisTemplate<String, Object>>}, chỉ khớp bean này.
     */
    @Bean
    @ConditionalOnBean(RedisConnectionFactory.class)
    public RedisTemplate<String, Object> screenlyRedisTemplate(RedisConnectionFactory connectionFactory,
                                                               ObjectMapper objectMapper) {
        RedisTemplate<String, Object> template = new RedisTemplate<>();
        template.setConnectionFactory(connectionFactory);

        StringRedisSerializer stringSerializer = new StringRedisSerializer();
        GenericJackson2JsonRedisSerializer jsonSerializer = new GenericJackson2JsonRedisSerializer(objectMapper);

        template.setKeySerializer(stringSerializer);
        template.setValueSerializer(jsonSerializer);
        template.setHashKeySerializer(stringSerializer);
        template.setHashValueSerializer(jsonSerializer);
        template.afterPropertiesSet();

        log.info("RedisTemplate configured (Redis match cache and rate limit enabled)");
        return template;
    }

    @Bean
    @ConditionalOnBean(RedisConnectionFactory.class)
    public CacheManager cacheManager(RedisConnectionFactory connectionFactory, ObjectMapper objectMapper) {
        log.info("Configuring RedisCacheManager with JSON serialization and per-cache TTLs");
        GenericJackson2JsonRedisSerializer jsonSerializer = new GenericJackson2JsonRedisSerializer(objectMapper);

        RedisCacheConfiguration defaultConfig = RedisCacheConfiguration.defaultCacheConfig()
                .entryTtl(Duration.ofHours(24))
                .serializeKeysWith(RedisSerializationContext.SerializationPair.fromSerializer(new StringRedisSerializer()))
                .serializeValuesWith(RedisSerializationContext.SerializationPair.fromSerializer(jsonSerializer))
                .disableCachingNullValues();

        Map<String, RedisCacheConfiguration> cacheConfigs = new HashMap<>();
        cacheConfigs.put("matches", defaultConfig.entryTtl(Duration.ofHours(24)));
        cacheConfigs.put("sample_jds", defaultConfig.entryTtl(Duration.ofDays(7)));

        return RedisCacheManager.builder(connectionFactory)
                .cacheDefaults(defaultConfig)
                .withInitialCacheConfigurations(cacheConfigs)
                .build();
    }

    @Bean
    @ConditionalOnMissingBean(CacheManager.class)
    public CacheManager fallbackCacheManager() {
        log.info("RedisConnectionFactory is not available. Initializing in-memory ConcurrentMapCacheManager as fallback");
        return new ConcurrentMapCacheManager("matches", "sample_jds");
    }
}
