package com.screenly.jd.entity;

import com.screenly.jd.enums.SkillRequirementType;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "jd_skills")
@IdClass(JdSkillId.class)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class JdSkill {

    @Id
    @Column(name = "jd_id", nullable = false)
    private Long jdId;

    @Id
    @Column(name = "skill_id", nullable = false)
    private Long skillId;

    @Enumerated(EnumType.STRING)
    @Column(name = "type", nullable = false, length = 20)
    @Builder.Default
    private SkillRequirementType type = SkillRequirementType.REQUIRED;
}
