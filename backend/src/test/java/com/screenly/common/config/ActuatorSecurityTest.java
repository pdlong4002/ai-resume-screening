package com.screenly.common.config;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * F20 (G93): /actuator/health công khai nhưng không lộ chi tiết; metrics và info chỉ ADMIN.
 */
@SpringBootTest
@ActiveProfiles("test")
class ActuatorSecurityTest {

    @Autowired
    private WebApplicationContext context;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }

    @Test
    void healthIsPublicWithoutDetails() throws Exception {
        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").exists())
                .andExpect(jsonPath("$.components").doesNotExist());
    }

    @Test
    void healthShowsDetailsToAdmin() throws Exception {
        mockMvc.perform(get("/actuator/health").with(user("admin@screenly.ai").roles("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.components").exists());
    }

    @Test
    void metricsRequireAuthentication() throws Exception {
        mockMvc.perform(get("/actuator/metrics")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/actuator/metrics/screenly.ai.call")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/actuator/info")).andExpect(status().isUnauthorized());
    }

    @Test
    void metricsAreForbiddenForNonAdmins() throws Exception {
        mockMvc.perform(get("/actuator/metrics").with(user("candidate@screenly.ai").roles("CANDIDATE")))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/actuator/info").with(user("recruiter@screenly.ai").roles("RECRUITER")))
                .andExpect(status().isForbidden());
    }

    @Test
    void metricsAreAvailableToAdmin() throws Exception {
        mockMvc.perform(get("/actuator/metrics").with(user("admin@screenly.ai").roles("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.names").isArray());
    }
}
