package com.screenly.screening.service;

import com.screenly.screening.dto.response.ScreeningStatsResponse;
import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.repository.UserRepository;
import com.screenly.common.dto.PageResponse;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.repository.JobDescriptionRepository;
import com.screenly.matching.entity.MatchResult;
import com.screenly.matching.repository.MatchResultRepository;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.resume.repository.ResumeRepository;
import com.screenly.resume.service.ResumeService;
import com.screenly.common.exception.AppException;
import com.screenly.screening.dto.response.ScreeningItemResponse;
import com.screenly.screening.entity.Screening;
import com.screenly.screening.entity.ScreeningItem;
import com.screenly.screening.enums.ScreeningDecision;
import com.screenly.screening.enums.ScreeningStatus;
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

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Kết quả screening lọc / sắp xếp / phân trang bằng SQL (G33).
 * 5 CV: điểm 90, 70, 50, 30 và 1 CV chưa có điểm. CV điểm 70 có thêm một dòng match cũ (điểm 10).
 */
@SpringBootTest
@ActiveProfiles("test")
class ScreeningResultsQueryTest {

    @Autowired private ScreeningService screeningService;
    @Autowired private ScreeningRepository screeningRepository;
    @Autowired private ScreeningItemRepository screeningItemRepository;
    @Autowired private MatchResultRepository matchResultRepository;
    @Autowired private ResumeRepository resumeRepository;
    @Autowired private JobDescriptionRepository jdRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private ResumeService resumeService;

    private Screening screening;

    @BeforeEach
    void setUp() {
        clean();
        User recruiter = userRepository.save(User.builder()
                .email("results_recruiter@example.com").passwordHash("x").fullName("R").role(Role.RECRUITER).build());
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(recruiter, null, recruiter.getAuthorities()));

        JobDescription jd = jdRepository.save(JobDescription.builder()
                .ownerId(recruiter.getId()).title("Backend").rawText("Java").build());
        screening = screeningRepository.save(Screening.builder()
                .recruiterId(recruiter.getId()).jdId(jd.getId()).name("Batch").status(ScreeningStatus.COMPLETED).build());

