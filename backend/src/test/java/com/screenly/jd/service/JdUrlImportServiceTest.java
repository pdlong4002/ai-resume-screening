package com.screenly.jd.service;

import com.screenly.common.exception.AppException;
import com.screenly.jd.dto.response.ImportedJdResponse;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.net.InetAddress;
import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** N21: chặn SSRF và lấy chữ từ HTML (không gọi mạng: chỉ dùng địa chỉ IP viết sẵn). */
class JdUrlImportServiceTest {

    private final JdUrlImportServiceImpl service = new JdUrlImportServiceImpl();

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
}
