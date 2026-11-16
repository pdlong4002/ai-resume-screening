package com.screenly.matching.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Bằng chứng cho một skill của JD mà ứng viên khớp (N9, G20). Chỉ để hiển thị, không ảnh hưởng điểm.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Evidence from the resume for a matched JD skill (display only, does not change the score)")
public class SkillEvidenceView {

    /** Độ mạnh, từ cao xuống thấp. */
    public enum Strength { WORK, PROJECT, LISTED }

    @Schema(description = "WORK = used at a job, PROJECT = used in a project, LISTED = only listed", example = "WORK")
    private Strength strength;

    @Schema(description = "Verbatim quotes from the resume (verified to exist in the resume text)")
    private List<String> quotes;

    @Schema(description = "For partial matches: the related skill the candidate has", example = "MySQL")
    private String via;
}
