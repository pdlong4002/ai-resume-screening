package com.screenly.screening.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateScreeningRequest {

    @NotBlank(message = "Screening name is required")
    private String name;

    // Option 1: Existing JD ID
    private Long jdId;

    // Option 2: Create new JD directly with title and text
    private String jdTitle;
    private String jdRawText;

    // Option 3: Choose from sample JD ID
    private Long sampleJdId;
}
