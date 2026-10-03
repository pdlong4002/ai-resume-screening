package com.screenly.matching.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.screenly.ai.service.VectorStoreService;
import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.repository.UserRepository;
import com.screenly.common.exception.GlobalExceptionHandler;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.repository.JobDescriptionRepository;
import com.screenly.matching.dto.request.SemanticSearchRequest;
import com.screenly.matching.dto.response.SemanticSearchResultDto;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.repository.ResumeRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import com.screenly.matching.dto.request.MatchRequest;
import com.screenly.matching.dto.response.MatchResponse;
import com.screenly.matching.service.MatchingService;

import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@ActiveProfiles("test")
public class MatchingControllerTest {

    private MockMvc mockMvc;

    @Autowired
    private MatchingController matchingController;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ResumeRepository resumeRepository;

    @Autowired
    private JobDescriptionRepository jdRepository;

    @MockitoBean
    private VectorStoreService vectorStoreService;

    @MockitoBean
    private MatchingService matchingService;

    private User candidate;
    private Resume testResume;
    private JobDescription testJd;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(matchingController)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();

        jdRepository.deleteAll();
        resumeRepository.deleteAll();
        userRepository.deleteAll();

        candidate = userRepository.save(User.builder()
                .email("candidate_match@example.com")
                .passwordHash("hashed")
                .fullName("Test Candidate")
                .role(Role.CANDIDATE)
                .build());

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(candidate, null, candidate.getAuthorities())
        );

        testResume = resumeRepository.save(Resume.builder()
                .ownerId(candidate.getId())
                .originalFilename("cv_long.pdf")
                .storageKey("key-123.pdf")
                .contentType("application/pdf")
                .sizeBytes(1024L)
                .rawText("Java developer with Spring Boot")
                .build());

        testJd = jdRepository.save(JobDescription.builder()
                .ownerId(candidate.getId())
                .title("Java Backend Developer")
                .rawText("Require Java and Spring Boot experience")
                .build());
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
        jdRepository.deleteAll();
        resumeRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void searchSimilarResumes_Success() throws Exception {
        SemanticSearchRequest request = SemanticSearchRequest.builder()
                .query("Java Spring Boot Developer")
                .topK(3)
                .threshold(0.5)
                .build();

        SemanticSearchResultDto mockResult = SemanticSearchResultDto.builder()
                .documentId("resume:" + testResume.getId())
                .resumeId(testResume.getId())
                .similarityScore(0.85)
                .snippet("Java developer with Spring Boot...")
                .metadata(Map.of("type", "RESUME"))
                .build();

        when(vectorStoreService.searchSimilar(anyString(), anyInt(), anyDouble()))
                .thenReturn(List.of(mockResult));

        mockMvc.perform(post("/api/matches/semantic-search")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(1000))
                .andExpect(jsonPath("$.result[0].resumeId").value(testResume.getId()))
                .andExpect(jsonPath("$.result[0].similarityScore").value(0.85));
    }

    @Test
    void searchSimilarResumes_BlankQuery_BadRequest() throws Exception {
        SemanticSearchRequest request = SemanticSearchRequest.builder()
                .query("   ")
                .build();

        mockMvc.perform(post("/api/matches/semantic-search")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }


    @Test
    void matchResumeWithJd_Success() throws Exception {
        MatchRequest request = MatchRequest.builder()
                .resumeId(testResume.getId())
                .jdId(testJd.getId())
                .build();

        MatchResponse response = MatchResponse.builder()
                .id(100L)
                .resumeId(testResume.getId())
                .resumeFilename(testResume.getOriginalFilename())
                .jdId(testJd.getId())
                .jdTitle(testJd.getTitle())
                .score(85)
                .matchedSkills(List.of("Java", "Spring Boot"))
                .formulaVersion("v1")
                .build();

        when(matchingService.matchResumeWithJd(any(MatchRequest.class))).thenReturn(response);

        mockMvc.perform(post("/api/matches")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.code").value(1000))
                .andExpect(jsonPath("$.result.id").value(100))
                .andExpect(jsonPath("$.result.score").value(85))
                .andExpect(jsonPath("$.result.resumeId").value(testResume.getId()))
                .andExpect(jsonPath("$.result.jdId").value(testJd.getId()));
    }

    @Test
    void matchResumeWithJd_NullFields_BadRequest() throws Exception {
        MatchRequest request = MatchRequest.builder()
                .resumeId(null)
                .jdId(null)
                .build();

        mockMvc.perform(post("/api/matches")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void getMatchById_Success() throws Exception {
        MatchResponse response = MatchResponse.builder()
                .id(100L)
                .resumeId(testResume.getId())
                .jdId(testJd.getId())
                .score(90)
                .build();

        when(matchingService.getMatchById(100L)).thenReturn(response);

        mockMvc.perform(get("/api/matches/100"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(1000))
                .andExpect(jsonPath("$.result.id").value(100))
                .andExpect(jsonPath("$.result.score").value(90));
    }

    @Test
    void getMyMatches_Success() throws Exception {
        MatchResponse response = MatchResponse.builder()
                .id(100L)
                .resumeId(testResume.getId())
                .jdId(testJd.getId())
                .score(88)
                .build();

        when(matchingService.getMyMatches()).thenReturn(List.of(response));

        mockMvc.perform(get("/api/matches/me"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(1000))
                .andExpect(jsonPath("$.result[0].id").value(100))
                .andExpect(jsonPath("$.result[0].score").value(88));
    }

    @Test
    void getSemanticSimilarity_Success() throws Exception {
        when(vectorStoreService.calculateSimilarity(eq(testResume.getId()), anyString()))
                .thenReturn(0.82);

        mockMvc.perform(get("/api/matches/similarity")
                        .param("resumeId", testResume.getId().toString())
                        .param("jdId", testJd.getId().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(1000))
                .andExpect(jsonPath("$.result.resumeId").value(testResume.getId()))
                .andExpect(jsonPath("$.result.jdId").value(testJd.getId()))
                .andExpect(jsonPath("$.result.rawSimilarityScore").value(0.82))
                .andExpect(jsonPath("$.result.calibratedScore").value(82));
    }

    @Test
    void getSemanticSimilarity_ResumeNotFound() throws Exception {
        mockMvc.perform(get("/api/matches/similarity")
                        .param("resumeId", "999999")
                        .param("jdId", testJd.getId().toString()))
                .andExpect(status().isNotFound());
    }
}
