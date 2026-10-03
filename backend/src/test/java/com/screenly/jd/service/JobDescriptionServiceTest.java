package com.screenly.jd.service;

import com.screenly.ai.client.LlmClient;
import com.screenly.ai.dto.JdStructuredData;
import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.repository.UserRepository;
import com.screenly.jd.dto.request.JdCreateRequest;
import com.screenly.jd.dto.response.JdResponse;
import com.screenly.jd.dto.response.JdSampleResponse;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.enums.JdSourceType;
import com.screenly.jd.repository.JobDescriptionRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;

@SpringBootTest
@ActiveProfiles("test")
public class JobDescriptionServiceTest {

    @Autowired
    private JobDescriptionService jdService;

    @Autowired
    private JobDescriptionRepository jdRepository;

    @Autowired
    private com.screenly.jd.repository.JdSkillRepository jdSkillRepository;

    @Autowired
    private UserRepository userRepository;

    @MockitoBean
    private LlmClient llmClient;

    private User recruiter;

    @BeforeEach
    void setUp() {
        jdSkillRepository.deleteAll();
        jdRepository.deleteAll();
        userRepository.deleteAll();

        recruiter = userRepository.save(User.builder()
                .email("recruiter_test@example.com")
                .passwordHash("hashed")
                .fullName("Test Recruiter")
                .role(Role.RECRUITER)
                .build());

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(recruiter, null, recruiter.getAuthorities())
        );

        when(llmClient.extractJson(anyString(), anyString(), eq(JdStructuredData.class)))
                .thenReturn(new JdStructuredData(
                        "Senior Java Developer",
                        List.of("Java", "Spring Boot", "MySQL"),
                        List.of("Docker", "Kubernetes"),
                        3,
                        "BACHELOR",
                        List.of("Develop REST APIs"),
                        "Hanoi",
                        "HYBRID"
                ));
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
        jdSkillRepository.deleteAll();
        jdRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void createJobDescription_WithRawText_Success() {
        JdCreateRequest request = JdCreateRequest.builder()
                .text("Looking for Senior Java Developer with Spring Boot experience.")
                .build();

        JdResponse response = jdService.createJobDescription(request);

        assertNotNull(response);
        assertNotNull(response.getId());
        assertEquals("Senior Java Developer", response.getTitle());
        assertEquals(3, response.getMinYears());
        assertEquals(JdSourceType.TEXT, response.getSourceType());
        assertNotNull(response.getParsedData());
        assertEquals(3, response.getParsedData().requiredSkills().size());

        var skills = jdSkillRepository.findByJdId(response.getId());
        assertFalse(skills.isEmpty());
        assertEquals(5, skills.size());
    }

    @Test
    void getSampleJds_ReturnsAvailableSamples() {
        List<JdSampleResponse> samples = jdService.getSampleJds();

        assertNotNull(samples);
        assertFalse(samples.isEmpty());
        assertTrue(samples.stream().anyMatch(s -> s.getTitle().contains("Java")));
    }

    @Test
    void getJobDescription_ReturnsExistingJd() {
        JobDescription saved = jdRepository.save(JobDescription.builder()
                .ownerId(recruiter.getId())
                .title("DevOps Engineer")
                .rawText("DevOps Engineer needed")
                .sourceType(JdSourceType.TEXT)
                .minYears(2)
                .educationLevel("BACHELOR")
                .build());

        JdResponse response = jdService.getJobDescription(saved.getId());

        assertNotNull(response);
        assertEquals(saved.getId(), response.getId());
        assertEquals("DevOps Engineer", response.getTitle());
    }
}
