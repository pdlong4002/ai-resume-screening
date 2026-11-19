package com.screenly.support;

import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.MigrationInfo;
import org.flywaydb.core.api.MigrationState;
import org.junit.jupiter.api.Test;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.redis.RedisVectorStore;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.connection.RedisConnection;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.Arrays;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * F11a (G38): mọi migration Flyway chạy được trên MySQL 8.4 thật, và entity khớp schema
 * ({@code ddl-auto: validate}: context nạp được nghĩa là Hibernate đã kiểm tra xong).
 */
class FlywayMigrationIntegrationTest extends ContainersIntegrationTest {

    @Autowired
    private Flyway flyway;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private VectorStore vectorStore;

    @Autowired
    private RedisConnectionFactory redisConnectionFactory;

    @Test
    void allMigrationsApplySuccessfullyAndNothingIsPending() {
        List<MigrationInfo> applied = Arrays.asList(flyway.info().applied());

        assertThat(flyway.info().pending()).isEmpty();
        assertThat(applied).isNotEmpty();
        assertThat(applied).allSatisfy(m -> assertThat(m.getState()).isEqualTo(MigrationState.SUCCESS));
        // V1..V10 tại thời điểm viết test; migration mới chỉ làm số này tăng
        assertThat(applied).hasSizeGreaterThanOrEqualTo(10);
        assertThat(flyway.info().current().getVersion().getVersion()).isEqualTo(
                String.valueOf(applied.stream()
                        .mapToInt(m -> Integer.parseInt(m.getVersion().getVersion()))
                        .max()
                        .orElseThrow()));
    }

    @Test
    void seedMigrationLoadsSkillDictionary() {
        Integer skills = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM skills", Integer.class);
        Integer aliases = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM skill_aliases", Integer.class);

        assertThat(skills).isPositive();
        assertThat(aliases).isPositive();
    }

    @Test
    void matchResultsHaveUniqueKeyOnResumeJdAndFormulaVersion() {
        List<String> columns = jdbcTemplate.queryForList("""
                SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.STATISTICS
                WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'match_results'
                  AND INDEX_NAME = 'uq_resume_jd_formula' AND NON_UNIQUE = 0
                ORDER BY SEQ_IN_INDEX
                """, String.class);

        assertThat(columns).containsExactly("resume_id", "jd_id", "formula_version");
    }

    @Test
    void redisStackIsWiredForVectorStoreAndCache() {
        // Không fallback về SimpleVectorStore: Redis Stack trong container phải kết nối được
        assertThat(vectorStore).isInstanceOf(RedisVectorStore.class);
        try (RedisConnection connection = redisConnectionFactory.getConnection()) {
            assertThat(connection.ping()).isEqualTo("PONG");
        }
    }
}
