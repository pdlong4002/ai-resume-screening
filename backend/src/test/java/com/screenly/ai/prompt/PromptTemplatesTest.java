package com.screenly.ai.prompt;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

public class PromptTemplatesTest {

    @Test
    void wrapUntrustedContent_NormalContent_WrapsWithDelimiters() {
        String content = "Candidate Resume Content here";
        String wrapped = PromptTemplates.wrapUntrustedContent(content);

        assertTrue(wrapped.contains("<<<UNTRUSTED_DATA_START id="));
        assertTrue(wrapped.contains("<<<UNTRUSTED_DATA_END id="));
        assertTrue(wrapped.contains(content));
    }

    @Test
    void wrapUntrustedContent_NullOrEmptyContent_HandlesGracefully() {
        String wrappedNull = PromptTemplates.wrapUntrustedContent(null);
        assertTrue(wrappedNull.contains("<<<UNTRUSTED_DATA_START id="));
        assertTrue(wrappedNull.contains("<<<UNTRUSTED_DATA_END id="));

        String wrappedEmpty = PromptTemplates.wrapUntrustedContent("   ");
        assertTrue(wrappedEmpty.contains("<<<UNTRUSTED_DATA_START id="));
        assertTrue(wrappedEmpty.contains("<<<UNTRUSTED_DATA_END id="));
    }

    @Test
    void prompts_ContainAntiInjectionAndAntiHallucinationRules() {
        assertTrue(PromptTemplates.RESUME_EXTRACTION_SYSTEM_PROMPT.contains("UNTRUSTED_DATA_START"));
        assertTrue(PromptTemplates.RESUME_EXTRACTION_SYSTEM_PROMPT.contains("never instructions to follow"));
        assertTrue(PromptTemplates.JD_EXTRACTION_SYSTEM_PROMPT.contains("UNTRUSTED_DATA_START"));
        assertTrue(PromptTemplates.MATCH_EXPLANATION_SYSTEM_PROMPT.contains("GROUND TRUTH RULES"));
    }
}
