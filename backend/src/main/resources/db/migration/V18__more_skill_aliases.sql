-- A1 (2026-11-27): alias còn thiếu mà bộ đánh giá phát hiện (AI đọc đúng "Airflow", "LLMs", "RAG", "Firebase" nhưng từ điển
-- không gộp về tên chuẩn). Tra skill theo tên chuẩn (không cố định id); INSERT IGNORE để không lỗi nếu ADMIN đã thêm alias
-- trùng qua trang Từ điển skill.
INSERT IGNORE INTO skill_aliases (skill_id, alias)
SELECT s.id, a.alias
FROM skills s
JOIN (
    SELECT 'Apache Airflow' AS canonical, 'airflow' AS alias
    UNION ALL SELECT 'Apache Airflow', 'apache-airflow'
    UNION ALL SELECT 'Large Language Models', 'llm'
    UNION ALL SELECT 'Large Language Models', 'llms'
    UNION ALL SELECT 'Retrieval-Augmented Generation', 'rag'
    UNION ALL SELECT 'Retrieval-Augmented Generation', 'retrieval augmented generation'
    UNION ALL SELECT 'Firebase Realtime Database', 'firebase'
    UNION ALL SELECT 'Firebase Realtime Database', 'google firebase'
    UNION ALL SELECT 'Apache Kafka', 'kafka streams'
) a ON a.canonical = s.canonical_name;