        Integer[] scores = {90, 70, 50, 30, null};
        for (int i = 0; i < scores.length; i++) {
            Resume resume = resumeRepository.save(Resume.builder()
                    .ownerId(recruiter.getId()).originalFilename("cv" + i + ".pdf").storageKey("cv" + i)
                    .contentType("application/pdf").sizeBytes(1L).status(ResumeStatus.READY).build());
            screeningItemRepository.save(ScreeningItem.builder()
                    .screeningId(screening.getId()).resumeId(resume.getId())
                    .decision(i == 0 ? ScreeningDecision.SHORTLISTED : ScreeningDecision.PENDING).build());
            if (i == 1) {
                // Dòng cũ (v1) được lưu trước, nên có id nhỏ hơn và không được dùng
                saveMatch(resume.getId(), jd.getId(), 10, "v1");
            }
            if (scores[i] != null) {
                saveMatch(resume.getId(), jd.getId(), scores[i], "v2");
            }
        }
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
        clean();
    }

    /** N15: thống kê cả phiên dùng match mới nhất của mỗi CV, bỏ CV chưa có điểm. */
    @Test
    void stats_coverWholeScreening_usingLatestMatchPerResume() {
        ScreeningStatsResponse stats = screeningService.getScreeningStats(screening.getId());

        assertThat(stats.getTotalItems()).isEqualTo(5);
        assertThat(stats.getScoredCount()).isEqualTo(4);
        assertThat(stats.getAvgScore()).isEqualTo(60);
        assertThat(stats.getMaxScore()).isEqualTo(90);
        assertThat(stats.getMinScore()).isEqualTo(30);
        assertThat(stats.getScoreBrackets()).extracting(ScreeningStatsResponse.Bracket::getCount)
                .containsExactly(1, 1, 1, 0, 1);
        assertThat(stats.getAvgSkill()).isEqualTo(60);
        assertThat(stats.getAvgExperience()).isEqualTo(100);
        assertThat(stats.getAvgSemantic()).isNull();
        assertThat(stats.getShortlisted()).isEqualTo(1);
        assertThat(stats.getPending()).isEqualTo(4);
        assertThat(stats.getRejected()).isZero();
    }

    @Test
    void sortByScoreDesc_UsesNewestMatch_UnscoredLast_AndPages() {
        PageResponse<ScreeningItemResponse> page1 = results(1, 2, "score", "desc", null, null, null);
        PageResponse<ScreeningItemResponse> page3 = results(3, 2, "score", "desc", null, null, null);

        assertThat(page1.getTotalElements()).isEqualTo(5);
        assertThat(page1.getTotalPages()).isEqualTo(3);
        assertThat(page1.getItems()).extracting(ScreeningItemResponse::getScore).containsExactly(90, 70);
        assertThat(page3.getItems()).hasSize(1);
        assertThat(page3.getItems().get(0).getScore()).isNull();
    }

    @Test
    void sortByScoreAsc() {
        PageResponse<ScreeningItemResponse> page = results(1, 10, "score", "asc", null, null, null);

        assertThat(page.getItems()).extracting(ScreeningItemResponse::getScore)
                .containsExactly(null, 30, 50, 70, 90);
    }

    @Test
    void filterByScoreRange_AndDecision() {
        PageResponse<ScreeningItemResponse> range = results(1, 10, "score", "desc", null, 40, 80);
        PageResponse<ScreeningItemResponse> shortlisted = results(1, 10, "score", "desc", ScreeningDecision.SHORTLISTED, null, null);

        assertThat(range.getItems()).extracting(ScreeningItemResponse::getScore).containsExactly(70, 50);
        assertThat(range.getTotalElements()).isEqualTo(2);
        assertThat(shortlisted.getItems()).extracting(ScreeningItemResponse::getScore).containsExactly(90);
    }

    @Test
    void pageSizeIsCapped() {
        PageResponse<ScreeningItemResponse> page = results(1, 10_000, "score", "desc", null, null, null);

        assertThat(page.getSize()).isEqualTo(ScreeningServiceImpl.MAX_PAGE_SIZE);
    }

    @Test
    void blindMode_HidesIdentity_KeepsRanking_AndCanBeTurnedOff() {
        assertThat(screeningService.updateBlindMode(screening.getId(), true).isBlindMode()).isTrue();

        PageResponse<ScreeningItemResponse> blind = results(1, 10, "candidateName", "asc", null, null, null);

        // Sort theo tên bị bỏ qua khi ẩn danh -> vẫn theo điểm giảm dần như mặc định
        assertThat(blind.getItems()).extracting(ScreeningItemResponse::getScore)
                .containsExactly(90, 70, 50, 30, null);
        assertThat(blind.getItems()).allSatisfy(item -> {
            assertThat(item.isBlinded()).isTrue();
            assertThat(item.getOriginalFilename()).isNull();
            assertThat(item.getCandidateName()).isNull();
            assertThat(item.getRawText()).isNull();
        });

        screeningService.updateBlindMode(screening.getId(), false);
        PageResponse<ScreeningItemResponse> open = results(1, 10, "score", "desc", null, null, null);
        assertThat(open.getItems()).allSatisfy(item -> {
            assertThat(item.isBlinded()).isFalse();
            assertThat(item.getOriginalFilename()).startsWith("cv");
        });
    }

    @Test
    void blindMode_BlocksRecruiterFromOpeningResumeDataAndFile_UntilTurnedOff() {
        Long resumeId = screeningItemRepository.findAll().getFirst().getResumeId();
        // Recruiter là người upload nên bình thường xem được
        assertThat(resumeService.getResumeById(resumeId).getId()).isEqualTo(resumeId);

        screeningService.updateBlindMode(screening.getId(), true);

        assertThatThrownBy(() -> resumeService.getResumeById(resumeId)).isInstanceOf(AppException.class);
        assertThatThrownBy(() -> resumeService.getResumeResource(resumeId)).isInstanceOf(AppException.class);

        screeningService.updateBlindMode(screening.getId(), false);
        assertThat(resumeService.getResumeById(resumeId).getId()).isEqualTo(resumeId);
    }

    private PageResponse<ScreeningItemResponse> results(int page, int size, String sort, String direction,
                                                         ScreeningDecision decision, Integer min, Integer max) {
        return screeningService.getScreeningResults(screening.getId(), page, size, sort, direction, decision, min, max);
    }

    private void saveMatch(Long resumeId, Long jdId, int score, String version) {
        matchResultRepository.save(MatchResult.builder()
                .resumeId(resumeId).jdId(jdId).score(score)
                // skill = điểm tổng, experience = 100, semantic không áp dụng (cho thống kê N15)
                .breakdown("{\"scoreBreakdown\":{\"skill\":" + score + ",\"experience\":100}}")
                .explanation("{}").formulaVersion(version).build());
    }

    private void clean() {
        matchResultRepository.deleteAll();
        screeningItemRepository.deleteAll();
        screeningRepository.deleteAll();
        resumeRepository.deleteAll();
        jdRepository.deleteAll();
        userRepository.deleteAll();
    }

}
