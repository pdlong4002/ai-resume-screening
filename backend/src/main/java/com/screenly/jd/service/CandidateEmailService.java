package com.screenly.jd.service;

import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.service.UserLookupService;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.common.utils.FindAuthenticatedUser;
import com.screenly.jd.dto.request.CandidateEmailRequest;
import com.screenly.jd.dto.response.CandidateEmailResponse;
import com.screenly.jd.entity.CandidateEmail;
import com.screenly.jd.entity.JobApplication;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.repository.CandidateEmailRepository;
import com.screenly.jd.repository.JobApplicationRepository;
import com.screenly.jd.repository.JobDescriptionRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * N40: nhà tuyển dụng tự gửi email cho ứng viên của một thẻ (kể cả CV tự tải lên, không có tài khoản).
 * Gửi từ Gmail hệ thống, Reply-To = email của người gửi để ứng viên trả lời thẳng cho họ. Gửi đồng bộ để báo
 * ngay thành công / thất bại; không nằm trong transaction (gửi lỗi thì không ghi lịch sử).
 */
@Slf4j
@Service
public class CandidateEmailService {

    private final JobApplicationRepository applicationRepository;
    private final JobDescriptionRepository jdRepository;
    private final CandidateEmailRepository emailRepository;
    private final UserLookupService userLookupService;
    private final FindAuthenticatedUser securityUtils;
    private final ObjectProvider<JavaMailSender> mailSender;
    private final String mailUsername;

    public CandidateEmailService(JobApplicationRepository applicationRepository, JobDescriptionRepository jdRepository,
                                 CandidateEmailRepository emailRepository, UserLookupService userLookupService,
                                 FindAuthenticatedUser securityUtils, ObjectProvider<JavaMailSender> mailSender,
                                 @Value("${spring.mail.username:}") String mailUsername) {
        this.applicationRepository = applicationRepository;
        this.jdRepository = jdRepository;
        this.emailRepository = emailRepository;
        this.userLookupService = userLookupService;
        this.securityUtils = securityUtils;
        this.mailSender = mailSender;
        this.mailUsername = mailUsername;
    }

    public CandidateEmailResponse send(Long applicationId, CandidateEmailRequest request) {
        if (!StringUtils.hasText(mailUsername) || mailSender.getIfAvailable() == null) {
            throw new AppException(ErrorCode.FEATURE_DISABLED, "Máy chủ chưa cấu hình gửi email.");
        }
        User sender = requireOwner(applicationId);
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(mailUsername);
        message.setTo(request.to().trim());
        message.setReplyTo(sender.getEmail());
        message.setSubject(request.subject().trim());
        message.setText(request.body().trim());
        try {
            mailSender.getObject().send(message);
        } catch (MailException e) {
            // Không log địa chỉ / nội dung
            log.warn("Failed to send candidate email for application {}: {}", applicationId, e.getMessage());
            throw new AppException(ErrorCode.EMAIL_SEND_FAILED);
        }
        CandidateEmail saved = emailRepository.save(CandidateEmail.builder()
                .applicationId(applicationId).sentBy(sender.getId())
                .toAddress(request.to().trim()).subject(request.subject().trim()).build());
        return toResponse(saved, Map.of(sender.getId(), sender));
    }

    public List<CandidateEmailResponse> history(Long applicationId) {
        requireOwner(applicationId);
        List<CandidateEmail> emails = emailRepository.findByApplicationIdOrderByCreatedAtDesc(applicationId);
        Map<Long, User> senders = userLookupService.findAllById(emails.stream().map(CandidateEmail::getSentBy).distinct().toList())
                .stream().collect(Collectors.toMap(User::getId, Function.identity()));
        return emails.stream().map(e -> toResponse(e, senders)).toList();
    }

    /** Chỉ chủ tin của thẻ hoặc ADMIN. */
    private User requireOwner(Long applicationId) {
        User me = securityUtils.getAuthenticatedUser();
        JobApplication app = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new AppException(ErrorCode.INVALID_INPUT, "Hồ sơ không tồn tại."));
        JobDescription jd = jdRepository.findById(app.getJdId())
                .orElseThrow(() -> new AppException(ErrorCode.JD_NOT_FOUND));
        if (me.getRole() != Role.ADMIN && !Objects.equals(jd.getOwnerId(), me.getId())) {
            throw new AppException(ErrorCode.UNAUTHORIZED, "Bạn không có quyền với hồ sơ này.");
        }
        return me;
    }

    private static CandidateEmailResponse toResponse(CandidateEmail e, Map<Long, User> senders) {
        User by = senders.get(e.getSentBy());
        return new CandidateEmailResponse(e.getId(), e.getToAddress(), e.getSubject(), by != null ? by.getFullName() : null, e.getCreatedAt());
    }
}
