package com.screenly.skill.entity;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SkillRelationId implements Serializable {
    private Long skillId;
    private Long relatedSkillId;
}
