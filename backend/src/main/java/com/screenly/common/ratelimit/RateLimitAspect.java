package com.screenly.common.ratelimit;

import com.screenly.auth.entity.User;
import com.screenly.common.exception.RateLimitExceededException;
import com.screenly.common.utils.FindAuthenticatedUser;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.reflect.MethodSignature;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.lang.reflect.Method;

/**
 * Aspect chặn các lời gọi phương thức có gắn @RateLimit:
 * - Xác định định danh client (userId hoặc client IP).
 * - Kiểm tra hạn mức qua RateLimiterService.
 * - Gắn các header X-RateLimit-Limit, X-RateLimit-Remaining và Retry-After vào HTTP response.
 * - Ném RateLimitExceededException (HTTP 429) khi vượt quá hạn mức.
 */
@Slf4j
@Aspect
@Component
@RequiredArgsConstructor
public class RateLimitAspect {

    private final RateLimiterService rateLimiterService;
    private final FindAuthenticatedUser securityUtils;

    @Around("@annotation(com.screenly.common.ratelimit.RateLimit)")
    public Object enforceRateLimit(ProceedingJoinPoint joinPoint) throws Throwable {
        MethodSignature signature = (MethodSignature) joinPoint.getSignature();
        Method method = signature.getMethod();
        RateLimit rateLimit = method.getAnnotation(RateLimit.class);

        if (rateLimit == null) {
            return joinPoint.proceed();
        }

        HttpServletRequest request = getCurrentHttpRequest();
        HttpServletResponse response = getCurrentHttpResponse();

        String clientIdentifier = resolveClientIdentifier(request);
        String endpointKey = StringUtils.hasText(rateLimit.key())
                ? rateLimit.key()
                : method.getDeclaringClass().getSimpleName() + "." + method.getName();

        String redisKey = String.format("rate_limit:%s:%s", clientIdentifier, endpointKey);

        RateLimitResult result = rateLimiterService.tryAcquire(
                redisKey,
                rateLimit.limit(),
                rateLimit.durationInSeconds()
        );

        if (response != null) {
            response.setHeader("X-RateLimit-Limit", String.valueOf(rateLimit.limit()));
            response.setHeader("X-RateLimit-Remaining", String.valueOf(result.getRemaining()));
        }

        if (!result.isAllowed()) {
            if (response != null) {
                response.setHeader("Retry-After", String.valueOf(result.getRetryAfterSeconds()));
            }
            log.warn("Rate limit exceeded for client [{}] on endpoint [{}]. Allowed: {}/{}s. Retry after: {}s",
                    clientIdentifier, endpointKey, rateLimit.limit(), rateLimit.durationInSeconds(), result.getRetryAfterSeconds());
            throw new RateLimitExceededException(result.getRetryAfterSeconds());
        }

        return joinPoint.proceed();
    }

    private String resolveClientIdentifier(HttpServletRequest request) {
        try {
            User user = securityUtils.getAuthenticatedUser();
            if (user != null && user.getId() != null) {
                return "user:" + user.getId();
            }
        } catch (Exception ignored) {
            // Unauthenticated request, fallback to IP address
        }

        if (request != null) {
            String xForwardedFor = request.getHeader("X-Forwarded-For");
            if (StringUtils.hasText(xForwardedFor)) {
                return "ip:" + xForwardedFor.split(",")[0].trim();
            }
            return "ip:" + request.getRemoteAddr();
        }

        return "unknown";
    }

    private HttpServletRequest getCurrentHttpRequest() {
        ServletRequestAttributes attrs = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
        return attrs != null ? attrs.getRequest() : null;
    }

    private HttpServletResponse getCurrentHttpResponse() {
        ServletRequestAttributes attrs = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
        return attrs != null ? attrs.getResponse() : null;
    }
}
