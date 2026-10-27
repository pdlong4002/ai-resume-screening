package com.screenly.screening.dto.request;

import jakarta.validation.constraints.NotEmpty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ImportTalentRequest {

    @NotEmpty(message = "Resume IDs list must not be empty")
    private List<Long> resumeIds;
}
