package com.screenly.resume.entity;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ResumeSkillId implements Serializable {
    private Long resumeId;
    private Long skillId;
}
