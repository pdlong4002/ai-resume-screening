package com.screenly.common.config;

import org.springframework.cache.annotation.CachingConfigurer;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.interceptor.CacheErrorHandler;
import org.springframework.context.annotation.Configuration;

/**
 * Bật Spring Cache và gắn {@link CustomCacheErrorHandler}: Redis offline/timeout thì chỉ ghi log WARN
 * và chạy thẳng xuống DB, không làm sập request.
 * Các bean Redis (RedisTemplate, CacheManager) nằm ở {@link ScreenlyRedisAutoConfiguration} (F18).
 */
@Configuration
@EnableCaching
public class RedisConfig implements CachingConfigurer {

    @Override
    public CacheErrorHandler errorHandler() {
        return new CustomCacheErrorHandler();
    }
}
