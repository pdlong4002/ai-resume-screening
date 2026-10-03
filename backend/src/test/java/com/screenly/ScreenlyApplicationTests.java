package com.screenly;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest(classes = ScreenlyApplication.class)
@ActiveProfiles("test")
class ScreenlyApplicationTests {

    @Test
    void contextLoads() {
    }
}
