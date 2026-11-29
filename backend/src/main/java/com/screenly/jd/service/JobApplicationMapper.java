package com.screenly.jd.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.screenly.ai.dto.ResumeStructuredData;
import com.screenly.auth.entity.User;
import com.screenly.auth.service.UserLookupService;
import com.screenly.auth.service.AvatarUrls;
import com.screenly.jd.dto.response.InterviewFeedbackInfo;
import com.screenly.jd.dto.response.InterviewInfo;
import com.screenly.jd.dto.response.JobApplicationResponse;
import com.screenly.jd.dto.response.OfferResponse;
import com.screenly.jd.entity.JobApplication;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.entity.Offer;
import com.screenly.jd.enums.ApplicationSource;
import com.screenly.jd.repository.JobDescriptionRepository;
import com.screenly.jd.repository.OfferRepository;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.service.ResumeLookupService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import com.screenly.jd.enums.JobApplicationStatus;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Dựng JobApplicationResponse cho danh sách / bảng pipeline (N18). Nạp user, CV, JD theo lô (không truy vấn từng thẻ).
 * Góc nhìn ứng viên không bao giờ có nguồn, lý do loại và ghi chú nội bộ của bên tuyển dụng.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class JobApplicationMapper {

    public enum View { RECRUITER, CANDIDATE }

    private static final String NOT_AVAILABLE = "N/A";

    private final UserLookupService userLookupService;
    private final ResumeLookupService resumeLookupService;
    private final JobDescriptionRepository jdRepository;
    private final ObjectMapper objectMapper;
    private final OfferRepository offerRepository;

    public JobApplicationResponse toResponse(JobApplication app, View view) {
        return toResponses(List.of(app), view).getFirst();
    }

    public List<JobApplicationResponse> toResponses(List<JobApplication> apps, View view) {
        if (apps.isEmpty()) {
            return List.of();
        }
        Map<Long, User> users = byId(userLookupService.findAllById(ids(apps, JobApplication::getCandidateId)), User::getId);
        Map<Long, Resume> resumes = byId(resumeLookupService.findAllById(ids(apps, JobApplication::getResumeId)), Resume::getId);
        Map<Long, JobDescription> jds = byId(jdRepository.findAllById(ids(apps, JobApplication::getJdId)), JobDescription::getId);
        // Offer gần nhất của mỗi hồ sơ (danh sách đã sắp mới nhất trước: giữ cái đầu tiên)
        Map<Long, Offer> latestOffers = offerRepository
                .findByApplicationIdInOrderByCreatedAtDescIdDesc(ids(apps, JobApplication::getId)).stream()
                .collect(Collectors.toMap(Offer::getApplicationId, Function.identity(), (newer, older) -> newer));
        Instant now = Instant.now();
        return apps.stream()
                .map(app -> build(app, jds.get(app.getJdId()),
                        app.getCandidateId() == null ? null : users.get(app.getCandidateId()),
                        resumes.get(app.getResumeId()), view, toOfferResponse(latestOffers.get(app.getId()), now)))
                .toList();
    }

    public static OfferResponse toOfferResponse(Offer offer, Instant now) {
        if (offer == null) {
            return null;
        }
        return OfferResponse.builder()
                .id(offer.getId())
                .status(offer.getStatus())
                .expired(offer.isExpired(now))
                .startDate(offer.getStartDate())
                .salaryText(offer.getSalaryText())
                .note(offer.getNote())
                .expiresAt(offer.getExpiresAt())
                .declineReason(offer.getDeclineReason())
                .sentAt(offer.getCreatedAt())
                .respondedAt(offer.getRespondedAt())
                .build();
    }

    private JobApplicationResponse build(JobApplication app, JobDescription jd, User candidate, Resume resume, View view,
                                         OfferResponse offer) {
        String candidateName = candidate != null ? candidate.getFullName() : null;
        String candidateEmail = candidate != null ? candidate.getEmail() : null;
        Integer expYears = null;
        String eduLevel = null;
        List<String> skills = new ArrayList<>();

        ResumeStructuredData parsed = readParsed(resume, app.getId());
        if (parsed != null) {
            if (parsed.totalYearsExperience() != null) {
                expYears = parsed.totalYearsExperience().intValue();
            }
            eduLevel = parsed.highestEducationLevel();
            if (parsed.skills() != null) {
                addAll(skills, parsed.skills().languages());
                addAll(skills, parsed.skills().frameworks());
                addAll(skills, parsed.skills().databases());
                addAll(skills, parsed.skills().cloud());
                addAll(skills, parsed.skills().tools());
            }
            // Thẻ không có tài khoản ứng viên (CV recruiter tải lên): lấy tên, email từ CV đã phân tích
            if (!StringUtils.hasText(candidateName)) {
                candidateName = parsed.fullName();
            }
            if (!StringUtils.hasText(candidateEmail)) {
                candidateEmail = parsed.email();
            }
        }

        boolean recruiter = view == View.RECRUITER;
        return JobApplicationResponse.builder()
                .id(app.getId())
                .jdId(app.getJdId())
                .jdTitle(jd != null ? jd.getTitle() : NOT_AVAILABLE)
                .candidateId(app.getCandidateId())
                .candidateName(StringUtils.hasText(candidateName) ? candidateName : NOT_AVAILABLE)
                .candidateEmail(StringUtils.hasText(candidateEmail) ? candidateEmail : NOT_AVAILABLE)
                .candidateAvatarUrl(AvatarUrls.forRecruiter(candidate, false))
                .resumeId(app.getResumeId())
                .resumeFilename(resume != null ? resume.getOriginalFilename() : NOT_AVAILABLE)
                .resumeExperienceYears(expYears)
                .resumeEducationLevel(eduLevel)
                .resumeSkills(skills)
                .note(app.getNote())
                .status(app.getStatus())
                .createdAt(app.getCreatedAt())
                .stageChangedAt(app.getStageChangedAt())
                .source(recruiter ? app.getSource() : null)
                .rejectionReason(recruiter ? app.getRejectionReason() : null)
                .rejectionMessage(app.getStatus() == JobApplicationStatus.REJECTED ? app.getRejectionMessage() : null)
                .recruiterNote(recruiter ? app.getRecruiterNote() : null)
                .interviewFeedback(recruiter ? feedbackOf(app) : null)
                .offer(offer)
                .interview(app.getInterviewAt() == null ? null : new InterviewInfo(app.getInterviewAt(), app.getInterviewMode(),
                        app.getInterviewLocation(), app.getInterviewMessage()))
                .invitedByRecruiter(app.getSource() != null && app.getSource() != ApplicationSource.APPLICATION)
                .build();
    }

    ResumeStructuredData readParsed(Resume resume, Long applicationId) {
        if (resume == null || !StringUtils.hasText(resume.getParsedJson())) {
            return null;
        }
        try {
            String json = resume.getParsedJson().trim();
            // Cột JSON map vào String: H2 (test) trả về chuỗi JSON có nháy bao ngoài
            if (json.startsWith("\"")) {
                json = objectMapper.readValue(json, String.class);
            }
            return objectMapper.readValue(json, ResumeStructuredData.class);
        } catch (Exception e) {
            log.warn("Failed to parse resume JSON for application id={}", applicationId);
            return null;
        }
    }

    private static void addAll(List<String> target, List<String> values) {
        if (values != null) {
            target.addAll(values);
        }
    }

    private static List<Long> ids(Collection<JobApplication> apps, Function<JobApplication, Long> getter) {
        return apps.stream().map(getter).filter(Objects::nonNull).distinct().toList();
    }

    private static <T> Map<Long, T> byId(List<T> rows, Function<T, Long> id) {
        return rows.stream().collect(Collectors.toMap(id, Function.identity(), (a, b) -> a));
    }

    /** N25: phiếu đánh giá nếu đã chấm đủ 4 tiêu chí. */
    static InterviewFeedbackInfo feedbackOf(JobApplication app) {
        if (app.getFeedbackTechnical() == null || app.getFeedbackProblemSolving() == null
                || app.getFeedbackCommunication() == null || app.getFeedbackAttitude() == null) {
            return null;
        }
        double avg = (app.getFeedbackTechnical() + app.getFeedbackProblemSolving() + app.getFeedbackCommunication()
                + app.getFeedbackAttitude()) / 4.0;
        return new InterviewFeedbackInfo(app.getFeedbackTechnical(), app.getFeedbackProblemSolving(),
                app.getFeedbackCommunication(), app.getFeedbackAttitude(), Math.round(avg * 10) / 10.0,
                app.getFeedbackRecommendation(), app.getFeedbackComment(), app.getFeedbackAt());
    }
}
