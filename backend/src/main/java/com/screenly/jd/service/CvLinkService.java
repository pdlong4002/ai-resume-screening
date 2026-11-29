package com.screenly.jd.service;

import com.screenly.ai.dto.ResumeStructuredData;
import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.service.UserLookupService;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.common.utils.FindAuthenticatedUser;
import com.screenly.jd.dto.response.CvLinkRequestResponse;
import com.screenly.jd.entity.CvLinkRequest;
import com.screenly.jd.entity.JobApplication;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.enums.CvLinkStatus;
import com.screenly.jd.event.ApplicationInvitedEvent;
import com.screenly.jd.event.CvLinkRequestedEvent;
import com.screenly.jd.repository.CvLinkRequestRepository;
import com.screenly.jd.repository.JobApplicationRepository;
import com.screenly.jd.repository.JobDescriptionRepository;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.service.ResumeLookupService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

/**
 * N19: CV nhà tuyển dụng tự tải lên mà email trong CV trùng một tài khoản ứng viên thì hỏi ứng viên trước.
 * Không tự gắn theo email (email trong CV có thể sai / của người khác, gắn nhầm là lộ đơn và offer).
 * Nhà tuyển dụng không được biết email đó có tài khoản hay không cho tới khi ứng viên đồng ý.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class CvLinkService {

    private final CvLinkRequestRepository repository;
    private final JobApplicationRepository jobApplicationRepository;
    private final JobDescriptionRepository jdRepository;
    private final ResumeLookupService resumeLookupService;
    private final UserLookupService userLookupService;
    private final JobApplicationMapper mapper;
    private final FindAuthenticatedUser securityUtils;
    private final ApplicationEventPublisher eventPublisher;

    /** Gọi khi vừa tạo thẻ chưa gắn tài khoản; trong transaction của việc tạo thẻ. */
    @Transactional
    public void proposeFor(JobApplication card, Resume resume, JobDescription jd, User recruiter) {
        if (card.getCandidateId() != null) {
            return;
        }
        ResumeStructuredData parsed = mapper.readParsed(resume, card.getId());
        String email = parsed != null && StringUtils.hasText(parsed.email()) ? parsed.email().trim().toLowerCase() : null;
        if (email == null) {
            return;
        }
        Optional<User> candidate = userLookupService.findByEmail(email)
                .filter(u -> u.getRole() == Role.CANDIDATE && !Objects.equals(u.getId(), recruiter.getId()));
        if (candidate.isEmpty()
                || jobApplicationRepository.findByJdIdAndCandidateId(jd.getId(), candidate.get().getId()).isPresent()
                || repository.existsByApplicationIdAndCandidateId(card.getId(), candidate.get().getId())) {
            return;
        }
        CvLinkRequest request = repository.save(CvLinkRequest.builder()
                .applicationId(card.getId()).candidateId(candidate.get().getId()).build());
        eventPublisher.publishEvent(new CvLinkRequestedEvent(request.getId(), candidate.get().getId(), jd.getId(),
                jd.getTitle(), companyOf(jd, recruiter)));
    }

    @Transactional(readOnly = true)
    public List<CvLinkRequestResponse> myPending() {
        User me = securityUtils.getAuthenticatedUser();
        return repository.findByCandidateIdAndStatusOrderByCreatedAtDesc(me.getId(), CvLinkStatus.PENDING).stream()
                .map(this::toResponse)
                .flatMap(Optional::stream)
                .toList();
    }

    /** Ứng viên trả lời. Đồng ý: thẻ gắn vào tài khoản (thấy đơn, nhận thông báo, tự trả lời offer). */
    @Transactional
    public void respond(Long requestId, boolean accept) {
        User me = securityUtils.getAuthenticatedUser();
        CvLinkRequest request = repository.findById(requestId)
                .filter(r -> Objects.equals(r.getCandidateId(), me.getId()) && r.getStatus() == CvLinkStatus.PENDING)
                .orElseThrow(() -> new AppException(ErrorCode.INVALID_INPUT, "Yêu cầu không tồn tại hoặc đã được trả lời."));
        request.setRespondedAt(Instant.now());
        if (!accept) {
            request.setStatus(CvLinkStatus.DECLINED);
            repository.save(request);
            return;
        }
        JobApplication card = jobApplicationRepository.findById(request.getApplicationId())
                .orElseThrow(() -> new AppException(ErrorCode.INVALID_INPUT, "Hồ sơ này không còn."));
        if (card.getCandidateId() != null
                || jobApplicationRepository.findByJdIdAndCandidateId(card.getJdId(), me.getId()).isPresent()) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Bạn đã có hồ sơ cho tin tuyển dụng này nên không gắn thêm được.");
        }
        card.setCandidateId(me.getId());
        jobApplicationRepository.save(card);
        request.setStatus(CvLinkStatus.ACCEPTED);
        repository.save(request);
        jdRepository.findById(card.getJdId()).ifPresent(jd ->
                eventPublisher.publishEvent(new ApplicationInvitedEvent(card.getId(), me.getId(), jd.getId(), jd.getTitle())));
        log.info("Candidate {} linked to application {}", me.getId(), card.getId());
    }

    private Optional<CvLinkRequestResponse> toResponse(CvLinkRequest r) {
        return jobApplicationRepository.findById(r.getApplicationId()).flatMap(card ->
                jdRepository.findById(card.getJdId()).map(jd -> new CvLinkRequestResponse(
                        r.getId(), jd.getId(), jd.getTitle(),
                        companyOf(jd, userLookupService.findById(jd.getOwnerId()).orElse(null)),
                        resumeLookupService.findById(card.getResumeId()).map(Resume::getOriginalFilename).orElse(null),
                        r.getCreatedAt())));
    }

    private static String companyOf(JobDescription jd, User owner) {
        if (StringUtils.hasText(jd.getCompanyName())) {
            return jd.getCompanyName();
        }
        if (owner == null) {
            return null;
        }
        return StringUtils.hasText(owner.getCompany()) ? owner.getCompany() : owner.getFullName();
    }
}
