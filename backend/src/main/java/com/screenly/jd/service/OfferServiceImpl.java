package com.screenly.jd.service;

import com.screenly.audit.enums.AuditAction;
import com.screenly.audit.service.AuditLogService;
import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.common.utils.FindAuthenticatedUser;
import com.screenly.jd.dto.request.SendOfferRequest;
import com.screenly.jd.dto.response.JobApplicationResponse;
import com.screenly.jd.entity.JobApplication;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.entity.Offer;
import com.screenly.jd.enums.JobApplicationStatus;
import com.screenly.jd.enums.OfferStatus;
import com.screenly.jd.enums.RejectionReason;
import com.screenly.jd.event.OfferRespondedEvent;
import com.screenly.jd.event.OfferSentEvent;
import com.screenly.jd.repository.JobApplicationRepository;
import com.screenly.jd.repository.JobDescriptionRepository;
import com.screenly.jd.repository.OfferRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.Instant;
import java.util.Map;
import java.util.Objects;

@Slf4j
@Service
@RequiredArgsConstructor
public class OfferServiceImpl implements OfferService {

    private final OfferRepository offerRepository;
    private final JobApplicationRepository jobApplicationRepository;
    private final JobDescriptionRepository jdRepository;
    private final ApplicationPipelineService pipelineService;
    private final JobApplicationMapper mapper;
    private final FindAuthenticatedUser securityUtils;
    private final AuditLogService auditLogService;
    private final ApplicationEventPublisher eventPublisher;

