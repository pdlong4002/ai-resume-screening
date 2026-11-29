package com.screenly.jd.dto.response;

import com.screenly.jd.dto.JdPostingDetails;
import com.screenly.jd.dto.JdWeights;
import com.screenly.jd.enums.JdStatus;

import com.screenly.ai.dto.JdStructuredData;
import com.screenly.jd.enums.JdSourceType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JdResponse {
    private Long id;
    private Long ownerId;
    private String title;
    private String rawText;
    private JdSourceType sourceType;
    private Integer minYears;
    /** N3: trọng số riêng (phần trăm); null = mặc định */
    private JdWeights weights;

    /** N36: thông tin recruiter điền cho tin (giá trị đã lưu, companyName có thể null). */
    private JdPostingDetails posting;

    /** N36: đã quá hạn nộp hồ sơ (hạn nộp trước hôm nay, giờ VN). */
    private boolean expired;

    /** N29/N36: công ty hiển thị = công ty điền cho tin, không có thì lấy hồ sơ recruiter; null nếu cả hai trống. */
    private String companyName;

    /** N34: số người cần tuyển; null nếu chưa đặt. */
    private Integer headcount;
    private String educationLevel;
    private JdStatus status;
    private Long applicationsCount;
    private Boolean hasApplied;
    private JdStructuredData parsedData;
    private Instant createdAt;
    private Instant updatedAt;
}
