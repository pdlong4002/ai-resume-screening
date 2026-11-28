package com.screenly.jd.service;

import com.screenly.jd.enums.InterviewMode;
import com.screenly.jd.enums.InterviewRecommendation;
import com.screenly.jd.dto.request.InterviewFeedbackRequest;
import com.screenly.jd.dto.response.InterviewInfo;
import com.screenly.jd.dto.request.ScheduleInterviewRequest;
import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.repository.UserRepository;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.jd.dto.request.JdApplyRequest;
import com.screenly.jd.dto.request.SendOfferRequest;
import com.screenly.jd.dto.response.JobApplicationResponse;
import com.screenly.jd.entity.JobApplication;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.entity.Offer;
import com.screenly.jd.enums.ApplicationSource;
import com.screenly.jd.enums.JobApplicationStatus;
import com.screenly.jd.enums.OfferStatus;
import com.screenly.jd.enums.RejectionReason;
import com.screenly.jd.repository.ApplicationStageEventRepository;
import com.screenly.jd.repository.JobApplicationRepository;
import com.screenly.jd.repository.JobDescriptionRepository;
import com.screenly.jd.repository.OfferRepository;
import com.screenly.notification.entity.Notification;
import com.screenly.notification.enums.NotificationType;
import com.screenly.notification.repository.NotificationRepository;
import com.screenly.notification.service.NotificationService;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.resume.repository.ResumeRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** N18d (G106): offer hai chiều, thông báo hai phía, hết hạn, rút offer, CV không có tài khoản ứng viên. */
@SpringBootTest
@ActiveProfiles("test")
class OfferServiceTest {

    @Autowired private OfferService offerService;
    @Autowired private ApplicationPipelineService pipelineService;
    @Autowired private JobDescriptionService jdService;
    @Autowired private OfferRepository offerRepository;
    @Autowired private ApplicationStageEventRepository stageEventRepository;
    @Autowired private JobApplicationRepository jobApplicationRepository;
    @Autowired private JobDescriptionRepository jdRepository;
    @Autowired private ResumeRepository resumeRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private NotificationRepository notificationRepository;
    @Autowired private NotificationService notificationService;

    private User recruiter;
    private User candidate;
    private JobDescription jd;
    private JobApplication card;

    @BeforeEach
    void setUp() {
        clean();
        recruiter = saveUser("offer_recruiter@example.com", Role.RECRUITER, "Recruiter");
        candidate = saveUser("offer_candidate@example.com", Role.CANDIDATE, "Vu Anh Dung");
        jd = jdRepository.save(JobDescription.builder()
                .ownerId(recruiter.getId()).title("Backend Engineer").rawText("Java").build());
        Resume cv = saveResume(candidate.getId(), "cv.pdf");
        card = jobApplicationRepository.save(JobApplication.builder()
                .jdId(jd.getId()).candidateId(candidate.getId()).resumeId(cv.getId())
                .status(JobApplicationStatus.INTERVIEW).build());
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
        clean();
    }

    @Test
    void sendOffer_MovesToOffer_AndNotifiesCandidateOnce() {
        login(recruiter);
        JobApplicationResponse sent = offerService.send(card.getId(), request(Instant.now().plus(5, ChronoUnit.DAYS)));

        assertThat(sent.getStatus()).isEqualTo(JobApplicationStatus.OFFER);
        assertThat(sent.getOffer().getStatus()).isEqualTo(OfferStatus.SENT);
        assertThat(sent.getOffer().getSalaryText()).isEqualTo("[MỨC LƯƠNG]");
        assertThat(sent.getOffer().isExpired()).isFalse();

        // Một thông báo OFFER_SENT, không kèm thông báo đổi bước
        assertThat(notificationRepository.findAll()).extracting(Notification::getType)
                .containsExactly(NotificationType.OFFER_SENT);

        // Ứng viên thấy offer trong Đơn ứng tuyển
        login(candidate);
        assertThat(jdService.getMyApplications()).singleElement()
                .satisfies(app -> assertThat(app.getOffer().getId()).isEqualTo(sent.getOffer().getId()));
    }

    @Test
    void cannotSendForEndedApplication_OrTwiceWhilePending_OrWithPastDeadline() {
        login(recruiter);
        pipelineService.moveStage(card.getId(), JobApplicationStatus.REJECTED, null);
        assertInvalid(() -> offerService.send(card.getId(), request(null)));

        // F24: gửi được từ bước sớm (không bắt buộc qua Phỏng vấn)
        pipelineService.moveStage(card.getId(), JobApplicationStatus.REVIEWING, null);
        assertInvalid(() -> offerService.send(card.getId(), request(Instant.now().minus(1, ChronoUnit.HOURS))));
        offerService.send(card.getId(), request(null));
        assertInvalid(() -> offerService.send(card.getId(), request(null)));
    }

