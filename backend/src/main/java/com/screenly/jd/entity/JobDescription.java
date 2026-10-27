package com.screenly.jd.entity;

import com.screenly.common.entity.BaseEntity;
import com.screenly.jd.enums.JdSourceType;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "job_descriptions", indexes = {
        @Index(name = "idx_jds_owner_id", columnList = "owner_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class JobDescription extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "owner_id", nullable = false)
    private Long ownerId;

    @Column(name = "title", nullable = false, length = 255)
    private String title;

    @Column(name = "raw_text", nullable = false, columnDefinition = "LONGTEXT")
    private String rawText;

    @Enumerated(EnumType.STRING)
    @Column(name = "source_type", nullable = false, length = 50)
    @Builder.Default
    private JdSourceType sourceType = JdSourceType.TEXT;

    @Column(name = "parsed_json", columnDefinition = "JSON")
    private String parsedJson;

    @Column(name = "min_years")
    @Builder.Default
    private Integer minYears = 0;

    @Column(name = "education_level", length = 50)
    private String educationLevel;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", length = 30)
    @Builder.Default
    private com.screenly.jd.enums.JdStatus status = com.screenly.jd.enums.JdStatus.OPEN;

    public com.screenly.jd.enums.JdStatus getStatus() {
        return status != null ? status : com.screenly.jd.enums.JdStatus.OPEN;
    }
}
