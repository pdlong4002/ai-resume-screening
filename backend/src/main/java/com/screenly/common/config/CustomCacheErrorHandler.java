package com.screenly.common.config;

import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.Cache;
import org.springframework.cache.interceptor.CacheErrorHandler;

/**
 * Graceful Degradation Error Handler cho Spring Cache:
 * Bắt tất cả các ngoại lệ kết nối/thao tác Redis và ghi log cảnh báo (WARN) thay vì ném lỗi (throw exception).
 * Điều này đảm bảo ứng dụng không bao giờ bị sập hay văng HTTP 500 khi Redis offline hoặc timeout,
 * mà tự động fallback truy vấn cơ sở dữ liệu MySQL bình thường.
 */
@Slf4j
public class CustomCacheErrorHandler implements CacheErrorHandler {

    @Override
    public void handleCacheGetError(RuntimeException exception, Cache cache, Object key) {
        log.warn("Redis GET error for key [{}] in cache [{}]: {}. Gracefully falling back to database.",
                key, cache != null ? cache.getName() : "unknown", exception.getMessage());
    }

    @Override
    public void handleCachePutError(RuntimeException exception, Cache cache, Object key, Object value) {
        log.warn("Redis PUT error for key [{}] in cache [{}]: {}. Proceeding without updating cache.",
                key, cache != null ? cache.getName() : "unknown", exception.getMessage());
    }

    @Override
    public void handleCacheEvictError(RuntimeException exception, Cache cache, Object key) {
        log.warn("Redis EVICT error for key [{}] in cache [{}]: {}. Proceeding without cache eviction.",
                key, cache != null ? cache.getName() : "unknown", exception.getMessage());
    }

    @Override
    public void handleCacheClearError(RuntimeException exception, Cache cache) {
        log.warn("Redis CLEAR error for cache [{}]: {}. Proceeding without cache clear.",
                cache != null ? cache.getName() : "unknown", exception.getMessage());
    }
}
