package com.screenly.jd.service;

import com.screenly.jd.dto.request.SendOfferRequest;
import com.screenly.jd.dto.response.JobApplicationResponse;

/** N18d: offer hai chiều (docs/pipeline.md mục 6.2). Mọi thao tác trả về thẻ sau khi đổi. */
public interface OfferService {

    /**
     * Chủ tin / ADMIN gửi offer. Thẻ phải còn ở một bước đang chạy (không Đã tuyển / Đã loại, F24) và không có offer khác đang chờ (offer đã quá hạn
     * thì được thay). Thẻ sang Offer; ứng viên có tài khoản nhận một thông báo OFFER_SENT.
     */
    JobApplicationResponse send(Long applicationId, SendOfferRequest request);

    /** Chủ tin / ADMIN rút offer đang chờ; thẻ vẫn ở Offer để recruiter quyết bước tiếp. */
    JobApplicationResponse withdraw(Long offerId);

    /**
     * Ứng viên của thẻ trả lời: nhận → thẻ Đã tuyển; từ chối → Đã loại (CANDIDATE_DECLINED).
     * Offer quá hạn thì không nhận được. Recruiter chủ tin nhận thông báo OFFER_RESPONDED.
     */
    JobApplicationResponse respond(Long offerId, boolean accepted, String reason);

    /** Chủ tin / ADMIN đánh dấu kết quả thay cho CV không có tài khoản ứng viên (thẻ có ứng viên thì bị chặn). */
    JobApplicationResponse markResponse(Long offerId, boolean accepted);
}
