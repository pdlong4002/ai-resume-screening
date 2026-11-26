package com.screenly.ai.dto;

import java.util.List;

/**
 * N2 (G76): kết quả LLM viết lại các dòng mô tả trong CV. {@code index} trỏ về danh sách dòng gốc mà service đã đánh số,
 * nên LLM không thể sửa câu gốc; mọi bản viết lại còn phải qua guardrail ở service.
 */
public record CvRewriteDto(List<Item> rewrites) {

    public record Item(Integer index, String rewritten) {
    }
}
