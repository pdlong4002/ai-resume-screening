package com.screenly.skill.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** N6a/N6b: skill đích của quan hệ "liên quan" hoặc của thao tác gộp. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SkillLinkRequest {
    @NotNull(message = "Target skill is required")
    private Long skillId;
}
