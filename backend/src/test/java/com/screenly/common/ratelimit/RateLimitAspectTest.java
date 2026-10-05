package com.screenly.common.ratelimit;

import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.common.exception.RateLimitExceededException;
import com.screenly.common.utils.FindAuthenticatedUser;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.reflect.MethodSignature;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.lang.reflect.Method;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class RateLimitAspectTest {

    @Mock
    private RateLimiterService rateLimiterService;

    @Mock
    private FindAuthenticatedUser securityUtils;

    @Mock
    private ProceedingJoinPoint joinPoint;

    @Mock
    private MethodSignature methodSignature;

    private RateLimitAspect aspect;
    private MockHttpServletRequest request;
    private MockHttpServletResponse response;

    // Dummy controller method for reflection testing
    public static class TestController {
        @RateLimit(limit = 5, durationInSeconds = 30, key = "test.endpoint")
        public String sampleMethod() {
            return "success";
        }
    }

    @BeforeEach
    void setUp() {
        aspect = new RateLimitAspect(rateLimiterService, securityUtils);
        request = new MockHttpServletRequest();
        response = new MockHttpServletResponse();
        RequestContextHolder.setRequestAttributes(new ServletRequestAttributes(request, response));
    }

    @Test
    @DisplayName("enforceRateLimit() proceeds and sets headers when within limit")
    void enforceRateLimit_Allowed_SetsHeadersAndProceeds() throws Throwable {
        Method method = TestController.class.getMethod("sampleMethod");
        when(joinPoint.getSignature()).thenReturn(methodSignature);
        when(methodSignature.getMethod()).thenReturn(method);
        when(joinPoint.proceed()).thenReturn("success");

        User user = User.builder().id(99L).role(Role.CANDIDATE).email("user@test.com").build();
        when(securityUtils.getAuthenticatedUser()).thenReturn(user);

        when(rateLimiterService.tryAcquire(eq("rate_limit:user:99:test.endpoint"), eq(5), eq(30)))
                .thenReturn(RateLimitResult.allowed(4));

        Object result = aspect.enforceRateLimit(joinPoint);

        assertEquals("success", result);
        assertEquals("5", response.getHeader("X-RateLimit-Limit"));
        assertEquals("4", response.getHeader("X-RateLimit-Remaining"));
        assertNull(response.getHeader("Retry-After"));
    }

    @Test
    @DisplayName("enforceRateLimit() throws RateLimitExceededException and sets Retry-After header when exceeded")
    void enforceRateLimit_Exceeded_ThrowsException() throws Throwable {
        Method method = TestController.class.getMethod("sampleMethod");
        when(joinPoint.getSignature()).thenReturn(methodSignature);
        when(methodSignature.getMethod()).thenReturn(method);

        when(securityUtils.getAuthenticatedUser()).thenThrow(new RuntimeException("Not logged in"));
        request.setRemoteAddr("192.168.1.100");

        when(rateLimiterService.tryAcquire(eq("rate_limit:ip:192.168.1.100:test.endpoint"), eq(5), eq(30)))
                .thenReturn(RateLimitResult.rejected(18));

        RateLimitExceededException ex = assertThrows(RateLimitExceededException.class, () -> {
            aspect.enforceRateLimit(joinPoint);
        });

        assertEquals(18L, ex.getRetryAfterSeconds());
        assertEquals("18", response.getHeader("Retry-After"));
        assertEquals("0", response.getHeader("X-RateLimit-Remaining"));
        verify(joinPoint, never()).proceed();
    }
}
