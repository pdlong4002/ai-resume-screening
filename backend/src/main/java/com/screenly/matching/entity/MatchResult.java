package com.screenly.matching.entity;

import com.screenly.common.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "match_results", uniqueConstraints = {
        @UniqueConstraint(name = "uq_resume_jd_formula", columnNames = {"resume_id", "jd_id", "formula_version"})
}, indexes = {
        @Index(name = "idx_match_results_jd_score", columnList = "jd_id, score DESC")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MatchResult extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "resume_id", nullable = false)
    private Long resumeId;

    @Column(name = "jd_id", nullable = false)
    private Long jdId;

    @Column(name = "score", nullable = false)
    private Integer score;

    @Column(name = "breakdown", nullable = false, columnDefinition = "JSON")
    private String breakdown;

    @Column(name = "explanation", nullable = false, columnDefinition = "JSON")
    private String explanation;

    /** JSON array tên skill ứng viên tự xác nhận (N1b). Không ảnh hưởng điểm chính thức. */
    @Column(name = "claimed_skills", columnDefinition = "JSON")
    private String claimedSkills;

    /** Điểm nếu tính các skill đã xác nhận; null khi chưa claim skill nào. */
    @Column(name = "claimed_score")
    private Integer claimedScore;

    /** N23: CvRewriteResponse dạng JSON của lần viết lại gần nhất (null = chưa tạo). */
    @Column(name = "rewrite_suggestions", columnDefinition = "TEXT")
    private String rewriteSuggestions;

    @Column(name = "formula_version", nullable = false, length = 20)
    @Builder.Default
    private String formulaVersion = "v3";
}
