package com.screenly.jd.entity;

import com.screenly.common.entity.BaseEntity;
import com.screenly.jd.enums.MessageTemplateKind;
import jakarta.persistence.*;
import lombok.*;

/** N38: mẫu tin nhắn của một recruiter; chỗ điền {ten}, {vi_tri}, {cong_ty} được thay ở giao diện. */
@Entity
@Table(name = "message_templates", indexes = @Index(name = "idx_message_templates_owner", columnList = "owner_id"))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MessageTemplate extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "owner_id", nullable = false)
    private Long ownerId;

    @Enumerated(EnumType.STRING)
    @Column(name = "kind", nullable = false, length = 20)
    private MessageTemplateKind kind;

    @Column(name = "name", nullable = false, length = 100)
    private String name;

    @Column(name = "body", nullable = false, columnDefinition = "TEXT")
    private String body;
}
