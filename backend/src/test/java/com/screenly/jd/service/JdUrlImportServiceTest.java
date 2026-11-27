package com.screenly.jd.service;

import com.screenly.common.exception.AppException;
import com.screenly.ai.client.FakeLlmClient;
import com.screenly.ai.dto.JdPageCleanDto;
import com.screenly.jd.dto.response.ImportedJdResponse;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.net.InetAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** N21: chặn SSRF và lấy chữ từ HTML (không gọi mạng: chỉ dùng địa chỉ IP viết sẵn). */
class JdUrlImportServiceTest {

    private final FakeLlmClient llm = new FakeLlmClient();
    private final JdUrlImportServiceImpl service = new JdUrlImportServiceImpl(llm);

    @ParameterizedTest
    @ValueSource(strings = {
            "file:///etc/passwd", "ftp://93.184.216.34/jd", "javascript:alert(1)", "not a url",
            "http://127.0.0.1/", "http://localhost/", "http://10.0.0.5/", "http://192.168.1.10/", "http://172.16.0.1/",
            "http://169.254.169.254/latest/meta-data/", "http://100.64.0.1/", "http://0.0.0.0/", "http://[::1]/",
            "http://[fd00::1]/", "http://93.184.216.34:8080/", "http://user:pass@93.184.216.34/"
    })
    void rejectsNonPublicOrUnsupportedUrls(String url) {
        assertThatThrownBy(() -> JdUrlImportServiceImpl.validate(url)).isInstanceOf(AppException.class);
    }

    @Test
    void acceptsPublicHttpAddress() {
        assertThat(JdUrlImportServiceImpl.validate("https://93.184.216.34/jobs/1").getHost()).isEqualTo("93.184.216.34");
    }

    @Test
    void blockedAddressRanges() throws Exception {
        assertThat(JdUrlImportServiceImpl.isBlocked(InetAddress.getByName("100.127.255.255"))).isTrue();
        assertThat(JdUrlImportServiceImpl.isBlocked(InetAddress.getByName("100.128.0.1"))).isFalse();
        assertThat(JdUrlImportServiceImpl.isBlocked(InetAddress.getByName("8.8.8.8"))).isFalse();
    }

    @Test
    void extractsTextAndTitle_RejectsNearlyEmptyPages() {
        String body = "Backend Engineer. We need Java, Spring Boot and MySQL. ".repeat(10);
        String html = "<html><head><title>Backend Engineer - Acme</title><script>var x=1;</script></head>"
                + "<body><nav>Home</nav><h1>Backend Engineer</h1><p>" + body + "</p></body></html>";

        ImportedJdResponse r = service.extract(html.getBytes(StandardCharsets.UTF_8), "https://acme.example/jobs/1");

        assertThat(r.title()).isEqualTo("Backend Engineer - Acme");
        assertThat(r.text()).contains("Spring Boot").doesNotContain("var x=1");
        assertThatThrownBy(() -> service.extract("<html><body>Please log in</body></html>".getBytes(StandardCharsets.UTF_8), "u"))
                .isInstanceOf(AppException.class);
    }

    /** N21: AI chỉ giữ dòng của tin chính; dòng bịa (không có trong trang) bị bỏ; giữ quá ít thì trả bản gốc. */
    @Test
    void clean_KeepsOnlyVerbatimLinesOfMainPosting() {
        String body = "Requirements: 3 years of Java and Spring Boot experience with MySQL in production systems.";
        String page = String.join("\n", "Home Jobs Login", "Backend Engineer", body, "Benefits: 13th month salary and hybrid work every week.",
                "Responsibilities: design REST APIs and review pull requests for the payments team daily.",
                "Related jobs: Frontend Developer (React)", "Cookie policy");
        ImportedJdResponse raw = new ImportedJdResponse("Backend Engineer | Acme", page, "u", false);
        llm.setFixedResponse(JdPageCleanDto.class, new JdPageCleanDto("Backend Engineer", List.of("Backend Engineer", body,
                "Benefits: 13th month salary and hybrid work every week.",
                "Responsibilities: design REST APIs and review pull requests for the payments team daily.",
                "Must know Kubernetes and Docker (invented line)")));

        ImportedJdResponse cleaned = service.clean(raw);

        assertThat(cleaned.cleaned()).isTrue();
        assertThat(cleaned.title()).isEqualTo("Backend Engineer");
        assertThat(cleaned.text()).contains("Spring Boot").doesNotContain("Related jobs", "Cookie", "Kubernetes");

        llm.setFixedResponse(JdPageCleanDto.class, new JdPageCleanDto(null, List.of("Backend Engineer")));
        assertThat(service.clean(raw)).isEqualTo(raw);
    }
}
