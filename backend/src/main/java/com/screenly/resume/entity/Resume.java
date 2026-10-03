package com.screenly.resume.entity;

import com.screenly.common.entity.BaseEntity;
import com.screenly.resume.enums.ResumeStatus;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "resumes", indexes = {
        @Index(name = "idx_resumes_owner_id", columnList = "owner_id"),
        @Index(name = "idx_resumes_screening_id", columnList = "screening_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Resume extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "owner_id", nullable = false)
    private Long ownerId;

    @Column(name = "screening_id")
    private Long screeningId;

    @Column(name = "original_filename", nullable = false, length = 255)
    private String originalFilename;

    @Column(name = "storage_key", nullable = false, length = 255)
    private String storageKey;

    @Column(name = "content_type", nullable = false, length = 100)
    private String contentType;

    @Column(name = "size_bytes", nullable = false)
    private Long sizeBytes;

    @Column(name = "raw_text", columnDefinition = "LONGTEXT")
    private String rawText;

    @Column(name = "parsed_json", columnDefinition = "JSON")
    private String parsedJson;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 50)
    @Builder.Default
    private ResumeStatus status = ResumeStatus.UPLOADED;
}
