package com.screenly.ai.client;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.screenly.ai.metrics.AiMetrics;
import com.screenly.ai.retry.LlmRetryExecutor;
import com.screenly.common.exception.AppException;
import com.screenly.common.exception.ErrorCode;
import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.client.ChatClient;

import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import java.util.function.Function;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * Test vòng "tự sửa JSON" của SpringAiLlmClient (A4) mà không gọi LLM thật:
 * lời gọi model được thay bằng một Function trả về các response định sẵn.
 */
class SpringAiLlmClientTest {

    record Person(String name, Integer age) {}

    private SpringAiLlmClient client(int repairAttempts) {
        ChatClient.Builder builder = mock(ChatClient.Builder.class);
        when(builder.build()).thenReturn(mock(ChatClient.class));
        return new SpringAiLlmClient(builder, new ObjectMapper(), mock(LlmRetryExecutor.class), AiMetrics.inMemory(), "prompt", repairAttempts, 0.0, 0.3);
    }

    /** Model giả: trả lần lượt các response, ghi lại các prompt nhận được. */
    private static Function<String, String> scriptedModel(List<String> prompts, String... responses) {
        Iterator<String> it = List.of(responses).iterator();
        return prompt -> {
            prompts.add(prompt);
            return it.next();
        };
    }

    @Test
    void validJson_ParsedWithoutRepair() {
        List<String> prompts = new ArrayList<>();

        Person p = client(1).extractJsonWithRepair("BASE", Person.class,
                scriptedModel(prompts, "{\"name\":\"An\",\"age\":30}"));

        assertThat(p).isEqualTo(new Person("An", 30));
        assertThat(prompts).containsExactly("BASE");
    }

    @Test
    void markdownFencedJson_IsAccepted() {
        Person p = client(0).extractJsonWithRepair("BASE", Person.class,
                scriptedModel(new ArrayList<>(), "```json\n{\"name\":\"Binh\",\"age\":25}\n```"));

        assertThat(p).isEqualTo(new Person("Binh", 25));
    }

    @Test
    void invalidJson_ThenRepaired_ReturnsResult_AndSecondPromptContainsFeedback() {
        List<String> prompts = new ArrayList<>();

        Person p = client(1).extractJsonWithRepair("BASE", Person.class,
                scriptedModel(prompts, "{\"name\":\"An\",\"age\":", "{\"name\":\"An\",\"age\":30}"));

        assertThat(p).isEqualTo(new Person("An", 30));
        assertThat(prompts).hasSize(2);
        assertThat(prompts.get(1))
                .startsWith("BASE")
                .contains("YOUR PREVIOUS REPLY WAS REJECTED")
                .contains("{\"name\":\"An\",\"age\":");
    }

    @Test
    void stillInvalidAfterRepairs_ThrowsAppException_WithoutLeakingContent() {
        List<String> prompts = new ArrayList<>();

        assertThatThrownBy(() -> client(1).extractJsonWithRepair("BASE", Person.class,
                scriptedModel(prompts, "SECRET_CV_TEXT not json", "SECRET_CV_TEXT still not json")))
                .isInstanceOf(AppException.class)
                .satisfies(ex -> {
                    assertThat(((AppException) ex).getErrorCode()).isEqualTo(ErrorCode.AI_PROCESSING_ERROR);
                    assertThat(ex.getMessage()).doesNotContain("SECRET_CV_TEXT");
                });
        assertThat(prompts).hasSize(2);
    }

    @Test
    void emptyResponse_IsTreatedAsInvalid() {
        assertThatThrownBy(() -> client(0).extractJsonWithRepair("BASE", Person.class,
                scriptedModel(new ArrayList<>(), "  ")))
                .isInstanceOf(AppException.class)
                .hasMessageContaining("empty response");
    }
}
