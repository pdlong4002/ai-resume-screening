package com.screenly.screening.dto.request;

import com.screenly.screening.enums.ScreeningDecision;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateScreeningItemRequest {

    private ScreeningDecision decision;
    private String note;
}
