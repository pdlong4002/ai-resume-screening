package com.screenly.jd.dto.response;

import com.screenly.jd.enums.JobApplicationStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** N18b/N18c: kết quả thêm từng CV vào pipeline. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AddToPipelineResult {

    public enum Outcome { ADDED, ALREADY_IN_PIPELINE, NOT_FOUND, FORBIDDEN, NOT_SHORTLISTED }

    private Long resumeId;
    private Outcome outcome;
    /** Thẻ vừa tạo hoặc thẻ đã có. */
    private Long applicationId;
    /** Bước hiện tại của thẻ (ADDED hoặc ALREADY_IN_PIPELINE). */
    private JobApplicationStatus status;
}
