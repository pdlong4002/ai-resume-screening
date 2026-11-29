package com.screenly.screening.service;

import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.repository.UserRepository;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.jd.entity.JdSkill;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.enums.SkillRequirementType;
import com.screenly.jd.repository.JdSkillRepository;
import com.screenly.jd.repository.JobDescriptionRepository;
import com.screenly.matching.entity.MatchResult;
import com.screenly.matching.repository.MatchResultRepository;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.resume.repository.ResumeRepository;
import com.screenly.screening.dto.response.ScreeningCompareResponse;
import com.screenly.screening.dto.response.ScreeningCompareResponse.SkillCell;
import com.screenly.screening.dto.response.ScreeningCompareResponse.SkillRow;
import com.screenly.screening.dto.response.ScreeningCompareResponse.SkillStatus;
import com.screenly.screening.dto.response.ScreeningItemResponse;
import com.screenly.screening.entity.Screening;
import com.screenly.screening.entity.ScreeningItem;
import com.screenly.screening.enums.ScreeningStatus;
import com.screenly.screening.repository.ScreeningItemRepository;
import com.screenly.screening.repository.ScreeningRepository;
import com.screenly.skill.entity.Skill;
import com.screenly.skill.repository.SkillAliasRepository;
import com.screenly.skill.repository.SkillRelationRepository;
import com.screenly.skill.repository.SkillRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;

import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * N4a (G81): so sánh 2–3 ứng viên trong một phiên.
 * JD cần Java (bắt buộc), PostgreSQL (bắt buộc), Docker (ưu tiên). 3 CV: A khớp hết, B có MySQL thay PostgreSQL
 * và thiếu Docker, C chưa có kết quả match.
 */
@SpringBootTest
@ActiveProfiles("test")
class ScreeningCompareTest {

    @Autowired private ScreeningService screeningService;
    @Autowired private ScreeningRepository screeningRepository;
    @Autowired private ScreeningItemRepository screeningItemRepository;
    @Autowired private MatchResultRepository matchResultRepository;
    @Autowired private ResumeRepository resumeRepository;
    @Autowired private JobDescriptionRepository jdRepository;
    @Autowired private JdSkillRepository jdSkillRepository;
    @Autowired private SkillRepository skillRepository;
    @Autowired private SkillAliasRepository skillAliasCleanupRepository;
    @Autowired private SkillRelationRepository skillRelationCleanupRepository;
    @Autowired private UserRepository userRepository;

    private Screening screening;
    private User recruiter;
    private final List<Long> itemIds = new ArrayList<>();

    @BeforeEach
    void setUp() {
        clean();
        recruiter = saveUser("compare_recruiter@example.com", Role.RECRUITER);
        login(recruiter);

        JobDescription jd = jdRepository.save(JobDescription.builder()
                .ownerId(recruiter.getId()).title("Backend").rawText("Java").build());
        screening = screeningRepository.save(Screening.builder()
                .recruiterId(recruiter.getId()).jdId(jd.getId()).name("Batch").status(ScreeningStatus.COMPLETED).build());

        // Lưu Docker trước để kiểm tra thứ tự dòng: bắt buộc trước, ưu tiên sau
        saveJdSkill(jd, "Docker", SkillRequirementType.PREFERRED);
        saveJdSkill(jd, "PostgreSQL", SkillRequirementType.REQUIRED);
        saveJdSkill(jd, "Java", SkillRequirementType.REQUIRED);

        String[] breakdowns = {
                "{\"scoreBreakdown\":{\"skill\":100},\"matched\":[\"Java\",\"PostgreSQL\",\"Docker\"],\"partial\":[],\"missing\":[]}",
                "{\"scoreBreakdown\":{\"skill\":60},\"matched\":[\"Java\"],"
                        + "\"partial\":[{\"jd\":\"PostgreSQL\",\"candidateHas\":\"MySQL\"}],\"missing\":[]}",
                null
        };
        Integer[] scores = {92, 64, null};
        for (int i = 0; i < 3; i++) {
            Resume resume = resumeRepository.save(Resume.builder()
                    .ownerId(recruiter.getId()).originalFilename("cv" + i + ".pdf").storageKey("cv" + i)
                    .contentType("application/pdf").sizeBytes(1L).status(ResumeStatus.READY)
                    .rawText("raw text " + i)
                    .parsedJson("{\"fullName\":\"Candidate " + i + "\",\"email\":\"c" + i + "@example.com\"}")
                    .build());
            itemIds.add(screeningItemRepository.save(ScreeningItem.builder()
                    .screeningId(screening.getId()).resumeId(resume.getId()).build()).getId());
            if (scores[i] != null) {
                matchResultRepository.save(MatchResult.builder()
                        .resumeId(resume.getId()).jdId(jd.getId()).score(scores[i])
                        .breakdown(breakdowns[i]).explanation("{}").formulaVersion("v4").build());
            }
        }
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
        clean();
    }

