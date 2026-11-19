package com.screenly.skill.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** N6a: tạo / sửa skill trong từ điển. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SkillUpsertRequest {
    @NotBlank(message = "Skill name cannot be blank")
    @Size(max = 100, message = "Skill name must be at most 100 characters")
    private String canonicalName;

    @Size(max = 100, message = "Category must be at most 100 characters")
    private String category;
}
