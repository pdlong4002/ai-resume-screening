package com.screenly.matching.service;

import com.screenly.matching.dto.response.SimulationResponse;

import java.util.List;

/**
 * What-If Simulator và claim skill (N1). Chỉ dùng ScoringEngine, không gọi LLM.
 */
public interface MatchSimulationService {

    /**
     * Tính điểm nếu ứng viên có thêm các skill {@code skills} (tên lấy từ JD), kèm mức tăng điểm của từng skill còn thiếu.
     * Không đổi dữ liệu nào.
     */
    SimulationResponse simulate(Long matchId, List<String> skills);

    /**
     * Ghi đè danh sách skill ứng viên tự xác nhận là có. Điểm chính thức không đổi; chỉ lưu
     * "điểm nếu tính skill đã xác nhận". Chỉ chủ sở hữu CV hoặc ADMIN.
     */
    SimulationResponse updateClaimedSkills(Long matchId, List<String> skills);
}
