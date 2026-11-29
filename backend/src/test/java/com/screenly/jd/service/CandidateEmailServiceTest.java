package com.screenly.jd.service;

import com.screenly.auth.entity.User;
import com.screenly.auth.enums.Role;
import com.screenly.auth.repository.UserRepository;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.jd.dto.request.CandidateEmailRequest;
import com.screenly.jd.entity.JobApplication;
import com.screenly.jd.entity.JobDescription;
import com.screenly.jd.enums.ApplicationSource;
import com.screenly.jd.enums.JobApplicationStatus;
import com.screenly.jd.repository.CandidateEmailRepository;
import com.screenly.jd.repository.JobApplicationRepository;
import com.screenly.jd.repository.JobDescriptionRepository;
import com.screenly.resume.entity.Resume;
import com.screenly.resume.enums.ResumeStatus;
import com.screenly.resume.repository.ResumeRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;

/** N40 (G145): nhà tuyển dụng gửi email cho ứng viên của thẻ (cả CV tự tải lên), chỉ chủ tin, có lịch sử. */
@SpringBootTest(properties = "spring.mail.username=noreply@screenly.test")
@ActiveProfiles("test")
class CandidateEmailServiceTest {

    @Autowired private CandidateEmailService service;
    @Autowired private CandidateEmailRepository emailRepository;
    @Autowired private JobApplicationRepository applicationRepository;
    @Autowired private JobDescriptionRepository jdRepository;
    @Autowired private ResumeRepository resumeRepository;
    @Autowired private UserRepository userRepository;

    @MockitoBean private JavaMailSender mailSender;

    private User recruiter;
    private User otherRecruiter;
    private JobApplication card;

    @BeforeEach
    void setUp() {
        clean();
        recruiter = userRepository.save(User.builder().email("mail_recruiter@example.com").passwordHash("x")
                .fullName("Recruiter Mail").role(Role.RECRUITER).build());
        otherRecruiter = userRepository.save(User.builder().email("mail_other@example.com").passwordHash("x")
                .fullName("Other").role(Role.RECRUITER).build());
        JobDescription jd = jdRepository.save(JobDescription.builder().ownerId(recruiter.getId()).title("Backend").rawText("Java").build());
        Resume uploaded = resumeRepository.save(Resume.builder().ownerId(recruiter.getId()).originalFilename("cv.pdf")
                .storageKey("cv.pdf").contentType("application/pdf").sizeBytes(1L).status(ResumeStatus.READY).build());
        card = applicationRepository.save(JobApplication.builder().jdId(jd.getId()).resumeId(uploaded.getId())
                .status(JobApplicationStatus.REVIEWING).source(ApplicationSource.TALENT_POOL).build());
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
        clean();
    }

    @Test
    void ownerSendsToUploadedCv_ReplyToIsRecruiter_HistoryKept() {
        login(recruiter);

        service.send(card.getId(), new CandidateEmailRequest(" ung.vien@example.com ", "Mời phỏng vấn", "Chào bạn"));

        ArgumentCaptor<SimpleMailMessage> mail = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender).send(mail.capture());
        assertThat(mail.getValue().getTo()).containsExactly("ung.vien@example.com");
        assertThat(mail.getValue().getReplyTo()).isEqualTo("mail_recruiter@example.com");
        assertThat(mail.getValue().getFrom()).isEqualTo("noreply@screenly.test");
        assertThat(service.history(card.getId())).singleElement().satisfies(h -> {
            assertThat(h.subject()).isEqualTo("Mời phỏng vấn");
            assertThat(h.sentByName()).isEqualTo("Recruiter Mail");
        });
    }

    @Test
    void otherRecruiterCannotSendOrSeeHistory_FailedSendNotRecorded() {
        login(otherRecruiter);
        CandidateEmailRequest request = new CandidateEmailRequest("a@example.com", "S", "B");
        assertThatThrownBy(() -> service.send(card.getId(), request)).isInstanceOf(AppException.class);
        assertThatThrownBy(() -> service.history(card.getId())).isInstanceOf(AppException.class);

        login(recruiter);
        doThrow(new MailSendException("smtp down")).when(mailSender).send(any(SimpleMailMessage.class));
        assertThatThrownBy(() -> service.send(card.getId(), request))
                .isInstanceOf(AppException.class)
                .extracting(e -> ((AppException) e).getErrorCode()).isEqualTo(ErrorCode.EMAIL_SEND_FAILED);
        assertThat(emailRepository.findAll()).isEmpty();
    }

    private void login(User user) {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities()));
    }

    private void clean() {
        emailRepository.deleteAll();
        applicationRepository.deleteAll();
        resumeRepository.deleteAll();
        jdRepository.deleteAll();
        userRepository.findByEmail("mail_recruiter@example.com").ifPresent(userRepository::delete);
        userRepository.findByEmail("mail_other@example.com").ifPresent(userRepository::delete);
    }
}
