package org.example;

import jakarta.servlet.Filter;
import org.example.dto.QuizQuestionDto;
import org.example.dto.QuizSessionDto;
import org.example.dto.QuizSubmitAnswerResultDto;
import org.example.entity.GameSession;
import org.example.entity.User;
import org.example.repository.GameSessionRepository;
import org.example.repository.QuizAttemptRepository;
import org.example.repository.RewardTransactionRepository;
import org.example.repository.UserRepository;
import org.example.service.QuizService;
import org.example.service.RpgProgressionService;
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

import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@EnabledIfEnvironmentVariable(named = "RUN_P61_SQL_IT", matches = "true")
class P2VolcardQuizIntegrationTest {

    @Autowired private WebApplicationContext wac;
    @Autowired private Filter springSecurityFilterChain;
    @Autowired private JdbcTemplate jdbcTemplate;
    @Autowired private QuizService quizService;
    @Autowired private RpgProgressionService rpgProgressionService;
    @Autowired private GameSessionRepository gameSessionRepository;
    @Autowired private QuizAttemptRepository quizAttemptRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private RewardTransactionRepository rewardTransactionRepository;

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
    void volcardReadQuizFullCompletionXpAndOwnershipOnP6Test() throws Exception {
        // 1. Volcard read APIs & P4 cleaned staging content checks on P6_Test
        MvcResult topicsRes = mockMvc.perform(get("/api/v1/volcard/topics"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data[0].topicId").isNumber())
                .andReturn();
        assertFalse(topicsRes.getResponse().getContentAsString().contains("JP_BASIC"),
                "Inactive JP_BASIC topic must not be returned");

        MvcResult stagesRes = mockMvc.perform(get("/api/v1/lex-raid/stages"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(6))
                .andExpect(jsonPath("$.data[0].boss.code").value("BOSS_ARCHIVE_PHANTOM"))
                .andReturn();
        assertFalse(stagesRes.getResponse().getContentAsString().contains("STAGE_TEST_"),
                "Archived STAGE_TEST rows must not be returned");

        MvcResult qSetsRes = mockMvc.perform(get("/api/v1/quiz/sets"))
                .andExpect(status().isOk())
                .andReturn();
        assertFalse(qSetsRes.getResponse().getContentAsString().contains("Basic quiz questions for testing."),
                "Stub quiz description should be replaced");

        // BUG-016: Public routes and SEO files (forwarded directly without 302 redirect round-trip)
        mockMvc.perform(get("/robots.txt")).andExpect(status().isOk());
        mockMvc.perform(get("/sitemap.xml")).andExpect(status().isOk());
        mockMvc.perform(get("/404.html")).andExpect(status().isOk());
        mockMvc.perform(get("/app/typography"))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/ui/src/pages/typography-specimen.html"));

        // BUG-015: DisplayName >40 chars or with < > must be rejected (400)
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"badname_" + System.currentTimeMillis() + "\",\"email\":\"bad@test.local\",\"password\":\"TestPass123!\",\"displayName\":\"QA <script>alert(1)</script>\"}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/v1/volcard/topics/4/sets"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data[0].vocabularySetId").isNumber());

        MvcResult cardRes = mockMvc.perform(get("/api/v1/volcard/sets/1/cards?offset=0&limit=10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.cards[0].wordId").isNumber())
                .andReturn();
        Long firstWordId = extractLong(cardRes.getResponse().getContentAsString(), "wordId");
        assertNotNull(firstWordId);

        // 2. Register two isolated test players in P6_Test
        String suffix = String.valueOf(System.currentTimeMillis());
        MvcResult regA = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"p2u1_" + suffix + "\",\"email\":\"p2u1_" + suffix + "@test.local\",\"password\":\"TestPass123!\",\"displayName\":\"P2 Hero\"}"))
                .andExpect(status().isCreated()).andReturn();
        MvcResult regB = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"p2u2_" + suffix + "\",\"email\":\"p2u2_" + suffix + "@test.local\",\"password\":\"TestPass123!\",\"displayName\":\"P2 Rival\"}"))
                .andExpect(status().isCreated()).andReturn();

        Long userAId = extractLong(regA.getResponse().getContentAsString(), "userId");
        String tokenA = extractString(regA.getResponse().getContentAsString(), "accessToken");
        String tokenB = extractString(regB.getResponse().getContentAsString(), "accessToken");
        assertNotNull(userAId);
        assertNotNull(tokenA);
        assertNotNull(tokenB);

        // 3. Quiz sets & protected start checks
        mockMvc.perform(get("/api/v1/quiz/sets"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].questionSetId").isNumber());

        mockMvc.perform(post("/api/v1/quiz/sessions/start")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"questionSetId\":1}"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/v1/quiz/sessions/start")
                        .header("Authorization", "Bearer " + tokenB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"userId\":" + userAId + ",\"questionSetId\":1}"))
                .andExpect(status().isForbidden());

        MvcResult startRes = mockMvc.perform(post("/api/v1/quiz/sessions/start")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"userId\":" + userAId + ",\"questionSetId\":1}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.gameSessionId").isNumber())
                .andReturn();
        Long sessionId = extractLong(startRes.getResponse().getContentAsString(), "gameSessionId");
        assertNotNull(sessionId);

        QuizSessionDto setDetail = quizService.getQuestionSetDetail(1L);
        List<QuizQuestionDto> qs = setDetail.getQuestions();
        assertFalse(qs.isEmpty());

