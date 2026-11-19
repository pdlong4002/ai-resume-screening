package com.screenly.skill.repository;

import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Page;
import com.screenly.skill.entity.Skill;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SkillRepository extends JpaRepository<Skill, Long> {

    Optional<Skill> findByCanonicalName(String canonicalName);

    Optional<Skill> findByCanonicalNameIgnoreCase(String canonicalName);

    List<Skill> findByCategory(String category);

    boolean existsByCanonicalNameIgnoreCase(String canonicalName);

    /** N6a: danh sách cho trang quản lý; {@code namePattern} dạng {@code %abc%} chữ thường, null = mọi tên. */
    @Query("""
            SELECT s FROM Skill s
            WHERE (:namePattern IS NULL OR LOWER(s.canonicalName) LIKE :namePattern)
              AND (:category IS NULL OR s.category = :category)
            ORDER BY s.canonicalName
            """)
    Page<Skill> searchForAdmin(@Param("namePattern") String namePattern, @Param("category") String category, Pageable pageable);

    @Query(value = "SELECT COUNT(*) FROM resume_skills WHERE skill_id = :skillId", nativeQuery = true)
    long countResumeUsages(@Param("skillId") Long skillId);

    @Query(value = "SELECT COUNT(*) FROM jd_skills WHERE skill_id = :skillId", nativeQuery = true)
    long countJdUsages(@Param("skillId") Long skillId);

    // ===== N6b: gộp skill nguồn vào skill đích (chạy trong một transaction, theo thứ tự) =====

    /** CV đã có cả hai skill: bỏ dòng của skill nguồn để không trùng khóa chính. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query(value = """
            DELETE FROM resume_skills WHERE skill_id = :source
              AND resume_id IN (SELECT t.resume_id FROM (SELECT resume_id FROM resume_skills WHERE skill_id = :target) t)
            """, nativeQuery = true)
    void dropResumeDuplicates(@Param("source") Long source, @Param("target") Long target);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query(value = "UPDATE resume_skills SET skill_id = :target WHERE skill_id = :source", nativeQuery = true)
    void moveResumeSkills(@Param("source") Long source, @Param("target") Long target);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query(value = """
            DELETE FROM jd_skills WHERE skill_id = :source
              AND jd_id IN (SELECT t.jd_id FROM (SELECT jd_id FROM jd_skills WHERE skill_id = :target) t)
            """, nativeQuery = true)
    void dropJdDuplicates(@Param("source") Long source, @Param("target") Long target);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query(value = "UPDATE jd_skills SET skill_id = :target WHERE skill_id = :source", nativeQuery = true)
    void moveJdSkills(@Param("source") Long source, @Param("target") Long target);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query(value = "UPDATE skill_aliases SET skill_id = :target WHERE skill_id = :source", nativeQuery = true)
    void moveAliases(@Param("source") Long source, @Param("target") Long target);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query(value = "DELETE FROM skill_relations WHERE skill_id = :skillId OR related_skill_id = :skillId", nativeQuery = true)
    void deleteRelationsOf(@Param("skillId") Long skillId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query(value = "DELETE FROM skills WHERE id = :skillId", nativeQuery = true)
    void deleteSkillRow(@Param("skillId") Long skillId);
}
