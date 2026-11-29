package com.screenly.jd.service;

import com.screenly.jd.dto.request.InterviewFeedbackRequest;
import com.screenly.jd.dto.request.ScheduleInterviewRequest;
import com.screenly.audit.enums.AuditAction;
import com.screenly.audit.service.AuditLogService;
import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.common.utils.FindAuthenticatedUser;
import com.screenly.auth.service.UserLookupService;
import com.screenly.jd.dto.response.AddToPipelineResult;
import com.screenly.jd.dto.response.RecruitmentReportResponse;
import com.screenly.jd.dto.response.JobApplicationResponse;
import com.screenly.jd.dto.response.PipelineBoardResponse;
import com.screenly.jd.dto.response.StageEventResponse;
import com.screenly.jd.entity.ApplicationStageEvent;
import com.screenly.jd.entity.JobApplication;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.entity.Offer;
import com.screenly.jd.enums.OfferStatus;
import com.screenly.jd.repository.OfferRepository;
import com.screenly.jd.enums.ApplicationSource;
import com.screenly.jd.enums.JdStatus;
import com.screenly.jd.enums.JobApplicationStatus;
import com.screenly.jd.enums.RejectionReason;
import com.screenly.jd.event.ApplicationInvitedEvent;
import com.screenly.jd.event.InterviewScheduledEvent;
import com.screenly.jd.event.JobApplicationStatusChangedEvent;
import com.screenly.jd.repository.ApplicationStageEventRepository;
import com.screenly.jd.repository.JobApplicationRepository;
import com.screenly.jd.repository.JobDescriptionRepository;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.resume.service.ResumeLookupService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ApplicationPipelineServiceImpl implements ApplicationPipelineService {

    private final CvLinkService cvLinkService;
    private final JobApplicationRepository jobApplicationRepository;
    private final JobDescriptionRepository jdRepository;
    private final ApplicationStageEventRepository stageEventRepository;
    private final JobApplicationMapper mapper;
    private final FindAuthenticatedUser securityUtils;
    private final AuditLogService auditLogService;
    private final ApplicationEventPublisher eventPublisher;
    private final ResumeLookupService resumeLookupService;
    private final UserLookupService userLookupService;
    private final OfferRepository offerRepository;

    @Override
    @Transactional
    public JobApplicationResponse moveStage(Long applicationId, JobApplicationStatus status, RejectionReason reason,
                                            String rejectionMessage) {
        JobApplication app = findApplication(applicationId);
        JobDescription jd = findJd(app.getJdId());
        User actor = requireJdOwner(jd);
        requireOpenJob(jd);

        JobApplicationStatus current = app.getStatus();
        // F23: đã tuyển thì chỉ có thể hủy (sang Đã loại), không lùi về các bước trước
        if (current == JobApplicationStatus.HIRED && status != JobApplicationStatus.HIRED
                && status != JobApplicationStatus.REJECTED) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Ứng viên đã tuyển chỉ có thể chuyển sang Đã loại.");
        }
        if (status == JobApplicationStatus.HIRED && current != JobApplicationStatus.HIRED
                && app.getCandidateId() != null && !canRestoreHire(app)) {
            // Ứng viên có tài khoản: chỉ thành "Đã tuyển" khi chính họ nhận offer (N18d),
            // hoặc đưa lại sau khi bị loại nhầm nếu offer gần nhất đã được nhận (F23)
            throw new AppException(ErrorCode.INVALID_INPUT,
                    "Ứng viên có tài khoản chỉ chuyển sang Đã tuyển khi họ nhận offer.");
        }
        RejectionReason effectiveReason = reason;
        if (current == JobApplicationStatus.HIRED && status == JobApplicationStatus.REJECTED && reason == null) {
            effectiveReason = RejectionReason.CANCELLED_AFTER_HIRE;
        }
        transition(app, jd, status, effectiveReason, actor.getId(), true);
        if (status == JobApplicationStatus.REJECTED) {
            app.setRejectionMessage(StringUtils.hasText(rejectionMessage) ? rejectionMessage.trim() : null);
            jobApplicationRepository.save(app);
        }
        return mapper.toResponse(app, JobApplicationMapper.View.RECRUITER);
    }

    /** F23: thẻ đang Đã loại và offer gần nhất đã được nhận (loại nhầm sau khi tuyển). */
    private boolean canRestoreHire(JobApplication app) {
        if (app.getStatus() != JobApplicationStatus.REJECTED) {
            return false;
        }
        return offerRepository.findByApplicationIdInOrderByCreatedAtDescIdDesc(List.of(app.getId())).stream()
                .findFirst()
                .map(offer -> offer.getStatus() == OfferStatus.ACCEPTED)
                .orElse(false);
    }

    @Override
    @Transactional(readOnly = true)
    public RecruitmentReportResponse getReport(Long jdId) {
        requireJdOwner(findJd(jdId));
        List<JobApplication> apps = jobApplicationRepository.findByJdIdOrderByCreatedAtDesc(jdId);
        List<Long> ids = apps.stream().map(JobApplication::getId).toList();
        if (ids.isEmpty()) {
            return RecruitmentReportCalculator.compute(apps, List.of(), List.of());
        }
        return RecruitmentReportCalculator.compute(apps, stageEventRepository.findByApplicationIdIn(ids),
                offerRepository.findByApplicationIdInOrderByCreatedAtDescIdDesc(ids));
    }

    @Override
    @Transactional(readOnly = true)
    public PipelineBoardResponse getBoard(Long jdId) {
        JobDescription jd = findJd(jdId);
        requireJdOwner(jd);

        List<JobApplication> apps = jobApplicationRepository.findByJdIdOrderByCreatedAtDesc(jdId);
        Map<JobApplicationStatus, List<JobApplicationResponse>> byStatus = new EnumMap<>(JobApplicationStatus.class);
        for (JobApplicationStatus status : JobApplicationStatus.values()) {
            byStatus.put(status, new ArrayList<>());
        }
        mapper.toResponses(apps, JobApplicationMapper.View.RECRUITER)
                .forEach(card -> byStatus.get(card.getStatus()).add(card));

        Comparator<JobApplicationResponse> longestFirst = Comparator.comparing(
                JobApplicationResponse::getStageChangedAt, Comparator.nullsFirst(Comparator.naturalOrder()));
        List<PipelineBoardResponse.Column> columns = byStatus.entrySet().stream()
                .map(e -> PipelineBoardResponse.Column.builder()
                        .status(e.getKey())
                        .count(e.getValue().size())
                        .cards(e.getValue().stream().sorted(longestFirst).toList())
                        .build())
                .toList();
        return PipelineBoardResponse.builder()
                .jdId(jd.getId())
                .jdTitle(jd.getTitle())
                .total(apps.size())
                .columns(columns)
                .build();
    }

    @Override
    @Transactional
    public List<AddToPipelineResult> addResumes(Long jdId, List<Long> resumeIds, ApplicationSource source,
                                                JobApplicationStatus initialStatus) {
        if (source == ApplicationSource.APPLICATION) {
            throw new IllegalArgumentException("APPLICATION cards are created only by the candidate applying");
        }
        JobDescription jd = findJd(jdId);
        User actor = requireJdOwner(jd);
        requireOpenJob(jd);

        List<Long> ids = resumeIds == null ? List.of() : resumeIds.stream().filter(Objects::nonNull).distinct().toList();
        Map<Long, Resume> resumes = resumeLookupService.findAllById(ids).stream()
                .collect(Collectors.toMap(Resume::getId, r -> r));

        List<AddToPipelineResult> results = new ArrayList<>(ids.size());
        int added = 0;
        for (Long resumeId : ids) {
            Resume resume = resumes.get(resumeId);
            if (resume == null) {
                results.add(result(resumeId, AddToPipelineResult.Outcome.NOT_FOUND, null));
                continue;
            }
            // F22: cùng phạm vi với Kho ứng viên: CV của mình hoặc CV đã ứng tuyển vào tin của mình.
            // N28: hoặc CV ứng viên đã công khai cho nhà tuyển dụng (đã phân tích xong) = "Mời ứng tuyển"
            boolean canAdd = actor.getRole() == Role.ADMIN
                    || Objects.equals(resume.getOwnerId(), actor.getId())
                    || jobApplicationRepository.existsByResumeIdAndJdOwnerId(resume.getId(), actor.getId())
                    || (resume.isOpenToRecruiters() && resume.getStatus() == ResumeStatus.READY);
            if (!canAdd) {
                log.warn("User {} may not add resume {} to pipeline of JD {}", actor.getId(), resumeId, jdId);
                results.add(result(resumeId, AddToPipelineResult.Outcome.FORBIDDEN, null));
                continue;
            }
            JobApplication existing = jobApplicationRepository.findByJdIdAndResumeId(jdId, resumeId).orElse(null);
            if (existing != null) {
                results.add(result(resumeId, AddToPipelineResult.Outcome.ALREADY_IN_PIPELINE, existing));
                continue;
            }
            // F25: CV thuộc tài khoản ứng viên thì thẻ gắn người đó (offer phải do họ tự nhận, họ thấy đơn và nhận thông báo)
            Long candidateId = candidateOwnerOf(resume);
            if (candidateId != null) {
                JobApplication sameCandidate = jobApplicationRepository.findByJdIdAndCandidateId(jdId, candidateId).orElse(null);
                if (sameCandidate != null) {
                    // Ứng viên này đã có thẻ trong tin (bằng CV khác): không tạo thẻ thứ hai
                    results.add(result(resumeId, AddToPipelineResult.Outcome.ALREADY_IN_PIPELINE, sameCandidate));
                    continue;
                }
            }
            JobApplication card = jobApplicationRepository.save(JobApplication.builder()
                    .jdId(jdId)
                    .candidateId(candidateId)
                    .resumeId(resumeId)
                    .status(initialStatus)
                    .source(source)
                    .addedBy(actor.getId())
                    .build());
            recordCreated(card, actor.getId());
            if (candidateId != null) {
                eventPublisher.publishEvent(new ApplicationInvitedEvent(card.getId(), candidateId, jd.getId(), jd.getTitle()));
            } else {
                cvLinkService.proposeFor(card, resume, jd, actor); // N19
            }
            results.add(result(resumeId, AddToPipelineResult.Outcome.ADDED, card));
            added++;
        }
        if (added > 0) {
            auditLogService.record(AuditAction.PIPELINE_CARDS_ADDED, "JOB_DESCRIPTION", jdId,
                    Map.of("source", source.name(), "added", added));
        }
        return results;
    }

    @Override
    @Transactional
    public JobApplicationResponse scheduleInterview(Long applicationId, ScheduleInterviewRequest request) {
        JobApplication app = findApplication(applicationId);
        JobDescription jd = findJd(app.getJdId());
        User actor = requireJdOwner(jd);
        requireOpenJob(jd);
        if (app.getStatus() == JobApplicationStatus.HIRED || app.getStatus() == JobApplicationStatus.REJECTED) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Hồ sơ đã kết thúc, không đặt lịch phỏng vấn được.");
        }
        app.setInterviewAt(request.at());
        app.setInterviewMode(request.mode());
        app.setInterviewLocation(StringUtils.hasText(request.location()) ? request.location().trim() : null);
        app.setInterviewMessage(StringUtils.hasText(request.message()) ? request.message().trim() : null);
        jobApplicationRepository.save(app);
        // Thông báo lịch đã nói thẻ sang Phỏng vấn, nên không gửi thêm thông báo đổi bước
        transition(app, jd, JobApplicationStatus.INTERVIEW, null, actor.getId(), false);
        if (app.getCandidateId() != null) {
            eventPublisher.publishEvent(new InterviewScheduledEvent(app.getId(), app.getCandidateId(), jd.getId(),
                    jd.getTitle(), request.at(), request.mode().name()));
        }
        log.info("Interview scheduled for job application id={} by user id={}", app.getId(), actor.getId());
        return mapper.toResponse(app, JobApplicationMapper.View.RECRUITER);
    }

    @Override
    @Transactional
    public JobApplicationResponse saveInterviewFeedback(Long applicationId, InterviewFeedbackRequest request) {
        JobApplication app = findApplication(applicationId);
        User actor = requireJdOwner(findJd(app.getJdId()));
        app.setFeedbackTechnical(request.technical());
        app.setFeedbackProblemSolving(request.problemSolving());
        app.setFeedbackCommunication(request.communication());
        app.setFeedbackAttitude(request.attitude());
        app.setFeedbackRecommendation(request.recommendation());
        app.setFeedbackComment(StringUtils.hasText(request.comment()) ? request.comment().trim() : null);
        app.setFeedbackAt(Instant.now());
        app.setFeedbackBy(actor.getId());
        jobApplicationRepository.save(app);
        log.info("Interview feedback saved for job application id={} by user id={}", app.getId(), actor.getId());
        return mapper.toResponse(app, JobApplicationMapper.View.RECRUITER);
    }

    @Override
    @Transactional
    public JobApplicationResponse updateRecruiterNote(Long applicationId, String note) {
        JobApplication app = findApplication(applicationId);
        requireJdOwner(findJd(app.getJdId()));
        app.setRecruiterNote(StringUtils.hasText(note) ? note.trim() : null);
        jobApplicationRepository.save(app);
        return mapper.toResponse(app, JobApplicationMapper.View.RECRUITER);
    }

    @Override
    @Transactional(readOnly = true)
    public List<StageEventResponse> getHistory(Long applicationId) {
        JobApplication app = findApplication(applicationId);
        JobDescription jd = findJd(app.getJdId());
        User currentUser = securityUtils.getAuthenticatedUser();
        boolean recruiterView = Objects.equals(jd.getOwnerId(), currentUser.getId()) || currentUser.getRole() == Role.ADMIN;
        boolean candidateView = app.getCandidateId() != null && Objects.equals(app.getCandidateId(), currentUser.getId());
        if (!recruiterView && !candidateView) {
            throw new AppException(ErrorCode.UNAUTHORIZED, "Bạn không có quyền xem lịch sử hồ sơ này.");
        }

        List<ApplicationStageEvent> events = stageEventRepository.findByApplicationIdOrderByCreatedAtAscIdAsc(applicationId);
        Map<Long, String> actorNames = recruiterView
                ? userLookupService.findAllById(events.stream().map(ApplicationStageEvent::getActorId)
                        .filter(Objects::nonNull).distinct().toList()).stream()
                        .collect(Collectors.toMap(User::getId, User::getFullName, (a, b) -> a))
                : Map.of();
        return events.stream()
                .map(e -> StageEventResponse.builder()
                        .fromStatus(e.getFromStatus())
                        .toStatus(e.getToStatus())
                        .rejectionReason(recruiterView ? e.getRejectionReason() : null)
                        .actorName(recruiterView && e.getActorId() != null ? actorNames.get(e.getActorId()) : null)
                        .createdAt(e.getCreatedAt())
                        .build())
                .toList();
    }

    @Override
    @Transactional
    public JobApplicationResponse withdraw(Long applicationId) {
        JobApplication app = findApplication(applicationId);
        User currentUser = securityUtils.getAuthenticatedUser();
        if (app.getCandidateId() == null || !Objects.equals(app.getCandidateId(), currentUser.getId())) {
            throw new AppException(ErrorCode.UNAUTHORIZED, "Bạn chỉ rút được đơn của chính mình.");
        }
        if (app.getStatus() == JobApplicationStatus.HIRED || app.getStatus() == JobApplicationStatus.REJECTED) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Đơn này đã kết thúc, không rút được nữa.");
        }
        // Ứng viên tự làm nên không báo lại cho chính họ
        transition(app, findJd(app.getJdId()), JobApplicationStatus.REJECTED, RejectionReason.WITHDRAWN,
                currentUser.getId(), false);
        return mapper.toResponse(app, JobApplicationMapper.View.CANDIDATE);
    }

    /** F25: chủ CV nếu là tài khoản ứng viên (CV recruiter tự tải lên thì null). */
    private Long candidateOwnerOf(Resume resume) {
        if (resume.getOwnerId() == null) {
            return null;
        }
        return userLookupService.findById(resume.getOwnerId())
                .filter(owner -> owner.getRole() == Role.CANDIDATE)
                .map(User::getId)
                .orElse(null);
    }

    private static AddToPipelineResult result(Long resumeId, AddToPipelineResult.Outcome outcome, JobApplication card) {
        return AddToPipelineResult.builder()
                .resumeId(resumeId)
                .outcome(outcome)
                .applicationId(card != null ? card.getId() : null)
                .status(card != null ? card.getStatus() : null)
                .build();
    }

    @Override
    @Transactional
    public void recordCreated(JobApplication application, Long actorId) {
        stageEventRepository.save(ApplicationStageEvent.builder()
                .applicationId(application.getId())
                .fromStatus(null)
                .toStatus(application.getStatus())
                .actorId(actorId)
                .build());
    }

    @Override
    @Transactional
    public boolean transition(JobApplication app, JobDescription jd, JobApplicationStatus to, RejectionReason reason,
                              Long actorId, boolean notifyCandidate) {
        JobApplicationStatus from = app.getStatus();
        RejectionReason effectiveReason = to == JobApplicationStatus.REJECTED
                ? Objects.requireNonNullElse(reason, RejectionReason.NOT_FIT)
                : null;
        if (from == to && Objects.equals(app.getRejectionReason(), effectiveReason)) {
            return false;
        }

        app.setStatus(to);
        app.setRejectionReason(effectiveReason);
        if (to != JobApplicationStatus.REJECTED) {
            app.setRejectionMessage(null);
        }
        if (from != to) {
            app.setStageChangedAt(Instant.now());
        }
        jobApplicationRepository.save(app);

        // N18d: rời bước Offer khi offer còn chờ trả lời thì offer đó bị rút lại
        // (nhận / từ chối đã đổi offer trước khi gọi tới đây nên không còn offer SENT)
        if (from == JobApplicationStatus.OFFER && to != JobApplicationStatus.OFFER) {
            for (Offer pending : offerRepository.findByApplicationIdAndStatus(app.getId(), OfferStatus.SENT)) {
                pending.setStatus(OfferStatus.WITHDRAWN);
                offerRepository.save(pending);
            }
        }

        // F27: chỉ báo ứng viên khi vào Phỏng vấn / bị loại, và chỉ lần đầu (recruiter kéo qua lại thì không báo lại).
        // Offer có thông báo riêng (OFFER_SENT); các bước khác ứng viên tự xem ở trang Đơn ứng tuyển.
        boolean notify = notifyCandidate && from != to
                && (to == JobApplicationStatus.INTERVIEW || to == JobApplicationStatus.REJECTED)
                && !stageEventRepository.existsByApplicationIdAndToStatus(app.getId(), to);

        stageEventRepository.save(ApplicationStageEvent.builder()
                .applicationId(app.getId())
                .fromStatus(from)
                .toStatus(to)
                .rejectionReason(effectiveReason)
                .actorId(actorId)
                .build());

        Map<String, Object> audit = new LinkedHashMap<>();
        audit.put("jdId", jd.getId());
        audit.put("from", String.valueOf(from));
        audit.put("to", to.name());
        if (effectiveReason != null) {
            audit.put("reason", effectiveReason.name());
        }
        auditLogService.record(AuditAction.APPLICATION_STATUS_CHANGED, "JOB_APPLICATION", app.getId(), audit);

        if (notify) {
            eventPublisher.publishEvent(new JobApplicationStatusChangedEvent(
                    app.getId(), app.getCandidateId(), jd.getId(), jd.getTitle(), from, to));
        }
        log.info("Job application id={} stage {} -> {} by user id={}", app.getId(), from, to, actorId);
        return true;
    }

    JobApplication findApplication(Long applicationId) {
        return jobApplicationRepository.findById(applicationId)
                .orElseThrow(() -> new AppException(ErrorCode.APPLICATION_NOT_FOUND,
                        "Không tìm thấy hồ sơ ứng tuyển với id: " + applicationId));
    }

    JobDescription findJd(Long jdId) {
        return jdRepository.findById(jdId)
                .orElseThrow(() -> new AppException(ErrorCode.JD_NOT_FOUND, "Job description not found with id: " + jdId));
    }

    /** Chủ tin tuyển dụng hoặc ADMIN; trả về người đang đăng nhập. */
    User requireJdOwner(JobDescription jd) {
        User currentUser = securityUtils.getAuthenticatedUser();
        if (!Objects.equals(jd.getOwnerId(), currentUser.getId()) && currentUser.getRole() != Role.ADMIN) {
            throw new AppException(ErrorCode.UNAUTHORIZED, "Bạn không có quyền quản lý pipeline của tin tuyển dụng này.");
        }
        return currentUser;
    }

    /** N32: tin đã đóng thì bảng chỉ xem (mở lại tin để tiếp tục). Đóng tin tự loại người còn lại qua transition. */
    static void requireOpenJob(JobDescription jd) {
        if (jd.getStatus() == JdStatus.CLOSED) {
            throw new AppException(ErrorCode.INVALID_INPUT, "Tin đã đóng: bảng Tuyển dụng chỉ xem. Mở lại tin để tiếp tục.");
        }
    }
}
