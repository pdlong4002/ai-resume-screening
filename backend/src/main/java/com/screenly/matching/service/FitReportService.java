package com.screenly.matching.service;

import com.screenly.matching.dto.response.FitSummary;

import java.util.Collection;
import java.util.Map;

/**
 * Fit Report cho hồ sơ ứng tuyển (N8, G22).
 */
public interface FitReportService {

    /**
     * Tóm tắt Fit Report mới nhất cho từng CV với một JD. CV chưa có match thì không có trong map.
     * Không kiểm tra quyền: chỉ gọi sau khi caller đã kiểm tra quyền xem danh sách ứng tuyển.
     */
    Map<Long, FitSummary> latestByResume(Long jdId, Collection<Long> resumeIds);

    /** Đảm bảo đã có match cho (CV, JD). Bỏ qua nếu CV chưa READY. Dùng trong background. */
    void ensureMatch(Long resumeId, Long jdId);
}
