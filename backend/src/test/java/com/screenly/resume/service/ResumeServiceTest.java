package com.screenly.resume.service;

import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.repository.UserRepository;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.resume.dto.response.ResumeResponse;
import com.screenly.resume.dto.response.ResumeUploadResponse;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.resume.listener.ResumeAsyncListener;
import com.screenly.resume.repository.ResumeRepository;
import com.screenly.task.repository.ProcessingTaskRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doNothing;
import com.screenly.jd.entity.JobApplication;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.repository.JobApplicationRepository;
import com.screenly.jd.repository.JobDescriptionRepository;

@SpringBootTest
@ActiveProfiles("test")
public class ResumeServiceTest {

    @Autowired
    private ResumeService resumeService;

    @Autowired
    private ResumeRepository resumeRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ProcessingTaskRepository taskRepository;

    @MockitoBean
    private ResumeAsyncListener resumeAsyncListener;

    private User candidate;
    private User otherUser;

    @BeforeEach
    void setUp() {
        taskRepository.deleteAll();
        resumeRepository.deleteAll();
        userRepository.deleteAll();

        candidate = userRepository.save(User.builder()
                .email("candidate_test@example.com")
                .passwordHash("hashed")
                .fullName("Test Candidate")
                .role(Role.CANDIDATE)
                .build());

        otherUser = userRepository.save(User.builder()
                .email("other_candidate@example.com")
                .passwordHash("hashed")
                .fullName("Other Candidate")
                .role(Role.CANDIDATE)
                .build());

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(candidate, null, candidate.getAuthorities())
        );

        doNothing().when(resumeAsyncListener).processResume(any(), any());
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
        taskRepository.deleteAll();
        resumeRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void uploadResume_ValidPdf_Success() {
        byte[] pdfContent = "%PDF-1.4 test resume content".getBytes();
        MockMultipartFile file = new MockMultipartFile(
                "file", "my_cv.pdf", "application/pdf", pdfContent
        );

        ResumeUploadResponse response = resumeService.uploadResume(file);

        assertNotNull(response);
        assertNotNull(response.getResumeId());
        assertNotNull(response.getTaskId());
        assertEquals("my_cv.pdf", response.getOriginalFilename());
        assertEquals(ResumeStatus.UPLOADED, response.getStatus());

        Resume saved = resumeRepository.findById(response.getResumeId()).orElse(null);
        assertNotNull(saved);
        assertEquals(candidate.getId(), saved.getOwnerId());
    }

    @Test
    void getMyResumes_ReturnsUserResumesOnly() {
        resumeRepository.save(Resume.builder()
                .ownerId(candidate.getId())
                .originalFilename("cv1.pdf")
                .storageKey("key1.pdf")
                .contentType("application/pdf")
                .sizeBytes(1024L)
                .status(ResumeStatus.READY)
                .build());

        resumeRepository.save(Resume.builder()
                .ownerId(otherUser.getId())
                .originalFilename("cv2.pdf")
                .storageKey("key2.pdf")
                .contentType("application/pdf")
                .sizeBytes(2048L)
                .status(ResumeStatus.READY)
                .build());

        List<ResumeResponse> list = resumeService.getMyResumes();
        assertEquals(1, list.size());
        assertEquals("cv1.pdf", list.get(0).getOriginalFilename());
    }

    @Test
    void getResumeById_OwnershipEnforced() {
        Resume resume = resumeRepository.save(Resume.builder()
                .ownerId(otherUser.getId())
                .originalFilename("cv_other.pdf")
                .storageKey("key_other.pdf")
                .contentType("application/pdf")
                .sizeBytes(1024L)
                .status(ResumeStatus.READY)
                .build());

        // Authenticated as candidate, should not be able to view otherUser's resume
        AppException ex = assertThrows(AppException.class, () -> resumeService.getResumeById(resume.getId()));
        assertEquals(ErrorCode.UNAUTHORIZED, ex.getErrorCode());
    }

    // ===== F14: recruiter chỉ xem CV của mình hoặc của ứng viên đã apply vào JD của mình =====

    @Autowired
    private JobDescriptionRepository jdRepository;

    @Autowired
    private JobApplicationRepository jobApplicationRepository;

    private User saveRecruiterAndLogin(String email) {
        User recruiter = userRepository.save(User.builder()
                .email(email)
                .passwordHash("hashed")
                .fullName("Recruiter")
                .role(Role.RECRUITER)
                .build());
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(recruiter, null, recruiter.getAuthorities())
        );
        return recruiter;
    }

    private Resume saveCandidateResume() {
        return resumeRepository.save(Resume.builder()
                .ownerId(candidate.getId())
                .originalFilename("candidate_cv.pdf")
                .storageKey("candidate_cv.pdf")
                .contentType("application/pdf")
                .sizeBytes(1024L)
                .status(ResumeStatus.READY)
                .build());
    }

    @Test
    void getResumeById_UnrelatedRecruiter_ThrowsUnauthorized() {
        Resume resume = saveCandidateResume();
        saveRecruiterAndLogin("recruiter_unrelated_cv@example.com");

        AppException ex = assertThrows(AppException.class, () -> resumeService.getResumeById(resume.getId()));
        assertEquals(ErrorCode.UNAUTHORIZED, ex.getErrorCode());
        AppException fileEx = assertThrows(AppException.class, () -> resumeService.getResumeResource(resume.getId()));
        assertEquals(ErrorCode.UNAUTHORIZED, fileEx.getErrorCode());
    }

    @Test
    void getResumeById_RecruiterWithApplicationToOwnJd_CanView() {
        Resume resume = saveCandidateResume();
        User recruiter = saveRecruiterAndLogin("recruiter_applied_cv@example.com");
        var jd = jdRepository.save(JobDescription.builder()
                .ownerId(recruiter.getId())
                .title("Backend Developer")
                .rawText("Java")
                .build());
        jobApplicationRepository.save(JobApplication.builder()
                .jdId(jd.getId())
                .candidateId(candidate.getId())
                .resumeId(resume.getId())
                .build());

        ResumeResponse response = resumeService.getResumeById(resume.getId());

        assertEquals(resume.getId(), response.getId());
        jobApplicationRepository.deleteAll();
        jdRepository.deleteAll();
    }

    @Test
    void deleteResume_Success() {
        Resume resume = resumeRepository.save(Resume.builder()
                .ownerId(candidate.getId())
                .originalFilename("to_delete.pdf")
                .storageKey("to_delete.pdf")
                .contentType("application/pdf")
                .sizeBytes(1024L)
                .status(ResumeStatus.READY)
                .build());

        resumeService.deleteResume(resume.getId());

        assertFalse(resumeRepository.existsById(resume.getId()));
    }
}
