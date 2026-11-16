package com.screenly.skill.service;

import com.screenly.skill.service.SkillFuzzyMatcher.Entry;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

/** Fuzzy match tên skill (G40): khớp lỗi chính tả, nhưng không được gán nhầm skill khác. */
class SkillFuzzyMatcherTest {

    private static final List<Entry> DICTIONARY = List.of(
            new Entry("PostgreSQL", 1L),
            new Entry("postgres", 1L),
            new Entry("Kubernetes", 2L),
            new Entry("Spring Boot", 3L),
            new Entry("Go", 4L),
            new Entry("Java", 5L),
            new Entry("JavaScript", 6L),
            new Entry("React", 7L),
            new Entry("Redux", 8L),
            new Entry("Vue.js", 9L),
            new Entry("Docker", 10L));

    private static Optional<Long> match(String raw) {
        return SkillFuzzyMatcher.findBestMatch(raw, DICTIONARY);
    }

    @Test
    void typosAreMatched() {
        assertThat(match("Postgress")).contains(1L);
        assertThat(match("Kubernets")).contains(2L);
        assertThat(match("Kuberntes")).contains(2L);
        assertThat(match("Dockerr")).contains(10L);
    }

    @Test
    void separatorsAndCaseAreIgnored() {
        assertThat(match("spring-boot")).contains(3L);
        assertThat(match("SPRING_BOOT")).contains(3L);
        assertThat(match("VueJS")).contains(9L);
    }

    @Test
    void shortNamesRequireExactMatch() {
        assertThat(match("go")).contains(4L);
        assertThat(match("Git")).isEmpty();   // khoảng cách 2 với "Go", nhưng là skill khác
        assertThat(match("Jav")).isEmpty();
        assertThat(match("Jave")).isEmpty();  // tên ngắn: sai 1 ký tự cũng không đoán
    }

    @Test
    void differentSkillsAreNotConfused() {
        assertThat(match("Javascrip")).contains(6L);  // gần JavaScript, không phải Java
        assertThat(match("Reduxx")).contains(8L);
        assertThat(match("Reduks")).isEmpty();  // cách "Redux" 2 ký tự: quá xa với tên 6 ký tự
        assertThat(match("Angular")).isEmpty();
        assertThat(match("Rust")).isEmpty();
    }

    @Test
    void ambiguousBestMatchIsRejected() {
        List<Entry> dictionary = List.of(new Entry("Clojure", 1L), new Entry("Closure", 2L));

        assertThat(SkillFuzzyMatcher.findBestMatch("Clojjure", dictionary)).contains(1L);
        assertThat(SkillFuzzyMatcher.findBestMatch("Clozure", dictionary)).isEmpty();
    }

    @Test
    void blankInputOrEmptyDictionary() {
        assertThat(match("  ")).isEmpty();
        assertThat(SkillFuzzyMatcher.findBestMatch("Docker", List.of())).isEmpty();
    }
}
