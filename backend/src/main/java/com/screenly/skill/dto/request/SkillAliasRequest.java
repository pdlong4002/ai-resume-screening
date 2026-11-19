package com.screenly.skill.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** N6a: thêm tên gọi khác (alias) cho một skill. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SkillAliasRequest {
    @NotBlank(message = "Alias cannot be blank")
    @Size(max = 100, message = "Alias must be at most 100 characters")
    private String alias;
}
