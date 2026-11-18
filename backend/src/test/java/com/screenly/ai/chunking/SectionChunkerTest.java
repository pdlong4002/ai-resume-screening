package com.screenly.ai.chunking;

import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class SectionChunkerTest {

    private static String fixture(String name) throws IOException {
        try (InputStream in = SectionChunkerTest.class.getResourceAsStream("/chunking/" + name)) {
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        }
    }

    private static List<String> sections(List<TextChunk> chunks) {
        return chunks.stream().map(TextChunk::section).toList();
    }

    @Test
    void vietnameseResume_splitsByHeadings_withOrWithoutDiacriticsAndColon() throws IOException {
        List<TextChunk> chunks = SectionChunker.chunkResume(fixture("resume-vi.txt"));

        assertEquals(List.of("HEADER", "SUMMARY", "EXPERIENCE", "PROJECTS", "SKILLS", "EDUCATION"), sections(chunks));
        assertTrue(chunks.get(2).text().contains("API thanh toán"));
        assertTrue(chunks.get(4).text().startsWith("Java, Spring Boot"));
        // tiêu đề không nằm trong nội dung chunk
        assertFalse(chunks.get(2).text().contains("KINH NGHIỆM LÀM VIỆC"));
    }

    @Test
    void englishResume_splitsByHeadings() throws IOException {
        List<TextChunk> chunks = SectionChunker.chunkResume(fixture("resume-en.txt"));

        assertEquals(List.of("HEADER", "SUMMARY", "EXPERIENCE", "SKILLS", "EDUCATION"), sections(chunks));
        assertTrue(chunks.getLast().text().contains("B.Sc. Computer Science"));
    }

    @Test
    void tooShortChunk_isMergedIntoNeighbour() throws IOException {
        // Tiêu đề JD "Backend Engineer (Java)" đứng trước mục đầu tiên quá ngắn nên được ghép vào mục đó
        List<TextChunk> chunks = SectionChunker.chunkJobDescription(fixture("jd-vi.txt"));

        assertEquals("RESPONSIBILITIES", chunks.getFirst().section());
        assertTrue(chunks.getFirst().text().startsWith("Backend Engineer (Java)"));
    }

    @Test
    void resumeWithoutHeadings_becomesBodyChunk() throws IOException {
        List<TextChunk> chunks = SectionChunker.chunkResume(fixture("resume-no-headings.txt"));

        assertEquals(1, chunks.size());
        assertEquals(SectionChunker.BODY, chunks.getFirst().section());
        assertTrue(chunks.getFirst().text().contains("PostgreSQL"));
    }

    @Test
    void jobDescription_usesJdHeadings() throws IOException {
        List<TextChunk> chunks = SectionChunker.chunkJobDescription(fixture("jd-vi.txt"));

        assertEquals(List.of("RESPONSIBILITIES", "REQUIREMENTS", "PREFERRED", "BENEFITS"), sections(chunks));
        assertTrue(chunks.get(1).text().contains("MySQL, Redis"));
    }

    @Test
    void longSection_isSplitUnderMaxChars_andIndexesAreSequential() {
        String paragraph = "Built payment services with Java and Spring Boot for many merchants. ".repeat(30);
        String text = "Experience\n" + paragraph + "\n\n" + paragraph + "\n\n" + paragraph;

        List<TextChunk> chunks = SectionChunker.chunkResume(text);

        assertTrue(chunks.size() >= 2, "chunks=" + chunks.size());
        for (int i = 0; i < chunks.size(); i++) {
            assertEquals(i, chunks.get(i).index());
            assertEquals("EXPERIENCE", chunks.get(i).section());
            assertTrue(chunks.get(i).text().length() <= SectionChunker.MAX_CHARS);
        }
    }

    @Test
    void singleHugeLine_isHardCut() {
        String text = "x".repeat(SectionChunker.MAX_CHARS * 2 + 10);

        List<TextChunk> chunks = SectionChunker.chunkResume(text);

        assertEquals(3, chunks.size());
        assertTrue(chunks.stream().allMatch(c -> c.text().length() <= SectionChunker.MAX_CHARS));
    }

    @Test
    void longLineIsNeverTreatedAsHeading() {
        String line = "Experience building distributed systems with Java, Spring Boot, Kafka and Redis";
        assertNull(SectionChunker.headingOf(line, Map.of("EXPERIENCE", List.of("experience"))));
    }

    @Test
    void blankText_returnsNoChunks() {
        assertTrue(SectionChunker.chunkResume("   \n\n ").isEmpty());
        assertTrue(SectionChunker.chunkResume(null).isEmpty());
    }
}
