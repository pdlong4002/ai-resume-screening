package com.screenly.matching.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;

/** N10: điểm qua từng phiên bản CV (v1 -> v2 -> ...), nhóm theo JD. */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Match scores across the versions of one resume, grouped by job description")
public class ScoreHistoryResponse {

    @Schema(description = "Versions from oldest (v1) to newest")
    private List<Version> versions;

    @Schema(description = "One series per JD that at least one version was matched against")
    private List<JdSeries> series;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Version {
        private Long resumeId;
        @Schema(description = "1 = oldest", example = "2")
        private int version;
        private String originalFilename;
        private Instant uploadedAt;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class JdSeries {
        private Long jdId;
        private String jdTitle;
        @Schema(description = "Only versions that have a match with this JD, oldest first")
        private List<Point> points;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Point {
        private Long resumeId;
        private int version;
        private Long matchId;
        private Integer score;
        private Instant matchedAt;
    }
}
