package com.screenly.ai.chunking;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * Chia văn bản CV/JD thành các chunk theo section (A5a, G13), không gọi AI.
 * <ul>
 *   <li>Một dòng ngắn khớp tiêu đề quen thuộc (tiếng Việt hoặc tiếng Anh, có/không dấu, có thể kèm ":") mở section mới.</li>
 *   <li>Phần trước tiêu đề đầu tiên là {@code HEADER}; văn bản không có tiêu đề nào thì là {@code BODY}.</li>
 *   <li>Chunk quá ngắn được gộp vào chunk trước; chunk quá dài được cắt theo đoạn/dòng (rồi cắt cứng) để không
 *       vượt giới hạn token của model embedding.</li>
 * </ul>
 * Dùng chung cho semantic score (A5b) và sau này cho RAG trích dẫn (SPEC §16.2). Không log nội dung văn bản.
 */
public final class SectionChunker {

    /** Khoảng 500–700 token, dưới giới hạn 2048 token của gemini-embedding-001. */
    static final int MAX_CHARS = 2500;
    /** Chunk ngắn hơn ngưỡng này bị gộp vào chunk trước (một dòng lẻ không đủ nghĩa để embed riêng). */
    static final int MIN_CHARS = 25;
    /** Dòng dài hơn ngưỡng này không thể là tiêu đề. */
    static final int MAX_HEADING_CHARS = 60;

    public static final String HEADER = "HEADER";
    public static final String BODY = "BODY";

    private static final Map<String, List<String>> RESUME_HEADINGS = new LinkedHashMap<>();
    private static final Map<String, List<String>> JD_HEADINGS = new LinkedHashMap<>();

    static {
        RESUME_HEADINGS.put("SUMMARY", List.of("summary", "profile", "about me", "objective", "career objective",
                "professional summary", "gioi thieu", "gioi thieu ban than", "tom tat", "muc tieu", "muc tieu nghe nghiep"));
        RESUME_HEADINGS.put("EXPERIENCE", List.of("experience", "work experience", "professional experience",
                "employment history", "work history", "kinh nghiem", "kinh nghiem lam viec", "qua trinh lam viec"));
        RESUME_HEADINGS.put("PROJECTS", List.of("projects", "project", "personal projects", "key projects",
                "du an", "cac du an", "du an ca nhan", "du an tieu bieu"));
        RESUME_HEADINGS.put("SKILLS", List.of("skills", "technical skills", "core skills", "tech stack",
                "technologies", "ky nang", "ky nang chuyen mon", "ky nang ky thuat", "cong nghe"));
        RESUME_HEADINGS.put("EDUCATION", List.of("education", "academic background", "hoc van", "trinh do hoc van",
                "qua trinh hoc tap"));
        RESUME_HEADINGS.put("CERTIFICATIONS", List.of("certifications", "certificates", "awards", "achievements",
                "chung chi", "giai thuong", "thanh tich"));
        RESUME_HEADINGS.put("OTHER", List.of("activities", "interests", "hobbies", "languages", "references",
                "hoat dong", "so thich", "ngoai ngu", "nguoi tham chieu"));

        JD_HEADINGS.put("ABOUT", List.of("about us", "about the company", "company overview", "about the role",
                "overview", "gioi thieu cong ty", "ve chung toi", "gioi thieu"));
        JD_HEADINGS.put("RESPONSIBILITIES", List.of("responsibilities", "job description", "what you will do",
                "duties", "key responsibilities", "mo ta cong viec", "trach nhiem", "nhiem vu", "cong viec"));
        JD_HEADINGS.put("REQUIREMENTS", List.of("requirements", "qualifications", "must have", "what we are looking for",
                "required skills", "job requirements", "yeu cau", "yeu cau cong viec", "yeu cau ung vien", "tieu chuan"));
        JD_HEADINGS.put("PREFERRED", List.of("nice to have", "preferred", "preferred qualifications", "bonus",
                "plus", "uu tien", "diem cong"));
        JD_HEADINGS.put("BENEFITS", List.of("benefits", "perks", "what we offer", "why join us", "quyen loi",
                "phuc loi", "che do dai ngo"));
    }

    private static final Pattern DIACRITICS = Pattern.compile("\\p{M}+");
    private static final Pattern NON_WORD = Pattern.compile("[^a-z0-9 ]+");
    private static final Pattern SPACES = Pattern.compile("\\s+");
    private static final Pattern PARAGRAPH_BREAK = Pattern.compile("\\n\\s*\\n");

    private SectionChunker() {
    }

    public static List<TextChunk> chunkResume(String text) {
        return chunk(text, RESUME_HEADINGS);
    }

    public static List<TextChunk> chunkJobDescription(String text) {
        return chunk(text, JD_HEADINGS);
    }

