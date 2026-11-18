package com.screenly.ai.chunking;

/**
 * Một đoạn văn bản của CV/JD sau khi chia theo section (A5a, G13).
 *
 * @param section tên section chuẩn hóa (ví dụ {@code EXPERIENCE}, {@code REQUIREMENTS}); {@code HEADER} là phần
 *                trước tiêu đề đầu tiên, {@code BODY} khi văn bản không có tiêu đề nào
 * @param index   thứ tự của chunk trong tài liệu, bắt đầu từ 0
 * @param text    nội dung chunk (đã trim)
 */
public record TextChunk(String section, int index, String text) {
}
