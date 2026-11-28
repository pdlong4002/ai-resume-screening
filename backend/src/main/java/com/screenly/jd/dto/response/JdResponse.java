package com.screenly.jd.dto.response;

import com.screenly.jd.dto.JdWeights;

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

    /** N29: công ty trong hồ sơ của recruiter đăng tin; null nếu chưa điền. */
    private String companyName;

    /** N34: số người cần tuyển; null nếu chưa đặt. */
    private Integer headcount;
    private String educationLevel;
    private com.screenly.jd.enums.JdStatus status;
    private Long applicationsCount;
    private Boolean hasApplied;
    private JdStructuredData parsedData;
    private Instant createdAt;
    private Instant updatedAt;
}
