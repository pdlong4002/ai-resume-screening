package com.screenly.skill.service;

import java.util.Collection;
import java.util.Locale;
import java.util.Optional;

/**
 * So khớp gần đúng tên skill với từ điển (A6a, G40), để lỗi chính tả như {@code Postgress},
 * {@code Kubernets}, {@code Spring-Boot} không thành một skill "Unmapped" mới.
 * <p>
 * Quy tắc (cố tình thận trọng: thà tạo skill mới còn hơn gán nhầm skill khác):
 * <ul>
 *   <li>So sánh trên dạng rút gọn: chữ thường, bỏ khoảng trắng và ký tự {@code . - _ /}.
 *       Dạng rút gọn trùng nhau thì khớp luôn ({@code Spring-Boot} = {@code Spring Boot}).</li>
 *   <li>Tên rút gọn &le; 4 ký tự (Go, C#, Vue, Java…): chỉ chấp nhận trùng chính xác, vì sai 1 ký tự đã là skill khác.</li>
 *   <li>5–8 ký tự: cho phép khoảng cách Levenshtein &le; 1. Trên 8 ký tự: &le; 2.</li>
 *   <li>Nếu có từ hai skill khác nhau cùng khoảng cách tốt nhất thì không đoán.</li>
 * </ul>
 */
public final class SkillFuzzyMatcher {

    /** Một tên trong từ điển (tên chuẩn hoặc alias) trỏ tới một skill. */
    public record Entry(String name, Long skillId) {}

    private SkillFuzzyMatcher() {
    }

    public static Optional<Long> findBestMatch(String rawSkill, Collection<Entry> dictionary) {
        String target = compact(rawSkill);
        if (target.isEmpty() || dictionary == null || dictionary.isEmpty()) {
            return Optional.empty();
        }

        int maxDistance = maxDistanceFor(target.length());
        Long bestSkillId = null;
        int bestDistance = Integer.MAX_VALUE;
        boolean ambiguous = false;

        for (Entry entry : dictionary) {
            String candidate = compact(entry.name());
            if (candidate.isEmpty()) {
                continue;
            }
            int distance = candidate.equals(target) ? 0
                    : maxDistance == 0 ? Integer.MAX_VALUE
                    : boundedLevenshtein(target, candidate, maxDistance);
            if (distance > maxDistance) {
                continue;
            }
            if (distance < bestDistance) {
                bestDistance = distance;
                bestSkillId = entry.skillId();
                ambiguous = false;
            } else if (distance == bestDistance && !entry.skillId().equals(bestSkillId)) {
                ambiguous = true;
            }
        }
        return (bestSkillId == null || ambiguous) ? Optional.empty() : Optional.of(bestSkillId);
    }

    static String compact(String value) {
        if (value == null) {
            return "";
        }
        return value.trim().toLowerCase(Locale.ROOT).replaceAll("[\\s._\\-/]+", "");
    }

    static int maxDistanceFor(int length) {
        if (length <= 4) {
            return 0;
        }
        return length <= 8 ? 1 : 2;
    }

    /** Levenshtein, dừng sớm khi chắc chắn vượt {@code limit} (trả về limit + 1). */
    static int boundedLevenshtein(String a, String b, int limit) {
        if (Math.abs(a.length() - b.length()) > limit) {
            return limit + 1;
        }
        int[] previous = new int[b.length() + 1];
        int[] current = new int[b.length() + 1];
        for (int j = 0; j <= b.length(); j++) {
            previous[j] = j;
        }
        for (int i = 1; i <= a.length(); i++) {
            current[0] = i;
            int rowMin = current[0];
            for (int j = 1; j <= b.length(); j++) {
                int cost = a.charAt(i - 1) == b.charAt(j - 1) ? 0 : 1;
                current[j] = Math.min(Math.min(current[j - 1] + 1, previous[j] + 1), previous[j - 1] + cost);
                rowMin = Math.min(rowMin, current[j]);
            }
            if (rowMin > limit) {
                return limit + 1;
            }
            int[] swap = previous;
            previous = current;
            current = swap;
        }
        return previous[b.length()];
    }
}
