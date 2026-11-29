package com.screenly.screening.service;

import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.repository.UserRepository;
import com.screenly.jd.entity.JobApplication;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.repository.JobApplicationRepository;
import com.screenly.jd.repository.JobDescriptionRepository;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.resume.repository.ResumeRepository;
import com.screenly.screening.dto.response.BatchUploadResponse;
import com.screenly.screening.entity.Screening;
import com.screenly.screening.repository.ScreeningItemRepository;
import com.screenly.screening.repository.ScreeningRepository;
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

import static org.assertj.core.api.Assertions.assertThat;

/**
 * F22: thêm ứng viên từ Kho ứng viên vào phiên lọc dùng cùng phạm vi với Kho ứng viên:
 * CV của recruiter hoặc CV ứng viên đã ứng tuyển vào JD của recruiter; CV người khác vẫn bị từ chối.
 */
@SpringBootTest
@ActiveProfiles("test")
class ScreeningImportAccessTest {

    @Autowired private ScreeningService screeningService;
    @Autowired private ScreeningRepository screeningRepository;
    @Autowired private ScreeningItemRepository screeningItemRepository;
    @Autowired private ResumeRepository resumeRepository;
    @Autowired private JobDescriptionRepository jdRepository;
    @Autowired private JobApplicationRepository jobApplicationRepository;
    @Autowired private UserRepository userRepository;

    @MockitoBean private ScreeningBatchAsyncProcessor screeningBatchAsyncProcessor;

    private Screening screening;
    private Resume own;
    private Resume applied;
    private Resume stranger;

    @BeforeEach
    void setUp() {
        clean();
        User recruiter = saveUser("imp_recruiter@example.com", Role.RECRUITER);
        User candidate = saveUser("imp_candidate@example.com", Role.CANDIDATE);
        User other = saveUser("imp_other@example.com", Role.CANDIDATE);
        JobDescription jd = jdRepository.save(JobDescription.builder()
                .ownerId(recruiter.getId()).title("Backend").rawText("Java").build());
        screening = screeningRepository.save(Screening.builder()
                .recruiterId(recruiter.getId()).jdId(jd.getId()).name("Batch").build());

        own = saveResume(recruiter.getId(), "own.pdf");
        applied = saveResume(candidate.getId(), "applied.pdf");
        stranger = saveResume(other.getId(), "stranger.pdf");
        jobApplicationRepository.save(JobApplication.builder()
                .jdId(jd.getId()).candidateId(candidate.getId()).resumeId(applied.getId()).build());

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(recruiter, null, recruiter.getAuthorities()));
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
        clean();
    }

    @Test
    void importsOwnAndAppliedResumes_rejectsOthers() {
        BatchUploadResponse res = screeningService.importResumesFromTalentPool(screening.getId(),
                List.of(own.getId(), applied.getId(), stranger.getId()));

        assertThat(res.getAcceptedFiles()).isEqualTo(2);
        assertThat(res.getFailedFiles()).isEqualTo(1);
        assertThat(res.getBatchTaskId()).isNotNull();
        assertThat(screeningItemRepository.findByScreeningIdAndResumeId(screening.getId(), applied.getId())).isPresent();
        assertThat(screeningItemRepository.findByScreeningIdAndResumeId(screening.getId(), stranger.getId())).isEmpty();
    }

    /** T1 (N31): CV ứng viên đã công khai cho nhà tuyển dụng nhập được vào phiên lọc, nhưng chỉ khi đã READY. */
    @Test
    void importsOpenToRecruitersResume_onlyWhenReady() {
        stranger.setOpenToRecruiters(true);
        resumeRepository.save(stranger);
        Resume openProcessing = saveResume(stranger.getOwnerId(), "open-processing.pdf");
        openProcessing.setOpenToRecruiters(true);
        openProcessing.setStatus(ResumeStatus.PROCESSING);
        resumeRepository.save(openProcessing);

        BatchUploadResponse res = screeningService.importResumesFromTalentPool(screening.getId(),
                List.of(stranger.getId(), openProcessing.getId()));

        assertThat(res.getAcceptedFiles()).isEqualTo(1);
        assertThat(res.getFailedFiles()).isEqualTo(1);
        assertThat(screeningItemRepository.findByScreeningIdAndResumeId(screening.getId(), stranger.getId())).isPresent();
        assertThat(screeningItemRepository.findByScreeningIdAndResumeId(screening.getId(), openProcessing.getId())).isEmpty();
    }

    private User saveUser(String email, Role role) {
        return userRepository.save(User.builder().email(email).passwordHash("x").fullName(email).role(role).build());
    }

    private Resume saveResume(Long ownerId, String filename) {
        return resumeRepository.save(Resume.builder().ownerId(ownerId).originalFilename(filename).storageKey(filename)
                .contentType("application/pdf").sizeBytes(1L).status(ResumeStatus.READY).build());
    }

    private void clean() {
        screeningItemRepository.deleteAll();
        screeningRepository.deleteAll();
        jobApplicationRepository.deleteAll();
        jdRepository.deleteAll();
        resumeRepository.deleteAll();
        userRepository.deleteAll();
    }
}
