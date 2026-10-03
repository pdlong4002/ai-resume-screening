package com.screenly.skill.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "skill_relations")
@IdClass(SkillRelationId.class)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SkillRelation {

    @Id
    @Column(name = "skill_id", nullable = false)
    private Long skillId;

    @Id
    @Column(name = "related_skill_id", nullable = false)
    private Long relatedSkillId;
}