        // Cross-user submit rejected with 403
        mockMvc.perform(post("/api/v1/quiz/sessions/" + sessionId + "/submit")
                        .header("Authorization", "Bearer " + tokenB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"questionId\":" + qs.get(0).getQuestionId() + ",\"selectedAnswerId\":" + qs.get(0).getOptions().get(0).getAnswerId() + "}"))
                .andExpect(status().isForbidden());

        // Submit all questions sequentially and verify intermediate vs COMPLETED XP + duplicate protection
        int expectedScore = 0;
        QuizSubmitAnswerResultDto finalDto = null;
        for (int i = 0; i < qs.size(); i++) {
            QuizQuestionDto q = qs.get(i);
            Long pickedAns = q.getOptions().get(0).getAnswerId();
            MvcResult subRes = mockMvc.perform(post("/api/v1/quiz/sessions/" + sessionId + "/submit")
                            .header("Authorization", "Bearer " + tokenA)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"questionId\":" + q.getQuestionId() + ",\"selectedAnswerId\":" + pickedAns + ",\"responseTimeMs\":250}"))
                    .andExpect(status().isOk())
                    .andReturn();

            // Duplicate attempt on same question must be rejected (400 Bad Request) without extra score/XP
            mockMvc.perform(post("/api/v1/quiz/sessions/" + sessionId + "/submit")
                            .header("Authorization", "Bearer " + tokenA)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"questionId\":" + q.getQuestionId() + ",\"selectedAnswerId\":" + pickedAns + "}"))
                    .andExpect(status().isBadRequest());

            String body = subRes.getResponse().getContentAsString();
            expectedScore = extractInt(body, "updatedScore");
            String st = extractString(body, "sessionStatus");
            if (i < qs.size() - 1) {
                assertEquals("IN_PROGRESS", st);
                assertEquals(0, extractInt(body, "xpEarned"));
            } else {
                assertEquals("COMPLETED", st);
                int expectedXp = rpgProgressionService.calculateQuizXp(expectedScore);
                int expectedCoins = rpgProgressionService.calculateQuizCoins(expectedScore);
                assertEquals(expectedXp, extractInt(body, "xpEarned"));
                assertEquals(expectedCoins, extractInt(body, "coinsEarned"));
                assertEquals(expectedXp, extractInt(body, "newXpTotal"));
            }
        }

        // Verify persisted SQL state on User, GameSession, /auth/me, and /account/profile
        User persistedUser = userRepository.findById(userAId).orElseThrow();
        GameSession persistedSession = gameSessionRepository.findById(sessionId).orElseThrow();
        assertEquals("COMPLETED", persistedSession.getStatus());
        assertEquals(qs.size(), quizAttemptRepository.countByGameSessionGameSessionId(sessionId));
        assertEquals(persistedSession.getXpEarned(), persistedUser.getXpTotal());
        assertTrue(rewardTransactionRepository.existsBySourceTypeAndSourceId("QUIZ_COMPLETE", sessionId),
                "BUG-013: RewardTransaction ledger must record QUIZ_COMPLETE on GamifiedLearningPlatform_P6_Test");

        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.xpTotal").value(persistedUser.getXpTotal()))
                .andExpect(jsonPath("$.data.coins").value(persistedUser.getCoins()));

        mockMvc.perform(get("/api/v1/account/profile").header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.xpTotal").value(persistedUser.getXpTotal()))
                .andExpect(jsonPath("$.data.coins").value(persistedUser.getCoins()));

        // 4. Volcard Word Mastery Recall persistence on P6_Test
        MvcResult chalRes = mockMvc.perform(post("/api/v1/mastery/recall-challenge?wordId=" + firstWordId)
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.challengeId").isNotEmpty())
                .andReturn();
        String challengeId = extractString(chalRes.getResponse().getContentAsString(), "challengeId");
        String pickedOpt = extractFirstArrayItem(chalRes.getResponse().getContentAsString(), "options");

        mockMvc.perform(post("/api/v1/mastery/recall")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"challengeId\":\"" + challengeId + "\",\"wordId\":" + firstWordId + ",\"selectedWord\":\"" + pickedOpt + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.masteryState").isNotEmpty());

        mockMvc.perform(get("/api/v1/mastery").header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalTrackedWords", org.hamcrest.Matchers.greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.data.items[?(@.wordId == " + firstWordId + ")]").isNotEmpty());
    }

    private static String extractString(String json, String key) {
        Matcher m = Pattern.compile("\"" + key + "\"\\s*:\\s*\"([^\"]*)\"").matcher(json);
        return m.find() ? m.group(1) : null;
    }

    private static Long extractLong(String json, String key) {
        Matcher m = Pattern.compile("\"" + key + "\"\\s*:\\s*(\\d+)").matcher(json);
        return m.find() ? Long.parseLong(m.group(1)) : null;
    }

    private static int extractInt(String json, String key) {
        Matcher m = Pattern.compile("\"" + key + "\"\\s*:\\s*(\\d+)").matcher(json);
        return m.find() ? Integer.parseInt(m.group(1)) : -1;
    }

    private static String extractFirstArrayItem(String json, String key) {
        Matcher m = Pattern.compile("\"" + key + "\"\\s*:\\s*\\[\\s*\"([^\"]*)\"").matcher(json);
        return m.find() ? m.group(1) : "";
    }
}
