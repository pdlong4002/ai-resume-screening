package com.screenly.matching.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.screenly.ai.dto.ResumeStructuredData;
import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.service.UserLookupService;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.common.utils.FindAuthenticatedUser;
import com.screenly.jd.entity.JobApplication;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.service.JdLookupService;
import com.screenly.matching.dto.response.RecommendationResponse;
import com.screenly.matching.dto.response.ScoringResult;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.resume.service.ResumeLookupService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * N26 (G130): gợi ý việc làm cho CV và ứng viên cho tin. Chấm bằng {@link ScoringEngine} trên skill / kinh nghiệm / học vấn,
 * bỏ semantic (không gọi embedding, không gọi LLM), nên rẻ và không tốn hạn mức Gemini.
 * shortcut: chấm lần lượt từng cặp (vài truy vấn mỗi cặp), giới hạn {@link #MAX_POOL} ứng viên; dữ liệu lớn thì nên
 * lọc trước bằng skill trong SQL hoặc dùng vector search.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class RecommendationServiceImpl implements RecommendationService {

    static final int MAX_POOL = 200;
    private static final int MAX_LIMIT = 20;
    private static final int SKILLS_SHOWN = 5;

    private final ResumeLookupService resumeLookupService;
    private final JdLookupService jdLookupService;
    private final MatchScoringInputLoader scoringInputLoader;
    private final ScoringEngine scoringEngine;
    private final MatchAccessPolicy accessPolicy;
    private final FindAuthenticatedUser securityUtils;
    private final ObjectMapper objectMapper;
    private final UserLookupService userLookupService;

    @Override
    public List<RecommendationResponse> recommendJobs(Long resumeId, int limit) {
        Resume resume = resumeLookupService.findById(resumeId)
                .orElseThrow(() -> new AppException(ErrorCode.RESUME_NOT_FOUND, "Resume not found with id: " + resumeId));
        accessPolicy.assertResumeOwnerOrAdmin(securityUtils.getAuthenticatedUser(), resume, null, "get job recommendations");
        if (resume.getStatus() != ResumeStatus.READY) {
            return List.of();
        }
        return jdLookupService.findOpen().stream()
                .filter(jd -> !Objects.equals(jd.getOwnerId(), resume.getOwnerId()))
                .filter(jd -> !jd.isExpired()) // N36: hết hạn nộp thì không gợi ý
                .map(jd -> toRecommendation(jd.getId(), jd.getTitle(), subtitleOf(jd), false, score(resume, jd)))
                .sorted(Comparator.comparingInt(RecommendationResponse::score).reversed())
                .limit(clamp(limit))
                .toList();
    }

    @Override
    public List<RecommendationResponse> recommendCandidates(Long jdId, int limit) {
        JobDescription jd = jdLookupService.findById(jdId)
                .orElseThrow(() -> new AppException(ErrorCode.JD_NOT_FOUND, "Job description not found with id: " + jdId));
        User user = securityUtils.getAuthenticatedUser();
        boolean admin = user.getRole() == Role.ADMIN;
        if (!admin && !Objects.equals(jd.getOwnerId(), user.getId())) {
            throw new AppException(ErrorCode.UNAUTHORIZED, "You are not authorized to get candidate recommendations for this job");
        }
        List<Resume> known = resumeLookupService.talentPool(user.getId(), admin, MAX_POOL).stream()
                .filter(r -> r.getStatus() == ResumeStatus.READY)
                .toList();
        Set<Long> knownIds = known.stream().map(Resume::getId).collect(Collectors.toSet());
        // N28: thêm CV ứng viên đã công khai (chưa có liên hệ với recruiter): chỉ hiện tên, skill, điểm
        List<Resume> pool = new ArrayList<>(known);
        resumeLookupService.openPool(MAX_POOL).stream()
                .filter(r -> !knownIds.contains(r.getId()) && !Objects.equals(r.getOwnerId(), jd.getOwnerId()))
                .forEach(pool::add);
        Set<Long> onBoard = jdLookupService.findApplications(jdId, pool.stream().map(Resume::getId).toList()).stream()
                .map(JobApplication::getResumeId)
                .collect(Collectors.toSet());
        return pool.stream()
                .filter(r -> !onBoard.contains(r.getId()))
                .map(r -> toRecommendation(r.getId(), displayName(r), null, !knownIds.contains(r.getId()), score(r, jd)))
                .sorted(Comparator.comparingInt(RecommendationResponse::score).reversed())
                .limit(clamp(limit))
                .toList();
    }

    private ScoringResult score(Resume resume, JobDescription jd) {
        return scoringEngine.calculateScore(scoringInputLoader.load(resume, jd, null));
    }

    private static RecommendationResponse toRecommendation(Long id, String title, String subtitle, boolean openProfile,
                                                           ScoringResult r) {
        return new RecommendationResponse(id, title, subtitle, r.getScore(),
                r.getMatched() == null ? List.of() : r.getMatched().stream().limit(SKILLS_SHOWN).toList(),
                r.getMissing() == null ? List.of() : r.getMissing().stream().limit(SKILLS_SHOWN).toList(), openProfile);
    }

    /** Tên trong CV (đã phân tích) hoặc tên file. */
    private String displayName(Resume resume) {
        if (StringUtils.hasText(resume.getParsedJson())) {
            try {
                String json = resume.getParsedJson().trim();
                if (json.startsWith("\"")) {
                    json = objectMapper.readValue(json, String.class);
                }
                String name = objectMapper.readValue(json, ResumeStructuredData.class).fullName();
                if (StringUtils.hasText(name)) {
                    return name.trim();
                }
            } catch (Exception e) {
                log.debug("Cannot read parsed name of resume {}", resume.getId());
            }
        }
        return resume.getOriginalFilename();
    }

    /** N29/N36: "công ty · địa điểm"; công ty điền cho tin, không có thì lấy hồ sơ recruiter. null nếu đều trống. */
    private String subtitleOf(JobDescription jd) {
        String company = StringUtils.hasText(jd.getCompanyName()) ? jd.getCompanyName()
                : userLookupService.findById(jd.getOwnerId()).map(User::getCompany).filter(StringUtils::hasText).orElse(null);
        String text = Stream.of(company, jd.getLocation()).filter(StringUtils::hasText).collect(Collectors.joining(" · "));
        return text.isEmpty() ? null : text;
    }

    private static int clamp(int limit) {
        return Math.max(1, Math.min(limit, MAX_LIMIT));
    }
}
