package com.screenly.jd.service;

import java.util.List;
import java.util.ArrayList;
import lombok.RequiredArgsConstructor;
import com.screenly.common.utils.RecentCache;
import com.screenly.ai.prompt.PromptTemplates;
import com.screenly.ai.dto.JdPageCleanDto;
import com.screenly.ai.client.LlmClient;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import com.screenly.jd.dto.response.ImportedJdResponse;
import lombok.extern.slf4j.Slf4j;
import org.apache.tika.Tika;
import org.apache.tika.metadata.Metadata;
import org.apache.tika.metadata.TikaCoreProperties;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.Inet6Address;
import java.net.InetAddress;
import java.net.URI;
import java.net.UnknownHostException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Locale;

/**
 * N21 (G124): lấy chữ của một trang tin tuyển dụng.
 * <p>
 * Chống SSRF: chỉ http/https, cổng mặc định, mọi IP của host phải là địa chỉ công khai, tự đi theo chuyển hướng (tối đa
 * {@link #MAX_REDIRECTS}) và kiểm tra lại từng bước. Giới hạn thời gian và dung lượng đọc. Chữ lấy bằng Tika (đã có trong
 * dự án). Không log nội dung trang.
 * shortcut: kiểm tra IP trước khi HttpClient tự phân giải lại nên còn khe DNS rebinding; nếu mở cho người lạ dùng thì
 * nên chạy qua proxy ra ngoài có chặn mạng nội bộ.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class JdUrlImportServiceImpl implements JdUrlImportService {

    static final int MAX_REDIRECTS = 3;
    static final int MAX_BYTES = 2 * 1024 * 1024;
    static final int MAX_TEXT = 15_000;
    static final int MIN_TEXT = 200;
    private static final String MANUAL_HINT = " Bạn copy phần mô tả công việc rồi dán vào ô JD nhé.";

    private final HttpClient http = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .followRedirects(HttpClient.Redirect.NEVER)
            .build();
    private final Tika tika = new Tika();
    private final LlmClient llmClient;
    /** N23: cùng link trong 24 giờ thì trả lại kết quả cũ (không tải trang, không gọi AI lọc lần nữa). */
    private final RecentCache<ImportedJdResponse> cache = new RecentCache<>(200, Duration.ofHours(24));

    @Override
    public ImportedJdResponse fetch(String url) {
        URI uri = validate(url);
        String key = uri.toString();
        ImportedJdResponse cached = cache.get(key);
        if (cached != null) {
            return cached;
        }
        try {
            for (int hop = 0; hop <= MAX_REDIRECTS; hop++) {
                HttpRequest request = HttpRequest.newBuilder(uri)
                        .timeout(Duration.ofSeconds(10))
                        .header("User-Agent", "Mozilla/5.0 (compatible; ScreenlyJdImporter/1.0)")
                        .header("Accept", "text/html,text/plain;q=0.9")
                        .GET().build();
                HttpResponse<InputStream> response = http.send(request, HttpResponse.BodyHandlers.ofInputStream());
                int status = response.statusCode();
                if (status >= 300 && status < 400) {
                    String location = response.headers().firstValue("Location").orElse(null);
                    response.body().close();
                    if (location == null) break;
                    uri = validate(uri.resolve(location).toString());
                    continue;
                }
                try (InputStream body = response.body()) {
                    if (status != 200) {
                        throw fail("Trang trả về mã " + status + " (có thể chặn truy cập tự động hoặc cần đăng nhập).");
                    }
                    String type = response.headers().firstValue("Content-Type").orElse("").toLowerCase(Locale.ROOT);
                    if (!type.startsWith("text/html") && !type.startsWith("text/plain") && !type.startsWith("application/xhtml")) {
                        throw fail("Link này không phải một trang web có chữ.");
                    }
                    byte[] html = body.readNBytes(MAX_BYTES);
                    ImportedJdResponse result = clean(extract(html, uri.toString()));
                    cache.put(key, result);
                    return result;
                }
            }
            throw fail("Trang chuyển hướng quá nhiều lần.");
        } catch (IOException e) {
            log.info("JD import failed for host {}: {}", uri.getHost(), e.getClass().getSimpleName());
            throw fail("Không tải được trang.");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw fail("Không tải được trang.");
        }
    }

    /** Lấy chữ + tiêu đề từ HTML; quá ít chữ (trang chỉ chạy bằng JavaScript, trang đăng nhập) thì báo tự copy. */
    ImportedJdResponse extract(byte[] html, String url) {
        Metadata metadata = new Metadata();
        String text;
        try (InputStream in = new ByteArrayInputStream(html)) {
            text = tika.parseToString(in, metadata, MAX_TEXT * 2);
        } catch (Exception e) {
            throw fail("Không đọc được nội dung trang.");
        }
        text = text.replace(' ', ' ')
                .replaceAll("[ \\t]+", " ")
                .replaceAll(" ?\\R ?", "\n")
                .replaceAll("\\n{3,}", "\n\n")
                .trim();
        if (text.length() < MIN_TEXT) {
            throw fail("Trang có quá ít chữ (có thể cần đăng nhập hoặc nội dung chỉ hiện bằng JavaScript).");
        }
        if (text.length() > MAX_TEXT) {
            text = text.substring(0, MAX_TEXT);
        }
        String title = metadata.get(TikaCoreProperties.TITLE);
        return new ImportedJdResponse(StringUtils.hasText(title) ? title.trim() : null, text, url, false);
    }

    /**
     * N21: AI chọn các dòng thuộc tin tuyển dụng chính (chép nguyên văn); chỉ giữ dòng thật sự có trong trang. AI lỗi hoặc
     * giữ lại quá ít thì trả bản gốc (cleaned = false) để người dùng tự xóa phần thừa. Gọi ngoài transaction.
     */
    ImportedJdResponse clean(ImportedJdResponse raw) {
        JdPageCleanDto picked;
        try {
            picked = llmClient.extractJson(PromptTemplates.JD_PAGE_CLEAN_SYSTEM_PROMPT,
                    PromptTemplates.buildJdPageCleanUserPrompt(raw.text()), JdPageCleanDto.class);
        } catch (Exception e) {
            log.info("JD page cleaning skipped: {}", e.getClass().getSimpleName());
            return raw;
        }
        if (picked == null || picked.lines() == null) {
            return raw;
        }
        String text = String.join("\n", keepVerbatim(picked.lines(), raw.text()));
        if (text.length() < MIN_TEXT) {
            return raw;
        }
        String title = StringUtils.hasText(picked.title()) && squash(raw.text()).contains(squash(picked.title()))
                ? picked.title().trim() : raw.title();
        return new ImportedJdResponse(title, text, raw.url(), true);
    }

    /** Dòng AI trả về phải có nguyên văn trong trang (so sau khi gộp khoảng trắng); dòng bịa / sửa chữ bị bỏ. */
    static List<String> keepVerbatim(List<String> lines, String source) {
        String haystack = squash(source);
        List<String> kept = new ArrayList<>();
        for (String line : lines) {
            if (line == null) continue;
            String needle = squash(line);
            if (!needle.isEmpty() && haystack.contains(needle)) {
                kept.add(line.trim());
            }
        }
        return kept;
    }

    private static String squash(String s) {
        return s == null ? "" : s.replaceAll("\\s+", " ").trim();
    }

    /** Link hợp lệ để tải: http/https, cổng mặc định, có host, mọi IP của host là địa chỉ công khai. */
    static URI validate(String url) {
        URI uri;
        try {
            uri = URI.create(url == null ? "" : url.trim());
        } catch (IllegalArgumentException e) {
            throw fail("Link không hợp lệ.");
        }
        String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
        if (!scheme.equals("http") && !scheme.equals("https")) {
            throw fail("Chỉ hỗ trợ link bắt đầu bằng http:// hoặc https://.");
        }
        if (!StringUtils.hasText(uri.getHost()) || uri.getUserInfo() != null) {
            throw fail("Link không hợp lệ.");
        }
        if (uri.getPort() != -1 && uri.getPort() != 80 && uri.getPort() != 443) {
            throw fail("Link dùng cổng không được hỗ trợ.");
        }
        try {
            for (InetAddress address : InetAddress.getAllByName(uri.getHost())) {
                if (isBlocked(address)) {
                    throw fail("Link trỏ tới địa chỉ nội bộ, không được phép.");
                }
            }
        } catch (UnknownHostException e) {
            throw fail("Không tìm thấy trang web này.");
        }
        return uri;
    }

    /** Địa chỉ không công khai: loopback, nội bộ, link-local (gồm 169.254.169.254), CGNAT 100.64/10, IPv6 ULA, multicast. */
    static boolean isBlocked(InetAddress a) {
        if (a.isAnyLocalAddress() || a.isLoopbackAddress() || a.isLinkLocalAddress() || a.isSiteLocalAddress()
                || a.isMulticastAddress()) {
            return true;
        }
        byte[] b = a.getAddress();
        if (a instanceof Inet6Address) {
            return (b[0] & 0xFE) == 0xFC; // fc00::/7
        }
        return (b[0] & 0xFF) == 100 && (b[1] & 0xC0) == 64 // 100.64.0.0/10
                || (b[0] & 0xFF) == 0;                      // 0.0.0.0/8
    }

    private static AppException fail(String reason) {
        return new AppException(ErrorCode.INVALID_INPUT, reason + MANUAL_HINT);
    }
}
