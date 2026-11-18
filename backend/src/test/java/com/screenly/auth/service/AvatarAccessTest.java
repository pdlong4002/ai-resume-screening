package com.screenly.auth.service;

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
import com.screenly.screening.entity.Screening;
import com.screenly.screening.entity.ScreeningItem;
import com.screenly.screening.repository.ScreeningItemRepository;
import com.screenly.screening.repository.ScreeningRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * N14a (G95): ai được xem ảnh đại diện. Chạy truy vấn quan hệ recruiter–ứng viên thật trên H2.
 */
@SpringBootTest
@ActiveProfiles("test")
class AvatarAccessTest {

    @Autowired private AvatarServiceImpl avatarService;
    @Autowired private UserRepository userRepository;
    @Autowired private JobDescriptionRepository jdRepository;
    @Autowired private JobApplicationRepository jobApplicationRepository;
    @Autowired private ResumeRepository resumeRepository;
    @Autowired private ScreeningRepository screeningRepository;
    @Autowired private ScreeningItemRepository screeningItemRepository;

    private User recruiter;
    private User otherRecruiter;
    private User candidate;
    private JobDescription jd;

    @BeforeEach
    void setUp() {
        clean();
        recruiter = saveUser("av_recruiter@example.com", Role.RECRUITER, false);
        otherRecruiter = saveUser("av_other@example.com", Role.RECRUITER, false);
        candidate = saveUser("av_candidate@example.com", Role.CANDIDATE, true);
        jd = jdRepository.save(JobDescription.builder().ownerId(recruiter.getId()).title("Backend").rawText("Java").build());
    }

    @AfterEach
    void tearDown() {
        clean();
    }

    @Test
    void selfAndAdmin_canAlwaysView() {
        User admin = saveUser("av_admin@example.com", Role.ADMIN, false);
        candidate.setAvatarVisibleToRecruiters(false);

        assertThat(avatarService.canView(candidate, candidate)).isTrue();
        assertThat(avatarService.canView(admin, candidate)).isTrue();
    }

    @Test
    void recruiter_needsCandidateConsent_andARealRelation() {
        Resume cv = saveResume(candidate.getId());
        jobApplicationRepository.save(JobApplication.builder()
                .jdId(jd.getId()).candidateId(candidate.getId()).resumeId(cv.getId()).build());

        assertThat(avatarService.canView(recruiter, candidate)).isTrue();
        assertThat(avatarService.canView(otherRecruiter, candidate)).isFalse();

        candidate.setAvatarVisibleToRecruiters(false);
        assertThat(avatarService.canView(recruiter, candidate)).isFalse();
    }

    @Test
    void screeningRelation_countsOnlyWhenNotBlind() {
        Resume cv = saveResume(candidate.getId());
        Screening blind = screeningRepository.save(Screening.builder()
                .recruiterId(recruiter.getId()).jdId(jd.getId()).name("Blind").blindMode(true).build());
        screeningItemRepository.save(ScreeningItem.builder().screeningId(blind.getId()).resumeId(cv.getId()).build());

        assertThat(avatarService.canView(recruiter, candidate)).isFalse();

        blind.setBlindMode(false);
        screeningRepository.save(blind);
        assertThat(avatarService.canView(recruiter, candidate)).isTrue();
    }

    @Test
    void candidate_cannotViewOtherUsers() {
        User other = saveUser("av_candidate2@example.com", Role.CANDIDATE, true);

        assertThat(avatarService.canView(candidate, other)).isFalse();
        assertThat(avatarService.canView(candidate, recruiter)).isFalse();
    }

    private User saveUser(String email, Role role, boolean visible) {
        return userRepository.save(User.builder().email(email).passwordHash("x").fullName(email).role(role)
                .avatarVisibleToRecruiters(visible).build());
    }

    private Resume saveResume(Long ownerId) {
        return resumeRepository.save(Resume.builder().ownerId(ownerId).originalFilename("cv.pdf").storageKey("cv.pdf")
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
