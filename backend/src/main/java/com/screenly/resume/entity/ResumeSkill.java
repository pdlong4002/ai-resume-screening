package com.screenly.resume.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "resume_skills")
@IdClass(ResumeSkillId.class)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ResumeSkill {

    @Id
    @Column(name = "resume_id", nullable = false)
    private Long resumeId;

    @Id
    @Column(name = "skill_id", nullable = false)
    private Long skillId;
}
