package com.screenly.jd.dto.response;

import com.screenly.ai.dto.JdStructuredData;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JdSampleResponse {
    private Long id;
    private String title;
    private String rawText;
    private Integer minYears;
    private String educationLevel;
    private JdStructuredData parsedData;
}
