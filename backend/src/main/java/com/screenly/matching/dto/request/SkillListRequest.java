package com.screenly.matching.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

/**
 * Danh sách skill (tên canonical lấy từ JD) cho mô phỏng What-If hoặc claim skill (N1).
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "List of JD skill names to simulate or claim")
public class SkillListRequest {

    @NotNull(message = "skills must not be null")
    @Size(max = 50, message = "At most 50 skills")
    @Builder.Default
    @Schema(description = "Skill names exactly as listed in the JD (case-insensitive)", example = "[\"Docker\", \"Kubernetes\"]")
    private List<@NotBlank @Size(max = 100) String> skills = new ArrayList<>();
}
