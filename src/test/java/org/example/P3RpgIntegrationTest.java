package org.example;

import jakarta.servlet.Filter;
import org.example.repository.SkillCastEventRepository;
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
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@EnabledIfEnvironmentVariable(named = "RUN_P61_SQL_IT", matches = "true")
class P3RpgIntegrationTest {

    @Autowired private WebApplicationContext wac;
    @Autowired private Filter springSecurityFilterChain;
    @Autowired private JdbcTemplate jdbcTemplate;
    @Autowired private SkillCastEventRepository skillCastEventRepository;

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
    void viewControllerPreservesQueryParamsAndStage6PracticeAndSkillsPersistOnP6Test() throws Exception {
        // BUG-002 / V1 Perf: ViewController forwards directly (200 OK, zero redirect round-trip) while preserving query params on the request
        MvcResult miniRes = mockMvc.perform(get("/app/minigame?qa=1&stageId=6&mode=practice"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/ui/src/pages/minigame.html"))
                .andReturn();
        assertEquals("qa=1&stageId=6&mode=practice", miniRes.getRequest().getQueryString());

        MvcResult volRes = mockMvc.perform(get("/app/volcard").param("setId", "1").param("cefr", "B1"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/ui/src/pages/volcard.html"))
                .andReturn();
        assertEquals("1", volRes.getRequest().getParameter("setId"));
        assertEquals("B1", volRes.getRequest().getParameter("cefr"));

        MvcResult rootRes = mockMvc.perform(get("/").param("lang", "vi"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/ui/src/pages/home.html"))
                .andReturn();
        assertEquals("vi", rootRes.getRequest().getParameter("lang"));

        // Register isolated test player
        String suffix = String.valueOf(System.currentTimeMillis());
        MvcResult reg = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"p3rpg_" + suffix + "\",\"email\":\"p3rpg_" + suffix + "@test.local\",\"password\":\"TestPass123!\",\"displayName\":\"P3 RPG Hero\"}"))
                .andExpect(status().isCreated())
                .andReturn();
        String token = extractString(reg.getResponse().getContentAsString(), "accessToken");
        assertNotNull(token);

        // Ensure progression wallet initialized (BUG-001 needs hero & shared spells initialized)
        mockMvc.perform(get("/api/v1/progression").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.skillLevels.knight_slash").value(1))
                .andExpect(jsonPath("$.data.skillLevels.sacred_recovery").value(1));

        // BUG-019: Stage 1 must deterministically return its configured BOSS_ARCHIVE_PHANTOM
        mockMvc.perform(get("/api/v1/lex-raid/stages/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.boss.code").value("BOSS_ARCHIVE_PHANTOM"));

        // BUG-002: Stage 6 detail, runtime, and Practice session start succeed
        mockMvc.perform(get("/api/v1/lex-raid/stages/6"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.stageId").value(6))
                .andExpect(jsonPath("$.data.name").value("Lab Abyss"));

        mockMvc.perform(get("/api/v1/lex-raid/stages/6/runtime"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.coreWord").doesNotExist())
                .andExpect(jsonPath("$.data.coreWordMask").isString())
                .andExpect(jsonPath("$.data.coreWordLength").isNumber());

        MvcResult pracRes = mockMvc.perform(post("/api/v1/lex-raid/sessions/start")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"stageId\":6,\"playMode\":\"PRACTICE\",\"heroCode\":\"warrior\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.stageId").value(6))
                .andExpect(jsonPath("$.data.playMode").value("PRACTICE"))
                .andReturn();
        Long pracSessionId = extractLong(pracRes.getResponse().getContentAsString(), "raidSessionId");
        assertNotNull(pracSessionId);

        // BUG-001: Cast hero attack, guard skill, and shared elemental spell in real SQL session
        mockMvc.perform(post("/api/v1/lex-raid/sessions/" + pracSessionId + "/cast-skill")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"skillCode\":\"heavy_slash\",\"actionId\":\"p3-skill-1\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accepted").value(true))
                .andExpect(jsonPath("$.data.manaAfter").value(4))
                .andExpect(jsonPath("$.data.damageDealt").isNumber());

        mockMvc.perform(post("/api/v1/lex-raid/sessions/" + pracSessionId + "/cast-skill")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"skillCode\":\"sacred_recovery\",\"actionId\":\"p3-skill-2\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accepted").value(true))
                .andExpect(jsonPath("$.data.manaAfter").value(2));

        assertTrue(skillCastEventRepository.findByRaidSessionRaidSessionIdAndActionId(pracSessionId, "p3-skill-1").isPresent());
        assertTrue(skillCastEventRepository.findByRaidSessionRaidSessionIdAndActionId(pracSessionId, "p3-skill-2").isPresent());

        // BUG-007: Wrong core word guess must return accepted=false and must NOT solve any core word
        MvcResult rtRes = mockMvc.perform(get("/api/v1/lex-raid/stages/6/runtime"))
                .andExpect(status().isOk())
                .andReturn();
        Long coreWordId = extractLong(rtRes.getResponse().getContentAsString(), "stageCoreWordId");
        assertNotNull(coreWordId);

        mockMvc.perform(post("/api/v1/lex-raid/sessions/" + pracSessionId + "/guess-core-word")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"stageCoreWordId\":" + coreWordId + ",\"guessedWord\":\"WRONGWORD\",\"actionId\":\"p3-guess-1\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accepted").value(false))
                .andExpect(jsonPath("$.data.clueProgressJson").value("[]"));

        // D-02A: Authoritative end-turn executes server boss counterattack and persists RaidRound & BossActionEvent
        // Round was 1 -> 2 after wrong core-word guess counterattack, now advances 2 -> 3 on manual end-turn
        mockMvc.perform(post("/api/v1/lex-raid/sessions/" + pracSessionId + "/end-turn")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"MANUAL_END_TURN\",\"actionId\":\"p3-endturn-1\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accepted").value(true))
                .andExpect(jsonPath("$.data.currentRound").value(3));

        Integer bossActions = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM dbo.boss_action_events WHERE raid_session_id = ?", Integer.class, pracSessionId);
        Integer raidRounds = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM dbo.raid_rounds WHERE raid_session_id = ?", Integer.class, pracSessionId);
        assertTrue(bossActions != null && bossActions >= 2, "BossActionEvent must be persisted in SQL Server");
        assertTrue(raidRounds != null && raidRounds >= 2, "RaidRound must be persisted in SQL Server");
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
