package com.screenly.support;

import com.screenly.ScreenlyApplication;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.mysql.MySQLContainer;
import org.testcontainers.utility.DockerImageName;

/**
 * F11 (G38): nền cho integration test chạy trên MySQL 8.4 + Redis Stack thật (Testcontainers).
 * <ul>
 *   <li>Profile {@code test} + {@code it}: {@code it} bật lại Flyway, {@code ddl-auto: validate} và Redis
 *       (profile {@code test} tắt cả ba).</li>
 *   <li>Container khởi động một lần cho cả JVM (lazy, trong {@link #containerProperties}) để mọi lớp con
 *       dùng chung một Spring context đã cache. Ryuk dọn container khi JVM thoát.</li>
 *   <li>Máy không có Docker: {@code disabledWithoutDocker} bỏ qua test thay vì báo lỗi.</li>
 *   <li>Host/port Redis đặt qua {@code spring.data.redis.*} vì {@code VectorStoreConfig} đọc thẳng các property
 *       này; nếu không, test sẽ ghi vào Redis dev ở 6379 (hoặc lặng lẽ fallback về SimpleVectorStore).</li>
 * </ul>
 */
@SpringBootTest(classes = ScreenlyApplication.class)
@ActiveProfiles({"test", "it"})
@Testcontainers(disabledWithoutDocker = true)
public abstract class ContainersIntegrationTest {

    private static MySQLContainer mysql;
    private static GenericContainer<?> redis;

    @DynamicPropertySource
    static void containerProperties(DynamicPropertyRegistry registry) {
        startContainers();
        registry.add("spring.datasource.url", mysql::getJdbcUrl);
        registry.add("spring.datasource.username", mysql::getUsername);
        registry.add("spring.datasource.password", mysql::getPassword);
        registry.add("spring.datasource.driver-class-name", () -> "com.mysql.cj.jdbc.Driver");
        registry.add("spring.data.redis.host", redis::getHost);
        registry.add("spring.data.redis.port", () -> redis.getMappedPort(6379));
    }

    private static synchronized void startContainers() {
        if (mysql == null) {
            // Spec nhắm MySQL 8.4 (máy dev dùng 9.0)
            mysql = new MySQLContainer(DockerImageName.parse("mysql:8.4"))
                    .withDatabaseName("screenly_db");
            mysql.start();
        }
        if (redis == null) {
            // Cần module RediSearch cho RedisVectorStore nên dùng redis-stack-server, không dùng redis thường
            redis = new GenericContainer<>(DockerImageName.parse("redis/redis-stack-server:7.4.0-v3"))
                    .withExposedPorts(6379);
            redis.start();
        }
    }
}
