package com.screenly.skill.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "skill_aliases", indexes = {
        @Index(name = "idx_skill_aliases_alias", columnList = "alias")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SkillAlias {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "skill_id", nullable = false)
    private Long skillId;

    @Column(name = "alias", nullable = false, unique = true, length = 100)
    private String alias;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "skill_id", insertable = false, updatable = false)
    private Skill skill;
}
