package com.screenly.jd.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;

/** N39: một tin tuyển dụng người dùng đã lưu. */
@Entity
@Table(name = "saved_jobs", uniqueConstraints = @UniqueConstraint(name = "uk_saved_jobs_user_jd", columnNames = {"user_id", "jd_id"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SavedJob {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "jd_id", nullable = false)
    private Long jdId;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;
}
