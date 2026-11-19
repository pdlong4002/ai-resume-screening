package com.screenly.screening.dto.request;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/** N18c: các screening item (đã Shortlist) đưa sang pipeline. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MoveToPipelineRequest {

    @NotEmpty(message = "itemIds must not be empty")
    @Size(max = 100, message = "At most 100 items per request")
    private List<Long> itemIds;
}
