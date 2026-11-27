package com.screenly.matching.dto.response;

import java.util.List;

/**
 * N2 (G76): gợi ý viết lại CV theo một JD. {@code suggestions} là các dòng đã qua guardrail (có thể rỗng khi AI lỗi hoặc
 * mọi bản viết lại bị loại); {@code missingSkills} do engine tính, chỉ để nhắc "nếu bạn thật sự có thì hãy ghi vào".
 */
// saved = true khi trả lại bản đã lưu từ lần trước (N23), không gọi AI
public record CvRewriteResponse(List<Suggestion> suggestions, List<String> missingSkills, boolean saved) {

    /** section = EXPERIENCE | PROJECT; source = "Chức danh @ Công ty" hoặc tên dự án. */
    public record Suggestion(String section, String source, String original, String rewritten) {
    }
}
