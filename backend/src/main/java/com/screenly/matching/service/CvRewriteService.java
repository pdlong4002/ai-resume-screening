package com.screenly.matching.service;

import com.screenly.matching.dto.response.CvRewriteResponse;

public interface CvRewriteService {

    /**
     * N2: viết lại các dòng mô tả kinh nghiệm / dự án trong CV cho rõ hơn với JD của match. Chỉ chủ CV hoặc ADMIN.
     * Điểm không đổi; bản viết lại không được thêm skill ứng viên chưa có hoặc con số không có trong câu gốc.
     * N23: đã có bản lưu và refresh = false thì trả bản lưu, không gọi AI.
     */
    CvRewriteResponse suggest(Long matchId, boolean refresh);
}
