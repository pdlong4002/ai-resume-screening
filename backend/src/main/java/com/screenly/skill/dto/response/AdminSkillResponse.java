package com.screenly.skill.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.List;

/** N6: một skill trong trang quản lý từ điển. */
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminSkillResponse {
    private Long id;
    private String canonicalName;
    private String category;
    /** Skill do hệ thống tự tạo khi gặp tên lạ, chờ ADMIN duyệt hoặc gộp (A6b). */
    private boolean unmapped;
    private List<Alias> aliases;
    private List<Related> related;
    /** Số CV / JD đang dùng skill này. */
    private long resumeCount;
    private long jdCount;

    @Getter
    @AllArgsConstructor
    @NoArgsConstructor
    public static class Alias {
        private Long id;
        private String alias;
    }

    @Getter
    @AllArgsConstructor
    @NoArgsConstructor
    public static class Related {
        private Long id;
        private String canonicalName;
    }
}
