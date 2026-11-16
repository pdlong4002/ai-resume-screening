package com.screenly.resume.service;

import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Kiểm tra chất lượng text trích từ CV (G44). */
class ResumeTextQualityTest {

    private static final String NORMAL_CV = """
            Nguyễn Văn An - Lập trình viên Backend. Kinh nghiệm 3 năm với Java, Spring Boot và MySQL.
            Dự án: hệ thống đặt vé trực tuyến, xây dựng REST API, viết test tích hợp, triển khai bằng Docker.
            Học vấn: Cử nhân Khoa học Máy tính, Đại học Bách khoa Hà Nội.
            """;

    @Test
    void normalVietnameseCv_IsOk() {
        assertThat(ResumeTextQuality.assess(NORMAL_CV)).isEqualTo(ResumeTextQuality.Verdict.OK);
        assertThatCode(() -> ResumeTextQuality.requireReadable(NORMAL_CV)).doesNotThrowAnyException();
    }

    @Test
    void nearlyEmptyText_IsTooShort() {
        assertThat(ResumeTextQuality.assess("Page 1\n\nPage 2")).isEqualTo(ResumeTextQuality.Verdict.TOO_SHORT);
        assertThat(ResumeTextQuality.assess(null)).isEqualTo(ResumeTextQuality.Verdict.TOO_SHORT);
        assertThat(ResumeTextQuality.assess("   \n\t ")).isEqualTo(ResumeTextQuality.Verdict.TOO_SHORT);
    }

    @Test
    void textMostlyMadeOfReplacementOrPrivateUseChars_IsGarbled() {
        String garbled = "� ".repeat(100) + "Java Spring";

        assertThat(ResumeTextQuality.assess(garbled)).isEqualTo(ResumeTextQuality.Verdict.GARBLED);
        assertThatThrownBy(() -> ResumeTextQuality.requireReadable(garbled))
                .isInstanceOf(AppException.class)
                .extracting(e -> ((AppException) e).getErrorCode()).isEqualTo(ErrorCode.RESUME_TEXT_UNREADABLE);
    }

    @Test
    void aFewStrayCharsInANormalCv_AreTolerated() {
        String withNoise = NORMAL_CV + "��";

        assertThat(ResumeTextQuality.assess(withNoise)).isEqualTo(ResumeTextQuality.Verdict.OK);
    }
}