    @Test
    void candidateAccepts_CardHired_RecruiterNotified() {
        Long offerId = sendAsRecruiter();

        login(candidate);
        JobApplicationResponse accepted = offerService.respond(offerId, true, null);

        assertThat(accepted.getStatus()).isEqualTo(JobApplicationStatus.HIRED);
        assertThat(accepted.getOffer().getStatus()).isEqualTo(OfferStatus.ACCEPTED);
        assertThat(accepted.getOffer().getRespondedAt()).isNotNull();
        Notification toRecruiter = notificationRepository.findAll().stream()
                .filter(n -> n.getType() == NotificationType.OFFER_RESPONDED).findFirst().orElseThrow();
        assertThat(toRecruiter.getUserId()).isEqualTo(recruiter.getId());
        login(recruiter);
        assertThat(notificationService.getMyNotifications(1, 10).getItems()).singleElement().satisfies(n ->
                assertThat(n.getMetadata()).containsEntry("candidateName", "Vu Anh Dung").containsEntry("accepted", true));
        login(candidate);

        // Đã trả lời thì không trả lời lại được
        assertInvalid(() -> offerService.respond(offerId, false, null));
    }

    @Test
    void candidateDeclines_CardRejectedWithReason() {
        Long offerId = sendAsRecruiter();

        login(candidate);
        offerService.respond(offerId, false, "  Đã nhận nơi khác  ");

        JobApplication updated = jobApplicationRepository.findById(card.getId()).orElseThrow();
        assertThat(updated.getStatus()).isEqualTo(JobApplicationStatus.REJECTED);
        assertThat(updated.getRejectionReason()).isEqualTo(RejectionReason.CANDIDATE_DECLINED);
        Offer offer = offerRepository.findById(offerId).orElseThrow();
        assertThat(offer.getStatus()).isEqualTo(OfferStatus.DECLINED);
        assertThat(offer.getDeclineReason()).isEqualTo("Đã nhận nơi khác");
    }

    @Test
    void expiredOffer_CannotBeAccepted_AndCanBeReplaced() {
        Long offerId = sendAsRecruiter();
        Offer offer = offerRepository.findById(offerId).orElseThrow();
        offer.setExpiresAt(Instant.now().minus(1, ChronoUnit.DAYS));
        offerRepository.save(offer);

        login(candidate);
        assertThat(jdService.getMyApplications().getFirst().getOffer().isExpired()).isTrue();
        assertInvalid(() -> offerService.respond(offerId, true, null));

        login(recruiter);
        JobApplicationResponse resent = offerService.send(card.getId(), request(null));
        assertThat(resent.getOffer().getId()).isNotEqualTo(offerId);
        assertThat(offerRepository.findById(offerId).orElseThrow().getStatus()).isEqualTo(OfferStatus.EXPIRED);
    }

    @Test
    void leavingOfferStage_WithdrawsPendingOffer_AndRecruiterCanWithdraw() {
        Long first = sendAsRecruiter();
        login(recruiter);
        pipelineService.moveStage(card.getId(), JobApplicationStatus.INTERVIEW, null);
        assertThat(offerRepository.findById(first).orElseThrow().getStatus()).isEqualTo(OfferStatus.WITHDRAWN);

        JobApplicationResponse resent = offerService.send(card.getId(), request(null));
        JobApplicationResponse withdrawn = offerService.withdraw(resent.getOffer().getId());
        assertThat(withdrawn.getOffer().getStatus()).isEqualTo(OfferStatus.WITHDRAWN);
        assertThat(withdrawn.getStatus()).isEqualTo(JobApplicationStatus.OFFER);
    }

    @Test
    void onlyTheCardsCandidateCanRespond_AndRecruiterCannotRespondForThem() {
        Long offerId = sendAsRecruiter();

        login(saveUser("offer_stranger@example.com", Role.CANDIDATE, "Stranger"));
        assertThatThrownBy(() -> offerService.respond(offerId, true, null))
                .isInstanceOf(AppException.class)
                .extracting(e -> ((AppException) e).getErrorCode())
                .isEqualTo(ErrorCode.OFFER_NOT_FOUND);

        login(recruiter);
        assertInvalid(() -> offerService.markResponse(offerId, true));
        assertThat(offerRepository.findById(offerId).orElseThrow().getStatus()).isEqualTo(OfferStatus.SENT);
    }

