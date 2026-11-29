package com.screenly.notification.listener;

import com.screenly.jd.event.ApplicationInvitedEvent;
import com.screenly.jd.event.CvLinkRequestedEvent;
import com.screenly.jd.event.InterviewScheduledEvent;
import com.screenly.jd.event.JobApplicationStatusChangedEvent;
import com.screenly.jd.event.OfferRespondedEvent;
import com.screenly.jd.event.OfferSentEvent;
import com.screenly.notification.enums.NotificationType;
import com.screenly.notification.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * N5b (G84): biến sự kiện của các module khác thành thông báo in-app.
 * Chạy đồng bộ trong transaction của hành động: đổi trạng thái thất bại thì không có thông báo lẻ.
 */
@Component
@RequiredArgsConstructor
public class NotificationEventListener {

    private final NotificationService notificationService;

    @EventListener
    public void onApplicationStatusChanged(JobApplicationStatusChangedEvent event) {
        // N18: thẻ do recruiter thêm (CV không gắn tài khoản ứng viên) thì không có ai để báo.
        // Phải bỏ qua chứ không gọi notify(null): listener chạy trong transaction đổi bước, lỗi sẽ rollback cả việc đổi bước.
        if (event.candidateId() == null) {
            return;
        }
        Map<String, Object> metadata = new LinkedHashMap<>();
        metadata.put("jdId", event.jdId());
        metadata.put("jdTitle", event.jdTitle());
        metadata.put("from", String.valueOf(event.from()));
        metadata.put("to", event.to().name());
        notificationService.notify(event.candidateId(), NotificationType.APPLICATION_STATUS_CHANGED,
                event.applicationId(), metadata);
    }

    @EventListener
    public void onCvLinkRequested(CvLinkRequestedEvent event) {
        Map<String, Object> metadata = new LinkedHashMap<>();
        metadata.put("jdId", event.jdId());
        metadata.put("jdTitle", event.jdTitle());
        metadata.put("company", event.company());
        notificationService.notify(event.candidateId(), NotificationType.CV_LINK_REQUESTED, event.requestId(), metadata);
    }

    @EventListener
    public void onApplicationInvited(ApplicationInvitedEvent event) {
        if (event.candidateId() == null) {
            return;
        }
        Map<String, Object> metadata = new LinkedHashMap<>();
        metadata.put("jdId", event.jdId());
        metadata.put("jdTitle", event.jdTitle());
        notificationService.notify(event.candidateId(), NotificationType.APPLICATION_INVITED, event.applicationId(), metadata);
    }

    @EventListener
    public void onInterviewScheduled(InterviewScheduledEvent event) {
        if (event.candidateId() == null) {
            return;
        }
        Map<String, Object> metadata = new LinkedHashMap<>();
        metadata.put("jdId", event.jdId());
        metadata.put("jdTitle", event.jdTitle());
        metadata.put("at", event.at().toString());
        metadata.put("mode", event.mode());
        notificationService.notify(event.candidateId(), NotificationType.INTERVIEW_SCHEDULED, event.applicationId(), metadata);
    }

    @EventListener
    public void onOfferSent(OfferSentEvent event) {
        if (event.candidateId() == null) {
            return;
        }
        Map<String, Object> metadata = new LinkedHashMap<>();
        metadata.put("jdId", event.jdId());
        metadata.put("jdTitle", event.jdTitle());
        metadata.put("offerId", event.offerId());
        notificationService.notify(event.candidateId(), NotificationType.OFFER_SENT, event.applicationId(), metadata);
    }

    @EventListener
    public void onOfferResponded(OfferRespondedEvent event) {
        if (event.recruiterId() == null) {
            return;
        }
        Map<String, Object> metadata = new LinkedHashMap<>();
        metadata.put("jdId", event.jdId());
        metadata.put("jdTitle", event.jdTitle());
        metadata.put("offerId", event.offerId());
        metadata.put("candidateName", event.candidateName());
        metadata.put("accepted", event.accepted());
        notificationService.notify(event.recruiterId(), NotificationType.OFFER_RESPONDED, event.applicationId(), metadata);
    }
}
