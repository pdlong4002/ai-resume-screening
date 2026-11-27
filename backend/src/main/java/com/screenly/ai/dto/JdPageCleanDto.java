package com.screenly.ai.dto;

import java.util.List;

/** N21b: LLM chọn ra các dòng thuộc tin tuyển dụng chính trên trang (chép nguyên văn); service kiểm tra từng dòng. */
public record JdPageCleanDto(String title, List<String> lines) {
}