    @Test
    void cardWithoutCandidate_RecruiterMarksAccepted_NoNotifications() {
        Resume uploaded = saveResume(recruiter.getId(), "uploaded.pdf");
        JobApplication noAccount = jobApplicationRepository.save(JobApplication.builder()
                .jdId(jd.getId()).resumeId(uploaded.getId()).status(JobApplicationStatus.INTERVIEW)
                .source(ApplicationSource.TALENT_POOL).build());
        login(recruiter);

        JobApplicationResponse sent = offerService.send(noAccount.getId(), request(null));
        JobApplicationResponse hired = offerService.markResponse(sent.getOffer().getId(), true);

        assertThat(hired.getStatus()).isEqualTo(JobApplicationStatus.HIRED);
        assertThat(notificationRepository.count()).isZero();
    }

    /** F23: đã tuyển chỉ hủy được (sang Đã loại), loại nhầm thì đưa lại Đã tuyển được nhờ offer đã nhận. */
    @Test
    void hiredCard_OnlyGoesToRejected_AndCanBeRestored() {
        Long offerId = sendAsRecruiter();
        login(candidate);
        offerService.respond(offerId, true, null);

        login(recruiter);
        assertInvalid(() -> pipelineService.moveStage(card.getId(), JobApplicationStatus.INTERVIEW, null));
        assertInvalid(() -> pipelineService.moveStage(card.getId(), JobApplicationStatus.APPLIED, null));

        JobApplicationResponse cancelled = pipelineService.moveStage(card.getId(), JobApplicationStatus.REJECTED, null);
        assertThat(cancelled.getRejectionReason()).isEqualTo(RejectionReason.CANCELLED_AFTER_HIRE);
        // Offer vẫn là đã nhận (lịch sử), không bị rút
        assertThat(offerRepository.findById(offerId).orElseThrow().getStatus()).isEqualTo(OfferStatus.ACCEPTED);

        JobApplicationResponse restored = pipelineService.moveStage(card.getId(), JobApplicationStatus.HIRED, null);
        assertThat(restored.getStatus()).isEqualTo(JobApplicationStatus.HIRED);
        assertThat(restored.getRejectionReason()).isNull();
    }

    /** F23: chưa từng nhận offer thì đang Đã loại cũng không nhảy lên Đã tuyển được. */
    @Test
    void rejectedCardWithoutAcceptedOffer_CannotBeHired() {
        Long offerId = sendAsRecruiter();
        login(candidate);
        offerService.respond(offerId, false, null);

        login(recruiter);
        assertInvalid(() -> pipelineService.moveStage(card.getId(), JobApplicationStatus.HIRED, null));
    }

    /** N20: đặt lịch chuyển thẻ sang Phỏng vấn, ứng viên nhận đúng thông báo lịch (không kèm đổi bước) và thấy lịch. */
    @Test
    void scheduleInterview_MovesToInterview_NotifiesOnce_AndCandidateSeesIt() {
        Instant at = Instant.now().plus(3, ChronoUnit.DAYS).truncatedTo(ChronoUnit.SECONDS);
        login(recruiter);
        JobApplicationResponse scheduled = pipelineService.scheduleInterview(card.getId(),
                new ScheduleInterviewRequest(at, InterviewMode.ONLINE, " https://meet.example/abc ", "Mang laptop"));
        assertThat(scheduled.getStatus()).isEqualTo(JobApplicationStatus.INTERVIEW);
        assertThat(scheduled.getInterview()).isEqualTo(new InterviewInfo(at, InterviewMode.ONLINE, "https://meet.example/abc", "Mang laptop"));
        // đổi lịch: thêm một thông báo lịch, không đổi bước lần nữa
        pipelineService.scheduleInterview(card.getId(), new ScheduleInterviewRequest(at.plus(1, ChronoUnit.HOURS), InterviewMode.ONSITE, null, null));
        assertThat(notificationRepository.findAll()).extracting(Notification::getType)
                .containsOnly(NotificationType.INTERVIEW_SCHEDULED).hasSize(2);

        login(candidate);
        assertThat(jdService.getMyApplications()).singleElement()
                .satisfies(a -> assertThat(a.getInterview().mode()).isEqualTo(InterviewMode.ONSITE));
        assertThatThrownBy(() -> pipelineService.scheduleInterview(card.getId(), new ScheduleInterviewRequest(at, InterviewMode.PHONE, null, null)))
                .isInstanceOf(AppException.class).extracting("errorCode").isEqualTo(ErrorCode.UNAUTHORIZED);

        login(recruiter);
        pipelineService.moveStage(card.getId(), JobApplicationStatus.REJECTED, null);
        assertInvalid(() -> pipelineService.scheduleInterview(card.getId(), new ScheduleInterviewRequest(at, InterviewMode.PHONE, null, null)));
    }

