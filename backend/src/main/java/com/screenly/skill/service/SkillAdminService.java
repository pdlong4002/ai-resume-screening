package com.screenly.skill.service;

import com.screenly.common.dto.PageResponse;
import com.screenly.skill.dto.request.SkillUpsertRequest;
import com.screenly.skill.dto.response.AdminSkillResponse;

/**
 * Quản lý từ điển skill cho ADMIN (N6a, G41) và hàng chờ duyệt skill "Unmapped" (N6b + A6b, G42).
 * Đổi từ điển chỉ ảnh hưởng các lần match sau; kết quả match đã lưu không tự tính lại.
 */
public interface SkillAdminService {

    /** @param unmappedOnly true = chỉ skill hệ thống tự tạo khi gặp tên lạ (hàng chờ duyệt) */
    PageResponse<AdminSkillResponse> search(String query, String category, boolean unmappedOnly, int page, int size);

    AdminSkillResponse create(SkillUpsertRequest request);

    AdminSkillResponse update(Long id, SkillUpsertRequest request);

    /** Chỉ xóa được skill không CV / JD nào dùng; skill đang dùng thì gộp vào skill khác. */
    void delete(Long id);

    AdminSkillResponse addAlias(Long skillId, String alias);

    AdminSkillResponse removeAlias(Long skillId, Long aliasId);

    /** Quan hệ "liên quan" (khớp một phần) được lưu cả hai chiều. */
    AdminSkillResponse addRelation(Long skillId, Long relatedSkillId);

    AdminSkillResponse removeRelation(Long skillId, Long relatedSkillId);

    /**
     * Gộp skill nguồn vào skill đích: CV/JD đang dùng nguồn chuyển sang đích (bỏ dòng trùng), alias của nguồn
     * chuyển sang đích, tên nguồn trở thành alias của đích, rồi xóa nguồn.
     */
    AdminSkillResponse merge(Long sourceId, Long targetId);
}