    @Test
    void comparesCandidatesInRequestedOrder_WithSkillMatrix() {
        ScreeningCompareResponse response = screeningService.compareItems(screening.getId(),
                List.of(itemIds.get(1), itemIds.get(0), itemIds.get(2)));

        assertThat(response.isBlindMode()).isFalse();
        assertThat(response.getCandidates()).extracting(ScreeningItemResponse::getId)
                .containsExactly(itemIds.get(1), itemIds.get(0), itemIds.get(2));
        assertThat(response.getCandidates()).extracting(ScreeningItemResponse::getScore).containsExactly(64, 92, null);
        assertThat(response.getCandidates()).extracting(ScreeningItemResponse::getCandidateName)
                .containsExactly("Candidate 1", "Candidate 0", "Candidate 2");
        // Màn so sánh không gửi text CV gốc
        assertThat(response.getCandidates()).allSatisfy(c -> assertThat(c.getRawText()).isNull());

        assertThat(response.getSkills()).extracting(SkillRow::getSkill).containsExactly("Java", "PostgreSQL", "Docker");
        assertThat(response.getSkills()).extracting(SkillRow::getType).containsExactly(
                SkillRequirementType.REQUIRED, SkillRequirementType.REQUIRED, SkillRequirementType.PREFERRED);

        SkillRow postgres = response.getSkills().get(1);
        assertThat(postgres.getCells().get(0).getStatus()).isEqualTo(SkillStatus.PARTIAL);
        assertThat(postgres.getCells().get(0).getCandidateHas()).isEqualTo("MySQL");
        assertThat(postgres.getCells().get(1).getStatus()).isEqualTo(SkillStatus.MATCHED);
        // Ứng viên chưa có match: ô trống, không đoán là thiếu
        assertThat(postgres.getCells().get(2)).isNull();

        SkillRow docker = response.getSkills().get(2);
        assertThat(docker.getCells()).extracting(cell -> cell == null ? null : cell.getStatus())
                .containsExactly(SkillStatus.MISSING, SkillStatus.MATCHED, null);
    }

    @Test
    void blindScreening_HidesIdentity_KeepsScoresAndSkills() {
        screeningService.updateBlindMode(screening.getId(), true);

        ScreeningCompareResponse response = screeningService.compareItems(screening.getId(), itemIds.subList(0, 2));

        assertThat(response.isBlindMode()).isTrue();
        assertThat(response.getCandidates()).allSatisfy(c -> {
            assertThat(c.isBlinded()).isTrue();
            assertThat(c.getCandidateName()).isNull();
            assertThat(c.getCandidateEmail()).isNull();
            assertThat(c.getOriginalFilename()).isNull();
            assertThat(c.getCandidateAvatarUrl()).isNull();
        });
        assertThat(response.getCandidates()).extracting(ScreeningItemResponse::getScore).containsExactly(92, 64);
        assertThat(response.getSkills().get(0).getCells()).extracting(SkillCell::getStatus)
                .containsExactly(SkillStatus.MATCHED, SkillStatus.MATCHED);
    }

    @Test
    void rejectsTooFewOrTooManyCandidates() {
        assertInvalid(List.of(itemIds.get(0)));
        // Trùng id chỉ tính một lần
        assertInvalid(List.of(itemIds.get(0), itemIds.get(0)));
        assertInvalid(List.of(itemIds.get(0), itemIds.get(1), itemIds.get(2), 999_999L));
    }

    @Test
    void rejectsItemsFromAnotherScreening() {
        Screening other = screeningRepository.save(Screening.builder()
                .recruiterId(recruiter.getId()).jdId(screening.getJdId()).name("Other")
                .status(ScreeningStatus.COMPLETED).build());

        assertThatThrownBy(() -> screeningService.compareItems(other.getId(), itemIds.subList(0, 2)))
                .isInstanceOf(AppException.class)
                .extracting(e -> ((AppException) e).getErrorCode())
                .isEqualTo(ErrorCode.SCREENING_ITEM_NOT_FOUND);
    }

    @Test
    void otherRecruiterCannotCompare() {
        login(saveUser("compare_other@example.com", Role.RECRUITER));

        assertThatThrownBy(() -> screeningService.compareItems(screening.getId(), itemIds.subList(0, 2)))
                .isInstanceOf(AppException.class)
                .extracting(e -> ((AppException) e).getErrorCode())
                .isEqualTo(ErrorCode.UNAUTHORIZED);
    }

    private void assertInvalid(List<Long> ids) {
        assertThatThrownBy(() -> screeningService.compareItems(screening.getId(), ids))
                .isInstanceOf(AppException.class)
                .extracting(e -> ((AppException) e).getErrorCode())
                .isEqualTo(ErrorCode.INVALID_INPUT);
    }

    private void saveJdSkill(JobDescription jd, String name, SkillRequirementType type) {
        Skill skill = skillRepository.save(Skill.builder().canonicalName(name).category("test").build());
        jdSkillRepository.save(JdSkill.builder().jdId(jd.getId()).skillId(skill.getId()).type(type).build());
    }

    private User saveUser(String email, Role role) {
        return userRepository.save(User.builder().email(email).passwordHash("x").fullName("U").role(role).build());
    }

    private static void login(User user) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities()));
    }

    private void clean() {
        itemIds.clear();
        matchResultRepository.deleteAll();
        screeningItemRepository.deleteAll();
        screeningRepository.deleteAll();
        jdSkillRepository.deleteAll();
        skillRelationCleanupRepository.deleteAll();
        skillAliasCleanupRepository.deleteAll();
        skillRepository.deleteAll();
        resumeRepository.deleteAll();
        jdRepository.deleteAll();
        userRepository.deleteAll();
    }
}
