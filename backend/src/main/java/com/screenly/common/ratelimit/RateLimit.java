package com.screenly.common.ratelimit;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Annotation áp dụng Rate Limiting trên Controller endpoint.
 * Thực thi thông qua thuật toán Sliding Window với Redis Lua script (atomic).
 */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
public @interface RateLimit {

    /**
     * Giới hạn số lượng request tối đa được phép trong cửa sổ thời gian.
     */
    int limit() default 10;

    /**
     * Độ dài cửa sổ thời gian (tính bằng giây). Mặc định 60 giây.
     */
    int durationInSeconds() default 60;

    /**
     * Tên định danh endpoint hoặc key tùy chọn. Nếu để trống, mặc định dùng [ClassName.MethodName].
     */
    String key() default "";
}
