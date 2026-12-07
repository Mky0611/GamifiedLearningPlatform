package org.example;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.junit.jupiter.api.Assertions.assertEquals;

@SpringBootTest
@EnabledIfEnvironmentVariable(named = "RUN_P61_SQL_IT", matches = "true")
class MainTests {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void contextLoadsOnSafeTestDatabase() {
        String connectedDb = jdbcTemplate.queryForObject("SELECT DB_NAME()", String.class);
        assertEquals("GamifiedLearningPlatform_P6_Test", connectedDb,
                "ABORT: MainTests must ONLY execute against GamifiedLearningPlatform_P6_Test");
    }
}