    /** N25: recruiter lưu / sửa phiếu đánh giá; ứng viên không thấy và không sửa được. */
    @Test
    void interviewFeedback_RecruiterOnly_HiddenFromCandidate() {
        login(recruiter);
        JobApplicationResponse saved = pipelineService.saveInterviewFeedback(card.getId(),
                new InterviewFeedbackRequest(4, 5, 3, 4, InterviewRecommendation.YES, "  Giỏi Spring, cần luyện giao tiếp  "));
        assertThat(saved.getInterviewFeedback().average()).isEqualTo(4.0);
        assertThat(saved.getInterviewFeedback().comment()).isEqualTo("Giỏi Spring, cần luyện giao tiếp");
        assertThat(saved.getStatus()).isEqualTo(card.getStatus()); // lưu phiếu không đổi bước

        login(candidate);
        assertThat(jdService.getMyApplications()).singleElement().satisfies(a -> assertThat(a.getInterviewFeedback()).isNull());
        assertThatThrownBy(() -> pipelineService.saveInterviewFeedback(card.getId(),
                new InterviewFeedbackRequest(5, 5, 5, 5, InterviewRecommendation.STRONG_YES, null)))
                .isInstanceOf(AppException.class).extracting("errorCode").isEqualTo(ErrorCode.UNAUTHORIZED);
    }

    /** N32: đóng tin loại người còn lại (lý do JOB_CLOSED, rút offer đang chờ, báo ứng viên); bảng chỉ xem. */
    @Test
    void closeJob_RejectsRemaining_WithdrawsOffer_BoardReadOnly() {
        Long offerId = sendAsRecruiter();
        login(recruiter);
        assertThat(jdService.getClosePreview(jd.getId()).pendingOffers()).isEqualTo(1);
        assertThat(jdService.getClosePreview(jd.getId()).activeCandidates()).isEqualTo(1);

        jdService.closeJob(jd.getId(), true);

        JobApplication closed = jobApplicationRepository.findById(card.getId()).orElseThrow();
        assertThat(closed.getStatus()).isEqualTo(JobApplicationStatus.REJECTED);
        assertThat(closed.getRejectionReason()).isEqualTo(RejectionReason.JOB_CLOSED);
        assertThat(offerRepository.findById(offerId).orElseThrow().getStatus()).isEqualTo(OfferStatus.WITHDRAWN);
        assertThat(notificationRepository.findAll()).extracting(Notification::getType).contains(NotificationType.APPLICATION_STATUS_CHANGED);
        assertInvalid(() -> pipelineService.moveStage(card.getId(), JobApplicationStatus.REVIEWING, null));
    }

    /** N35: ứng viên tự rút đơn thì nộp lại được (dùng lại thẻ cũ, về Mới ứng tuyển); đơn còn chạy thì không nộp trùng. */
    @Test
    void candidateCanReapplyAfterWithdrawing() {
        login(candidate);
        JdApplyRequest apply = new JdApplyRequest();
        apply.setResumeId(card.getResumeId());
        assertInvalid(() -> jdService.applyToJob(jd.getId(), apply));

        pipelineService.withdraw(card.getId());
        JobApplicationResponse again = jdService.applyToJob(jd.getId(), apply);

        assertThat(again.getId()).isEqualTo(card.getId());
        assertThat(again.getStatus()).isEqualTo(JobApplicationStatus.APPLIED);
    }

    private Long sendAsRecruiter() {
        login(recruiter);
        Long offerId = offerService.send(card.getId(), request(Instant.now().plus(3, ChronoUnit.DAYS))).getOffer().getId();
        SecurityContextHolder.clearContext();
        return offerId;
    }

    private static SendOfferRequest request(Instant expiresAt) {
        return SendOfferRequest.builder()
                .startDate(LocalDate.now().plusDays(14))
                .salaryText(" [MỨC LƯƠNG] ")
                .note("Chúc mừng")
                .expiresAt(expiresAt)
                .build();
    }

    private static void assertInvalid(Runnable action) {
        assertThatThrownBy(action::run)
                .isInstanceOf(AppException.class)
                .extracting(e -> ((AppException) e).getErrorCode())
                .isEqualTo(ErrorCode.INVALID_INPUT);
    }

    private Resume saveResume(Long ownerId, String filename) {
        return resumeRepository.save(Resume.builder()
                .ownerId(ownerId).originalFilename(filename).storageKey(filename)
                .contentType("application/pdf").sizeBytes(1L).status(ResumeStatus.READY).build());
    }

    private User saveUser(String email, Role role, String name) {
        return userRepository.save(User.builder().email(email).passwordHash("x").fullName(name).role(role).build());
    }

    private static void login(User user) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities()));
    }

    private void clean() {
        notificationRepository.deleteAll();
        offerRepository.deleteAll();
        stageEventRepository.deleteAll();
        jobApplicationRepository.deleteAll();
        resumeRepository.deleteAll();
        jdRepository.deleteAll();
        userRepository.deleteAll();
    }
}
