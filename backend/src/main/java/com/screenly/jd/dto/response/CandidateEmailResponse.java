package com.screenly.jd.dto.response;

import java.time.Instant;

/** N40: một email đã gửi (lịch sử trên thẻ). */
public record CandidateEmailResponse(Long id, String to, String subject, String sentByName, Instant sentAt) {
}
