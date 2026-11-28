package com.screenly.demo;

import com.screenly.auth.repository.UserRepository;
import com.screenly.jd.enums.JobApplicationStatus;
import com.screenly.jd.repository.JobApplicationRepository;
import com.screenly.jd.repository.JobDescriptionRepository;
import com.screenly.jd.repository.OfferRepository;
import com.screenly.matching.repository.MatchResultRepository;
import com.screenly.resume.repository.ResumeRepository;
import com.screenly.screening.repository.ScreeningItemRepository;
import com.screenly.screening.repository.ScreeningRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import static org.assertj.core.api.Assertions.assertThat;

/** N27: profile demo nạp đủ dữ liệu khi khởi động (không gọi AI) và chạy lại không nhân đôi. */
@SpringBootTest
@ActiveProfiles({"test", "demo"})
class DemoDataSeederTest {

    @Autowired private DemoDataSeeder seeder;
    @Autowired private UserRepository userRepository;
    @Autowired private ResumeRepository resumeRepository;
    @Autowired private JobDescriptionRepository jdRepository;
    @Autowired private MatchResultRepository matchResultRepository;
    @Autowired private JobApplicationRepository jobApplicationRepository;
    @Autowired private OfferRepository offerRepository;
    @Autowired private ScreeningRepository screeningRepository;
    @Autowired private ScreeningItemRepository screeningItemRepository;

    @Test
    void seedsAccountsCvsJobsMatchesAndPipeline_Idempotent() throws Exception {
        assertThat(userRepository.existsByEmail(DemoDataSeeder.RECRUITER_EMAIL)).isTrue();
        assertThat(userRepository.existsByEmail(DemoDataSeeder.CANDIDATE_EMAIL)).isTrue();
        long resumes = resumeRepository.count();
        assertThat(resumes).isGreaterThanOrEqualTo(30);
        assertThat(jdRepository.count()).isGreaterThanOrEqualTo(10);
        assertThat(matchResultRepository.count()).isGreaterThanOrEqualTo(10);
        assertThat(jobApplicationRepository.findAll()).extracting(a -> a.getStatus())
                .contains(JobApplicationStatus.REVIEWING, JobApplicationStatus.SHORTLISTED, JobApplicationStatus.INTERVIEW,
                        JobApplicationStatus.OFFER, JobApplicationStatus.HIRED, JobApplicationStatus.REJECTED);
        assertThat(offerRepository.count()).isEqualTo(1);
        // Phiên lọc mẫu đã chấm xong, có CV
        assertThat(screeningRepository.findAll()).filteredOn(sc -> DemoDataSeeder.DEMO_SCREENING.equals(sc.getName())).singleElement()
                .satisfies(sc -> assertThat(screeningItemRepository.findByScreeningIdOrderByCreatedAtDesc(sc.getId())).isNotEmpty());

        seeder.run(null);
        assertThat(resumeRepository.count()).isEqualTo(resumes);
        assertThat(screeningRepository.findAll()).filteredOn(sc -> DemoDataSeeder.DEMO_SCREENING.equals(sc.getName())).hasSize(1);
    }
}
