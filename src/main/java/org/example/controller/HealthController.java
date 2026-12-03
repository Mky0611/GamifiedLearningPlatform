package org.example.controller;

import lombok.RequiredArgsConstructor;
import org.example.dto.ApiResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class HealthController {

    private final JdbcTemplate jdbcTemplate;

    @GetMapping("/health")
    public ApiResponse<Map<String, String>> health() {
        String dbState = "DOWN";
        try {
            Integer probe = jdbcTemplate.queryForObject("SELECT 1", Integer.class);
            if (probe != null && probe == 1) {
                dbState = "CONNECTED";
            }
        } catch (Exception ignored) {
            dbState = "DOWN";
        }
        Map<String, String> payload = new LinkedHashMap<>();
        payload.put("status", "UP");
        payload.put("database", dbState);
        return ApiResponse.<Map<String, String>>builder()
                .success(true)
                .message("Application is running")
                .data(payload)
                .build();
    }
}