    static List<TextChunk> chunk(String text, Map<String, List<String>> headings) {
        if (text == null || text.isBlank()) {
            return List.of();
        }
        String normalizedText = text.replace("\r\n", "\n").replace('\r', '\n');

        // 1. Gom dòng theo section
        List<String[]> sections = new ArrayList<>(); // [section, text]
        String current = null;
        StringBuilder buffer = new StringBuilder();
        for (String line : normalizedText.split("\n", -1)) {
            String section = headingOf(line, headings);
            if (section != null) {
                flush(sections, current, buffer);
                current = section;
                buffer.setLength(0);
                continue;
            }
            buffer.append(line).append('\n');
        }
        flush(sections, current, buffer);
        if (sections.isEmpty()) {
            return List.of();
        }
        boolean hasHeadings = sections.stream().anyMatch(s -> !HEADER.equals(s[0]));
        if (!hasHeadings) {
            sections.getFirst()[0] = BODY;
        }

        // 2. Cắt section quá dài, 3. gộp chunk quá ngắn vào chunk trước
        List<String[]> pieces = new ArrayList<>();
        for (String[] s : sections) {
            for (String part : splitLong(s[1])) {
                pieces.add(new String[]{s[0], part});
            }
        }
        List<String[]> merged = new ArrayList<>();
        for (String[] p : pieces) {
            String[] last = merged.isEmpty() ? null : merged.getLast();
            if (last != null && p[1].length() < MIN_CHARS && last[1].length() + p[1].length() + 1 <= MAX_CHARS) {
                last[1] = last[1] + "\n" + p[1];
            } else if (last != null && last[1].length() < MIN_CHARS && last[1].length() + p[1].length() + 1 <= MAX_CHARS) {
                // chunk trước quá ngắn (ví dụ HEADER chỉ có tên): ghép nó vào đầu chunk này
                last[0] = p[0];
                last[1] = last[1] + "\n" + p[1];
            } else {
                merged.add(p);
            }
        }

        List<TextChunk> chunks = new ArrayList<>();
        for (String[] m : merged) {
            chunks.add(new TextChunk(m[0], chunks.size(), m[1]));
        }
        return chunks;
    }

    private static void flush(List<String[]> sections, String section, StringBuilder buffer) {
        String body = buffer.toString().trim();
        if (!body.isEmpty()) {
            sections.add(new String[]{section == null ? HEADER : section, body});
        }
    }

    /** Tên section nếu dòng là một tiêu đề, ngược lại {@code null}. */
    static String headingOf(String line, Map<String, List<String>> headings) {
        String trimmed = line.trim();
        if (trimmed.isEmpty() || trimmed.length() > MAX_HEADING_CHARS) {
            return null;
        }
        String key = normalize(trimmed);
        if (key.isEmpty()) {
            return null;
        }
        for (Map.Entry<String, List<String>> entry : headings.entrySet()) {
            if (entry.getValue().contains(key)) {
                return entry.getKey();
            }
        }
        return null;
    }

    /** Chữ thường, bỏ dấu tiếng Việt (kể cả đ), bỏ ký tự trang trí (":", "-", "•"...), gộp khoảng trắng. */
    static String normalize(String s) {
        String noMarks = DIACRITICS.matcher(Normalizer.normalize(s, Normalizer.Form.NFD)).replaceAll("");
        String lower = noMarks.toLowerCase(Locale.ROOT).replace('đ', 'd');
        return SPACES.matcher(NON_WORD.matcher(lower).replaceAll(" ")).replaceAll(" ").trim();
    }

    /** Cắt văn bản dài theo đoạn, rồi theo dòng, cuối cùng cắt cứng; mỗi phần không quá MAX_CHARS. */
    static List<String> splitLong(String text) {
        if (text.length() <= MAX_CHARS) {
            return List.of(text);
        }
        List<String> units = new ArrayList<>();
        for (String paragraph : PARAGRAPH_BREAK.split(text)) {
            if (paragraph.length() <= MAX_CHARS) {
                units.add(paragraph.trim());
                continue;
            }
            for (String line : paragraph.split("\n")) {
                for (int start = 0; start < line.length(); start += MAX_CHARS) {
                    units.add(line.substring(start, Math.min(line.length(), start + MAX_CHARS)).trim());
                }
            }
        }
        List<String> out = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        for (String unit : units) {
            if (unit.isEmpty()) {
                continue;
            }
            if (!current.isEmpty() && current.length() + unit.length() + 1 > MAX_CHARS) {
                out.add(current.toString());
                current.setLength(0);
            }
            if (!current.isEmpty()) {
                current.append('\n');
            }
            current.append(unit);
        }
        if (!current.isEmpty()) {
            out.add(current.toString());
        }
        return out;
    }
}
