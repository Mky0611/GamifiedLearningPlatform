package org.example;

import jakarta.servlet.Filter;
import org.example.entity.User;
import org.example.repository.RevokedJwtTokenRepository;
import org.example.repository.UserRepository;
import org.example.security.JwtTokenService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@EnabledIfEnvironmentVariable(named = "RUN_P61_SQL_IT", matches = "true")
class P3SecurityIntegrationTest {

    @Autowired private WebApplicationContext wac;
    @Autowired private Filter springSecurityFilterChain;
    @Autowired private JdbcTemplate jdbcTemplate;
    @Autowired private UserRepository userRepository;
    @Autowired private RevokedJwtTokenRepository revokedJwtTokenRepository;
    @Autowired private JwtTokenService jwtTokenService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        String connectedDb = jdbcTemplate.queryForObject("SELECT DB_NAME()", String.class);
        assertEquals("GamifiedLearningPlatform_P6_Test", connectedDb,
                "ABORT: Integration test must ONLY execute against GamifiedLearningPlatform_P6_Test");
        mockMvc = MockMvcBuilders.webAppContextSetup(wac)
                .addFilters(springSecurityFilterChain)
                .build();
    }

    @Test
    void logoutRevokesTokenPersistentlyInSqlServerAndBlocksReplay() throws Exception {
        String suffix = String.valueOf(System.currentTimeMillis());
        String username = "p3sec_out_" + suffix;

        MvcResult regRes = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"email\":\"" + username + "@test.local\",\"password\":\"TestPass123!\",\"displayName\":\"P3 Sec Hero\"}"))
                .andExpect(status().isCreated())
                .andReturn();

        String body = regRes.getResponse().getContentAsString();
        Long userId = extractLong(body, "userId");
        String token1 = extractString(body, "accessToken");
        assertNotNull(userId);
        assertNotNull(token1);

        String jti1 = jwtTokenService.parseTokenDetails(token1).jti();
        assertNotNull(jti1);
        assertFalse(revokedJwtTokenRepository.existsById(jti1));

        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + token1))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/progression").header("Authorization", "Bearer " + token1))
                .andExpect(status().isOk());

        // Logout with Bearer token -> persists jti in SQL Server
        mockMvc.perform(post("/api/v1/auth/logout").header("Authorization", "Bearer " + token1))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        assertTrue(revokedJwtTokenRepository.existsById(jti1),
                "jti must be persisted in dbo.revoked_jwt_tokens after logout");
        Integer sqlCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM dbo.revoked_jwt_tokens WHERE jti = ?", Integer.class, jti1);
        assertEquals(1, sqlCount);

        // Replaying logged-out token must fail 401 across all endpoints (even repeated logout)
        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + token1))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/progression").header("Authorization", "Bearer " + token1))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/account/profile").header("Authorization", "Bearer " + token1))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/v1/auth/logout").header("Authorization", "Bearer " + token1))
                .andExpect(status().isUnauthorized());

        // Re-login issues a brand new jti and works, while old token remains dead (401)
        MvcResult loginRes = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"usernameOrEmail\":\"" + username + "\",\"password\":\"TestPass123!\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String token2 = extractString(loginRes.getResponse().getContentAsString(), "accessToken");
        assertNotNull(token2);
        assertNotEquals(jti1, jwtTokenService.parseTokenDetails(token2).jti());

        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + token2))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + token1))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void bannedAndNonActiveAccountsBlockedOnLoginAndMidSessionJwtRequests() throws Exception {
        String suffix = String.valueOf(System.currentTimeMillis());
        String username = "p3sec_ban_" + suffix;

        MvcResult regRes = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"email\":\"" + username + "@test.local\",\"password\":\"TestPass123!\",\"displayName\":\"P3 Ban Hero\"}"))
                .andExpect(status().isCreated())
                .andReturn();

        Long userId = extractLong(regRes.getResponse().getContentAsString(), "userId");
        String token = extractString(regRes.getResponse().getContentAsString(), "accessToken");
        assertNotNull(userId);
        assertNotNull(token);

        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        // Transition active user to BANNED mid-session
        User user = userRepository.findById(userId).orElseThrow();
        user.setStatus("BANNED");
        userRepository.saveAndFlush(user);

        // Existing valid JWT must now fail (403 ACCOUNT_INACTIVE) on protected endpoints
        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.errorCode").value("ACCOUNT_INACTIVE"));
        mockMvc.perform(get("/api/v1/progression").header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.errorCode").value("ACCOUNT_INACTIVE"));
        mockMvc.perform(post("/api/v1/quiz/sessions/start")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"questionSetId\":1}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.errorCode").value("ACCOUNT_INACTIVE"));

        // BANNED user login must fail with 403 and NO accessToken
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"usernameOrEmail\":\"" + username + "\",\"password\":\"TestPass123!\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.data").doesNotExist());

        // Restore ACTIVE status -> login works cleanly again
        user.setStatus("ACTIVE");
        userRepository.saveAndFlush(user);
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"usernameOrEmail\":\"" + username + "\",\"password\":\"TestPass123!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accessToken").isString());
    }

    private static String extractString(String json, String key) {
        Matcher m = Pattern.compile("\"" + key + "\"\\s*:\\s*\"([^\"]*)\"").matcher(json);
        return m.find() ? m.group(1) : null;
    }

    private static Long extractLong(String json, String key) {
        Matcher m = Pattern.compile("\"" + key + "\"\\s*:\\s*(\\d+)").matcher(json);
        return m.find() ? Long.parseLong(m.group(1)) : null;
    }
}
