package com.screenly.eval;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

/** A1: kiểm phép tính của bộ đánh giá (chạy trong CI, không gọi AI). */
class EvalMathTest {

    @Test
    void spearman_PerfectReverseAndTies() {
        assertThat(AiEvaluationRunner.spearman(List.of(1.0, 2.0, 3.0), List.of(10.0, 20.0, 30.0))).isCloseTo(1.0, within(1e-9));
        assertThat(AiEvaluationRunner.spearman(List.of(1.0, 2.0, 3.0), List.of(3.0, 2.0, 1.0))).isCloseTo(-1.0, within(1e-9));
        // hạng trung bình cho giá trị bằng nhau
        assertThat(AiEvaluationRunner.ranks(List.of(5.0, 1.0, 5.0))).containsExactly(2.5, 1.0, 2.5);
        // một bên hằng số → 0 thay vì NaN
        assertThat(AiEvaluationRunner.spearman(List.of(1.0, 2.0), List.of(3.0, 3.0))).isZero();
    }

    @Test
    void jaccard() {
        assertThat(AiEvaluationRunner.jaccard(Set.of("a", "b"), Set.of("b", "c"))).isCloseTo(1.0 / 3, within(1e-9));
        assertThat(AiEvaluationRunner.jaccard(Set.of(), Set.of())).isEqualTo(1.0);
    }
}