    @Override
    @Transactional
    public JobApplicationResponse send(Long applicationId, SendOfferRequest request) {
        JobApplication app = jobApplicationRepository.findById(applicationId)
                .orElseThrow(() -> new AppException(ErrorCode.APPLICATION_NOT_FOUND, "Không tìm thấy hồ sơ ứng tuyển."));
        JobDescription jd = findJd(app.getJdId());
        User actor = requireJdOwner(jd);
        ApplicationPipelineServiceImpl.requireOpenJob(jd);

        // F24: gửi được từ mọi bước còn chạy (kéo sang cột Offer = gửi offer); hồ sơ đã kết thúc thì không
        if (app.getStatus() == JobApplicationStatus.HIRED || app.getStatus() == JobApplicationStatus.REJECTED) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Không gửi offer cho hồ sơ đã tuyển hoặc đã loại.");
        }
        Instant now = Instant.now();
        if (request.getExpiresAt() != null && !request.getExpiresAt().isAfter(now)) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Hạn trả lời phải ở tương lai.");
        }
        for (Offer pending : offerRepository.findByApplicationIdAndStatus(app.getId(), OfferStatus.SENT)) {
            if (!pending.isExpired(now)) {
                throw new AppException(ErrorCode.INVALID_INPUT, "Hồ sơ này đang có một offer chờ trả lời. Rút offer đó trước.");
            }
            // Offer cũ đã quá hạn: ghi nhận hết hạn rồi gửi offer mới
            pending.setStatus(OfferStatus.EXPIRED);
            offerRepository.save(pending);
        }

        Offer offer = offerRepository.save(Offer.builder()
                .applicationId(app.getId())
                .startDate(request.getStartDate())
                .salaryText(trimToNull(request.getSalaryText()))
                .note(trimToNull(request.getNote()))
                .expiresAt(request.getExpiresAt())
                .sentBy(actor.getId())
                .build());
        // Thông báo riêng OFFER_SENT thay cho thông báo đổi bước
        pipelineService.transition(app, jd, JobApplicationStatus.OFFER, null, actor.getId(), false);
        auditLogService.record(AuditAction.OFFER_SENT, "OFFER", offer.getId(),
                Map.of("applicationId", app.getId(), "jdId", jd.getId()));
        if (app.getCandidateId() != null) {
            eventPublisher.publishEvent(new OfferSentEvent(app.getId(), offer.getId(), app.getCandidateId(), jd.getId(), jd.getTitle()));
        }
        log.info("Offer id={} sent for application id={} by user id={}", offer.getId(), app.getId(), actor.getId());
        return mapper.toResponse(app, JobApplicationMapper.View.RECRUITER);
    }

    @Override
    @Transactional
    public JobApplicationResponse withdraw(Long offerId) {
        Offer offer = findOffer(offerId);
        JobApplication app = findApplication(offer.getApplicationId());
        User actor = requireJdOwner(findJd(app.getJdId()));
        if (offer.getStatus() != OfferStatus.SENT) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Offer này không còn chờ trả lời.");
        }
        offer.setStatus(OfferStatus.WITHDRAWN);
        offerRepository.save(offer);
        auditLogService.record(AuditAction.OFFER_WITHDRAWN, "OFFER", offer.getId(), Map.of("applicationId", app.getId()));
        log.info("Offer id={} withdrawn by user id={}", offer.getId(), actor.getId());
        return mapper.toResponse(app, JobApplicationMapper.View.RECRUITER);
    }

    @Override
    @Transactional
    public JobApplicationResponse respond(Long offerId, boolean accepted, String reason) {
        Offer offer = findOffer(offerId);
        JobApplication app = findApplication(offer.getApplicationId());
        User currentUser = securityUtils.getAuthenticatedUser();
        // Thẻ của người khác cũng báo "không tìm thấy" để không lộ offer
        if (app.getCandidateId() == null || !Objects.equals(app.getCandidateId(), currentUser.getId())) {
            throw new AppException(ErrorCode.OFFER_NOT_FOUND, "Offer not found");
        }
        JobDescription jd = findJd(app.getJdId());
        applyResponse(offer, app, jd, accepted, reason, currentUser.getId());
        eventPublisher.publishEvent(new OfferRespondedEvent(app.getId(), offer.getId(), jd.getOwnerId(), jd.getId(),
                jd.getTitle(), currentUser.getFullName(), accepted));
        return mapper.toResponse(app, JobApplicationMapper.View.CANDIDATE);
    }

    @Override
    @Transactional
    public JobApplicationResponse markResponse(Long offerId, boolean accepted) {
        Offer offer = findOffer(offerId);
        JobApplication app = findApplication(offer.getApplicationId());
        JobDescription jd = findJd(app.getJdId());
        User actor = requireJdOwner(jd);
        if (app.getCandidateId() != null) {
            // Ứng viên có tài khoản phải tự trả lời; recruiter không nhận thay được
            throw new AppException(ErrorCode.INVALID_INPUT, "Ứng viên này có tài khoản, họ sẽ tự trả lời offer.");
        }
        applyResponse(offer, app, jd, accepted, null, actor.getId());
        return mapper.toResponse(app, JobApplicationMapper.View.RECRUITER);
    }

    private void applyResponse(Offer offer, JobApplication app, JobDescription jd, boolean accepted, String reason,
                               Long actorId) {
        Instant now = Instant.now();
        if (offer.getStatus() != OfferStatus.SENT) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Offer này không còn chờ trả lời.");
        }
        if (offer.isExpired(now)) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Offer đã quá hạn trả lời.");
        }
        // Đổi offer TRƯỚC khi đổi bước, để luật "rời Offer thì rút offer đang chờ" không đụng tới nó
        offer.setStatus(accepted ? OfferStatus.ACCEPTED : OfferStatus.DECLINED);
        offer.setRespondedAt(now);
        offer.setDeclineReason(accepted ? null : trimToNull(reason));
        offerRepository.save(offer);

        if (accepted) {
            pipelineService.transition(app, jd, JobApplicationStatus.HIRED, null, actorId, false);
        } else {
            pipelineService.transition(app, jd, JobApplicationStatus.REJECTED, RejectionReason.CANDIDATE_DECLINED, actorId, false);
        }
        auditLogService.record(accepted ? AuditAction.OFFER_ACCEPTED : AuditAction.OFFER_DECLINED, "OFFER", offer.getId(),
                Map.of("applicationId", app.getId(), "jdId", jd.getId()));
        log.info("Offer id={} {} (application id={})", offer.getId(), accepted ? "accepted" : "declined", app.getId());
    }

    private Offer findOffer(Long offerId) {
        return offerRepository.findById(offerId)
                .orElseThrow(() -> new AppException(ErrorCode.OFFER_NOT_FOUND, "Offer not found"));
    }

    private JobApplication findApplication(Long applicationId) {
        return jobApplicationRepository.findById(applicationId)
                .orElseThrow(() -> new AppException(ErrorCode.APPLICATION_NOT_FOUND, "Không tìm thấy hồ sơ ứng tuyển."));
    }

    private JobDescription findJd(Long jdId) {
        return jdRepository.findById(jdId)
                .orElseThrow(() -> new AppException(ErrorCode.JD_NOT_FOUND, "Job description not found with id: " + jdId));
    }

    private User requireJdOwner(JobDescription jd) {
        User currentUser = securityUtils.getAuthenticatedUser();
        if (!Objects.equals(jd.getOwnerId(), currentUser.getId()) && currentUser.getRole() != Role.ADMIN) {
            throw new AppException(ErrorCode.UNAUTHORIZED, "Bạn không có quyền quản lý offer của tin tuyển dụng này.");
        }
        return currentUser;
    }

    private static String trimToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }
}
