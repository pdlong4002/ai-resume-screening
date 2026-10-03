package com.screenly.jd.entity;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class JdSkillId implements Serializable {
    private Long jdId;
    private Long skillId;
}
