package com.screenly.matching.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Represents a partially matched skill relation between JD requirement and candidate skill")
public class PartialMatch {

    @Schema(description = "JD required or preferred skill", example = "PostgreSQL")
    private String jd;

    @Schema(description = "Related equivalent skill possessed by candidate", example = "MySQL")
    private String candidateHas;
}
