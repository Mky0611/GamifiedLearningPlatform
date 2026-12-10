package org.example;

import jakarta.servlet.Filter;
import org.example.dto.*;
import org.example.entity.MasteryRecallChallenge;
import org.example.entity.User;
import org.example.entity.VocabularyWord;
import org.example.repository.*;
import org.example.security.JwtTokenService;
import org.example.service.LexRaidService;
import org.example.service.MasteryService;
import org.example.service.ProgressionService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@EnabledIfEnvironmentVariable(named = "RUN_P61_SQL_IT", matches = "true")
class P61SqlServerIntegrationTest {

    @Autowired private WebApplicationContext wac;
    @Autowired private Filter springSecurityFilterChain;
    @Autowired private org.springframework.jdbc.core.JdbcTemplate jdbcTemplate;
    @Autowired private JwtTokenService jwtTokenService;
    @Autowired private UserRepository userRepository;
    @Autowired private ProgressionService progressionService;
    @Autowired private LexRaidService lexRaidService;
    @Autowired private MasteryService masteryService;
    @Autowired private StageRepository stageRepository;
    @Autowired private UserStageProgressRepository stageProgressRepository;
    @Autowired private MasteryRecallChallengeRepository challengeRepository;
    @Autowired private VocabularyWordRepository vocabularyWordRepository;
    @Autowired private RaidSessionRepository raidSessionRepository;
    @Autowired private SkillCastEventRepository skillCastEventRepository;

    private MockMvc mockMvc;

    @BeforeEach
    void setUpMvc() {
        String connectedDb = jdbcTemplate.queryForObject("SELECT DB_NAME()", String.class);
        assertEquals("GamifiedLearningPlatform_P6_Test", connectedDb,
                "ABORT: Integration test must ONLY execute against GamifiedLearningPlatform_P6_Test");
        mockMvc = MockMvcBuilders.webAppContextSetup(wac)
                .addFilters(springSecurityFilterChain)
                .build();
    }

    @Test
    void fullSqlServerAndJwtAuthOwnershipIntegrationFlow() throws Exception {
        String suffix = String.valueOf(System.currentTimeMillis());
        String regAJson = "{\"username\":\"p61a_" + suffix + "\",\"email\":\"p61a_" + suffix + "@test.local\","
                + "\"password\":\"TestPass123!\",\"displayName\":\"Hero Alpha\"}";
        String regBJson = "{\"username\":\"p61b_" + suffix + "\",\"email\":\"p61b_" + suffix + "@test.local\","
                + "\"password\":\"TestPass123!\",\"displayName\":\"Hero Beta\"}";

        MvcResult regARes = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON).content(regAJson))
                .andExpect(status().isCreated()).andReturn();
        MvcResult regBRes = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON).content(regBJson))
                .andExpect(status().isCreated()).andReturn();

        String bodyA = regARes.getResponse().getContentAsString();
        String bodyB = regBRes.getResponse().getContentAsString();
        Long userAId = extractLong(bodyA, "userId");
        Long userBId = extractLong(bodyB, "userId");
        String tokenA = extractString(bodyA, "accessToken");
        String tokenB = extractString(bodyB, "accessToken");
        assertNotNull(userAId);
        assertNotNull(userBId);
        assertNotNull(tokenA);
        assertNotNull(tokenB);

        // Login returns live BCrypt-verified JWT
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"usernameOrEmail\":\"p61a_" + suffix + "\",\"password\":\"TestPass123!\"}"))
                .andExpect(status().isOk());

        // Session check (/api/v1/auth/me) & persistent logout revocation (/api/v1/auth/logout)
        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/auth/me"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/v1/auth/logout").header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isUnauthorized());

        // Re-authenticate after logout to obtain fresh tokenA for downstream protected endpoint tests
        MvcResult reloginRes = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"usernameOrEmail\":\"p61a_" + suffix + "\",\"password\":\"TestPass123!\"}"))
                .andExpect(status().isOk())
                .andReturn();
        tokenA = extractString(reloginRes.getResponse().getContentAsString(), "accessToken");
        assertNotNull(tokenA);

        // 1. Security HTTP 401 checks (no token, invalid token, expired token)
        mockMvc.perform(get("/api/v1/progression")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/account/profile")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/mastery")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/progression").header("Authorization", "Bearer invalid.jwt.sig"))
                .andExpect(status().isUnauthorized());

        User entityA = userRepository.findById(userAId).orElseThrow();
        String expiredToken = jwtTokenService.generateTokenWithTtl(entityA, -5_000L);
        mockMvc.perform(get("/api/v1/progression").header("Authorization", "Bearer " + expiredToken))
                .andExpect(status().isUnauthorized());

        // 2. Ownership HTTP 403 checks (cross-user userId query & body tampering)
        mockMvc.perform(get("/api/v1/progression?userId=" + userBId)
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/account/profile?userId=" + userBId)
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isForbidden());

        // 3. Concurrent wallet initialization on LIVE SQL Server (4 parallel calls)
        ExecutorService pool = Executors.newFixedThreadPool(4);
        List<Callable<ProgressionSnapshotDto>> calls = new ArrayList<>();
        for (int i = 0; i < 4; i++) {
            calls.add(() -> progressionService.getProgression(userAId));
        }
        List<Future<ProgressionSnapshotDto>> futures = pool.invokeAll(calls);
        for (Future<ProgressionSnapshotDto> f : futures) {
            ProgressionSnapshotDto snap = f.get(10, TimeUnit.SECONDS);
            assertEquals(3, snap.getSkillPoints());
            assertTrue(snap.getUnlockedHeroes().containsAll(List.of("warrior", "archer", "lancer")));
            assertFalse(snap.getUnlockedHeroes().contains("arcane_mage"));
        }
        pool.shutdown();

        // 4. Skill tree learn & upgrade + Loadout via HTTP JWT
        mockMvc.perform(post("/api/v1/progression/skills/learn")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"heroCode\":\"warrior\",\"skillCode\":\"earthbreaker\"}"))
                .andExpect(status().isBadRequest()); // Blocked by Stage 4 lock, SP untouched

        mockMvc.perform(post("/api/v1/progression/skills/upgrade")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"heroCode\":\"warrior\",\"skillCode\":\"knight_slash\"}"))
                .andExpect(status().isOk());

        ProgressionSnapshotDto afterUpgrade = progressionService.getProgression(userAId);
        assertEquals(2, afterUpgrade.getSkillPoints());
        assertEquals(2, afterUpgrade.getSkillLevels().get("knight_slash"));

        mockMvc.perform(put("/api/v1/progression/loadout")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"heroCode\":\"warrior\",\"activeSkillCodes\":[\"knight_slash\",\"heavy_slash\",\"royal_guard\",\"sacred_recovery\"],\"ultimateSkillCode\":\"lexical_judgment\"}"))
                .andExpect(status().isOk());

        // 5. Campaign Stage 2 locked vs Practice allowed + Practice never increments clearCount
        LexRaidSessionStartRequest lockedStart = new LexRaidSessionStartRequest();
        lockedStart.setUserId(userAId);
        lockedStart.setStageId(2L);
        lockedStart.setPlayMode("CAMPAIGN");
        assertThrows(IllegalArgumentException.class, () -> lexRaidService.startSession(lockedStart));

        LexRaidSessionStartRequest pracReq = new LexRaidSessionStartRequest();
        pracReq.setUserId(userAId);
        pracReq.setStageId(1L);
        pracReq.setPlayMode("PRACTICE");
        pracReq.setHeroCode("warrior");
        LexRaidSessionDto pracSession = lexRaidService.startSession(pracReq);
        assertEquals(5, pracSession.getTotalWaves());
        assertEquals(5, pracSession.getEncounterRoster().size());
        assertEquals("WAVE_SCOUT", pracSession.getCurrentEnemyCode());

        // User B trying to access User A's raid session -> HTTP 403 Forbidden
        mockMvc.perform(get("/api/v1/lex-raid/sessions/" + pracSession.getRaidSessionId())
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/v1/lex-raid/sessions/" + pracSession.getRaidSessionId() + "/cast-skill")
                        .header("Authorization", "Bearer " + tokenB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"skillCode\":\"knight_slash\",\"actionId\":\"intruder-1\"}"))
                .andExpect(status().isForbidden());

        // Practice win must NOT increment clearCount and must award 0 XP / 0 Coins (D-01A)
        var rsPrac = raidSessionRepository.findById(pracSession.getRaidSessionId()).orElseThrow();
        rsPrac.setWaveIndex(5);
        rsPrac.setBossHpRemaining(0);
        rsPrac.setStatus("ACTIVE");
        raidSessionRepository.save(rsPrac);
        LexRaidSessionDto pracFinish = lexRaidService.finishSession(rsPrac.getRaidSessionId(), null, userAId);
        assertEquals(0, pracFinish.getXpEarned(), "Practice victory must award 0 XP (D-01A)");
        assertEquals(0, pracFinish.getCoinsEarned(), "Practice victory must award 0 Coins (D-01A)");
        int pracClearCount = stageProgressRepository.findByUserUserIdAndStageStageId(userAId, 1L)
                .map(p -> p.getClearCount() != null ? p.getClearCount() : 0).orElse(0);
        assertEquals(0, pracClearCount, "Practice victory must not grant Campaign clearCount");

        // 6. Campaign real 5-wave session: cast-skill idempotency & sync round anti-tamper
        LexRaidSessionStartRequest campReq = new LexRaidSessionStartRequest();
        campReq.setUserId(userAId);
        campReq.setStageId(1L);
        campReq.setPlayMode("CAMPAIGN");
        campReq.setHeroCode("warrior");
        LexRaidSessionDto camp = lexRaidService.startSession(campReq);

        LexRaidSessionSyncRequest syncTamper = new LexRaidSessionSyncRequest();
        syncTamper.setCurrentRound(50);
        LexRaidSessionDto afterSync = lexRaidService.syncSession(camp.getRaidSessionId(), syncTamper, "MANUAL_SAVE", userAId);
        assertEquals(1, afterSync.getCurrentRound());

        LexRaidCastSkillRequest cast1 = new LexRaidCastSkillRequest();
        cast1.setUserId(userAId);
        cast1.setSkillCode("heavy_slash");
        cast1.setActionId("sql-cast-1");
        LexRaidActionResultDto cRes1 = lexRaidService.castSkill(camp.getRaidSessionId(), cast1);
        assertTrue(cRes1.isAccepted());
        LexRaidActionResultDto cReplay = lexRaidService.castSkill(camp.getRaidSessionId(), cast1);
        assertFalse(cReplay.isAccepted());
        assertTrue(cReplay.isReplayed());
        assertEquals(cRes1.getManaAfter(), cReplay.getManaAfter());
        assertTrue(skillCastEventRepository.findByRaidSessionRaidSessionIdAndActionId(camp.getRaidSessionId(), "sql-cast-1").isPresent());

        // 7. Mastery recall challenge persisted ID, single-use, and expiry in SQL Server
        VocabularyWord anyWord = vocabularyWordRepository.findTop40ByVocabularySetVocabularySetIdOrderByWordTextAsc(1L)
                .stream().findFirst().orElseGet(() -> vocabularyWordRepository.findAll().get(0));
        MasterySummaryDto.RecallChallengeDto ch = masteryService.generateRecallChallenge(userAId, anyWord.getWordId());
        assertNotNull(ch.getChallengeId());

        MasteryRecallRequest recReq = new MasteryRecallRequest();
        recReq.setUserId(userAId);
        recReq.setChallengeId(ch.getChallengeId());
        recReq.setWordId(anyWord.getWordId());
        recReq.setSelectedWord(anyWord.getWordText());
        MasterySummaryDto.RecallAttemptResultDto recOk = masteryService.submitRecallAttempt(recReq);
        assertTrue(recOk.isCorrect());
        assertTrue(recOk.isNewUniqueReview());

        // Reusing same challengeId -> single-use exception
        assertThrows(IllegalStateException.class, () -> masteryService.submitRecallAttempt(recReq));

        // Cross-user attempt on challenge -> SecurityException -> 403
        MasterySummaryDto.RecallChallengeDto ch2 = masteryService.generateRecallChallenge(userAId, anyWord.getWordId());
        mockMvc.perform(post("/api/v1/mastery/recall")
                        .header("Authorization", "Bearer " + tokenB)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"challengeId\":\"" + ch2.getChallengeId() + "\",\"wordId\":" + anyWord.getWordId() + ",\"selectedWord\":\"" + anyWord.getWordText() + "\"}"))
                .andExpect(status().isForbidden());

        // Expired challenge
        MasteryRecallChallenge ch2Entity = challengeRepository.findById(ch2.getChallengeId()).orElseThrow();
        ch2Entity.setExpiresAt(LocalDateTime.now().minusSeconds(10));
        challengeRepository.save(ch2Entity);
        MasteryRecallRequest expReq = new MasteryRecallRequest();
        expReq.setUserId(userAId);
        expReq.setChallengeId(ch2.getChallengeId());
        expReq.setWordId(anyWord.getWordId());
        expReq.setSelectedWord(anyWord.getWordText());
        assertThrows(IllegalStateException.class, () -> masteryService.submitRecallAttempt(expReq));

        // 8. LIVE SQL SERVER CONCURRENCY (B4 Test 2): Concurrent duplicate endTurn with same actionId
        String concEndActionId = "sql-conc-end-" + suffix;
        int hpBeforeEnd = raidSessionRepository.findById(camp.getRaidSessionId()).orElseThrow().getPlayerHp();
        int roundBeforeEnd = raidSessionRepository.findById(camp.getRaidSessionId()).orElseThrow().getCurrentRound();

        ExecutorService endPool = Executors.newFixedThreadPool(2);
        CountDownLatch endGate = new CountDownLatch(1);
        Callable<LexRaidActionResultDto> endTask = () -> {
            endGate.await(5, TimeUnit.SECONDS);
            LexRaidEndTurnRequest er = new LexRaidEndTurnRequest();
            er.setUserId(userAId);
            er.setReason("PASS");
            er.setActionId(concEndActionId);
            return lexRaidService.endTurn(camp.getRaidSessionId(), er);
        };
        Future<LexRaidActionResultDto> ef1 = endPool.submit(endTask);
        Future<LexRaidActionResultDto> ef2 = endPool.submit(endTask);
        endGate.countDown();
        LexRaidActionResultDto eRes1 = ef1.get(15, TimeUnit.SECONDS);
        LexRaidActionResultDto eRes2 = ef2.get(15, TimeUnit.SECONDS);
        endPool.shutdown();

        assertTrue(eRes1.isAccepted() && eRes2.isAccepted());
        assertTrue(eRes1.isReplayed() ^ eRes2.isReplayed(),
                "Exactly one concurrent duplicate endTurn must execute and the other must replay");
        var campAfterConc = raidSessionRepository.findById(camp.getRaidSessionId()).orElseThrow();
        assertEquals(roundBeforeEnd + 1, campAfterConc.getCurrentRound(),
                "Concurrent duplicate endTurn must increment round exactly ONCE");
        assertEquals(hpBeforeEnd - eRes1.getBossDamageToPlayer(), campAfterConc.getPlayerHp(),
                "Concurrent duplicate endTurn must deduct Player HP exactly ONCE");
        Integer bossEventRows = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM dbo.boss_action_events WHERE raid_session_id = ? AND action_id = ?",
                Integer.class, camp.getRaidSessionId(), concEndActionId);
        assertEquals(1, bossEventRows, "Exactly ONE BossActionEvent must exist for duplicate endTurn actionId");

        // Distinct endTurn actionId executes normally as next turn
        LexRaidEndTurnRequest distinctEnd = new LexRaidEndTurnRequest();
        distinctEnd.setUserId(userAId);
        distinctEnd.setReason("TIMEOUT");
        distinctEnd.setActionId("sql-distinct-end-" + suffix);
        LexRaidActionResultDto distinctRes = lexRaidService.endTurn(camp.getRaidSessionId(), distinctEnd);
        assertTrue(distinctRes.isAccepted());
        assertFalse(distinctRes.isReplayed());
        assertEquals(roundBeforeEnd + 2, distinctRes.getCurrentRound());

        // 9. LIVE SQL SERVER CONCURRENCY (C4 #11): Concurrent duplicate Recall submit on same challengeId
        MasterySummaryDto.RecallChallengeDto chConc = masteryService.generateRecallChallenge(userAId, anyWord.getWordId());
        ExecutorService recPool = Executors.newFixedThreadPool(2);
        CountDownLatch recGate = new CountDownLatch(1);
        Callable<String> recTask = () -> {
            recGate.await(5, TimeUnit.SECONDS);
            MasteryRecallRequest rq = new MasteryRecallRequest();
            rq.setUserId(userAId);
            rq.setChallengeId(chConc.getChallengeId());
            rq.setWordId(anyWord.getWordId());
            rq.setSelectedWord(anyWord.getWordText());
            try {
                masteryService.submitRecallAttempt(rq);
                return "OK";
            } catch (IllegalStateException ex) {
                return "DUP_BLOCKED";
            }
        };
        Future<String> rf1 = recPool.submit(recTask);
        Future<String> rf2 = recPool.submit(recTask);
        recGate.countDown();
        List<String> recOutcomes = List.of(rf1.get(15, TimeUnit.SECONDS), rf2.get(15, TimeUnit.SECONDS));
        recPool.shutdown();
        assertEquals(1, recOutcomes.stream().filter("OK"::equals).count(), "Exactly one concurrent Recall submit must succeed");
        assertEquals(1, recOutcomes.stream().filter("DUP_BLOCKED"::equals).count(), "Second concurrent Recall submit must be blocked");

        // 10. LIVE SQL SERVER DUE QUEUE ISOLATION (C3 / C4 #12): User A and User B due queues stay strictly isolated
        jdbcTemplate.update(
                "UPDATE dbo.user_word_mastery SET next_review_at = DATEADD(hour, -2, SYSUTCDATETIME()) WHERE user_id = ? AND word_id = ?",
                userAId, anyWord.getWordId());
        mockMvc.perform(get("/api/v1/mastery/due").header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.data[0].wordId").value(anyWord.getWordId()));
        mockMvc.perform(get("/api/v1/mastery/due").header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.data.length()").value(0));

        // 11. ISSUE-P7-02 LIVE SQL SERVER: Skill wave clear + same-round endTurn must NOT violate UQ_raid_rounds_raid_session_id_round_no
        var campEntity = raidSessionRepository.findById(camp.getRaidSessionId()).orElseThrow();
        campEntity.setWaveIndex(1);
        campEntity.setBossHpRemaining(5);
        campEntity.setBossShieldRemaining(0);
        campEntity.setManaValue(6);
        campEntity.setSkillCooldownsJson("{}");
        raidSessionRepository.saveAndFlush(campEntity);

        LexRaidCastSkillRequest killW1 = new LexRaidCastSkillRequest();
        killW1.setUserId(userAId);
        killW1.setSkillCode("heavy_slash");
        killW1.setActionId("sql-w1-skill-kill-" + suffix);
        LexRaidActionResultDto killW1Res = lexRaidService.castSkill(camp.getRaidSessionId(), killW1);
        assertTrue(killW1Res.isWaveAdvanced(), "heavy_slash must clear Wave 1 -> Wave 2");

        LexRaidEndTurnRequest sameRoundAfterSkill = new LexRaidEndTurnRequest();
        sameRoundAfterSkill.setUserId(userAId);
        sameRoundAfterSkill.setReason("PASS");
        sameRoundAfterSkill.setActionId("sql-same-round-after-skill-" + suffix);
        LexRaidActionResultDto afterSkillEnd = lexRaidService.endTurn(camp.getRaidSessionId(), sameRoundAfterSkill);
        assertTrue(afterSkillEnd.isAccepted(), "Same-round endTurn after skill wave clear must upsert RaidRound cleanly");

        // 12. P7.2 LIVE SQL SERVER: Missing actionId rejected with HTTP 400 and ZERO state mutation
        LexRaidSessionStartRequest guessSessReq = new LexRaidSessionStartRequest();
        guessSessReq.setUserId(userAId);
        guessSessReq.setStageId(1L);
        guessSessReq.setPlayMode("PRACTICE");
        guessSessReq.setHeroCode("warrior");
        LexRaidSessionDto guessSession = lexRaidService.startSession(guessSessReq);
        Long guessSessionId = guessSession.getRaidSessionId();
        LexRaidStageRuntimeDto stage1Runtime = lexRaidService.getStageRuntime(1L);
        Long activeCoreId = stage1Runtime.getActiveStageCoreWordId();
        assertNotNull(activeCoreId);

        int hpPreVal = raidSessionRepository.findById(guessSessionId).orElseThrow().getPlayerHp();
        int roundPreVal = raidSessionRepository.findById(guessSessionId).orElseThrow().getCurrentRound();
        int shieldPreVal = raidSessionRepository.findById(guessSessionId).orElseThrow().getBossShieldRemaining();

        mockMvc.perform(post("/api/v1/lex-raid/sessions/" + guessSessionId + "/end-turn")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"PASS\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/v1/lex-raid/sessions/" + guessSessionId + "/guess-core-word")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"stageCoreWordId\":" + activeCoreId + ",\"guessedWord\":\"WRONGWORD\"}"))
                .andExpect(status().isBadRequest());

        var afterBadReq = raidSessionRepository.findById(guessSessionId).orElseThrow();
        assertEquals(hpPreVal, afterBadReq.getPlayerHp(), "Missing actionId must not mutate Player HP");
        assertEquals(roundPreVal, afterBadReq.getCurrentRound(), "Missing actionId must not mutate currentRound");
        assertEquals(shieldPreVal, afterBadReq.getBossShieldRemaining(), "Missing actionId must not mutate shield");

        // 13. P7.2 LIVE SQL SERVER CONCURRENCY (Phase D #3): Concurrent duplicate guessCoreWord (independent TXs)
        String concGuessActionId = "sql-conc-guess-" + suffix;
        ExecutorService guessPool = Executors.newFixedThreadPool(2);
        CountDownLatch guessGate = new CountDownLatch(1);
        Callable<LexRaidActionResultDto> guessTask = () -> {
            guessGate.await(5, TimeUnit.SECONDS);
            LexRaidGuessCoreWordRequest gr = new LexRaidGuessCoreWordRequest();
            gr.setUserId(userAId);
            gr.setStageCoreWordId(activeCoreId);
            gr.setGuessedWord("WRONGCONC");
            gr.setActionId(concGuessActionId);
            return lexRaidService.guessCoreWord(guessSessionId, gr);
        };
        Future<LexRaidActionResultDto> gf1 = guessPool.submit(guessTask);
        Future<LexRaidActionResultDto> gf2 = guessPool.submit(guessTask);
        guessGate.countDown();
        LexRaidActionResultDto gRes1 = gf1.get(15, TimeUnit.SECONDS);
        LexRaidActionResultDto gRes2 = gf2.get(15, TimeUnit.SECONDS);
        guessPool.shutdown();

        assertFalse(gRes1.isAccepted());
        assertFalse(gRes2.isAccepted());
        assertTrue(gRes1.isReplayed() ^ gRes2.isReplayed(),
                "Exactly one concurrent duplicate guessCoreWord must execute and the other must replay");
        Integer guessRows = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM dbo.core_word_guess_events WHERE raid_session_id = ? AND action_id = ?",
                Integer.class, guessSessionId, concGuessActionId);
        assertEquals(1, guessRows, "Exactly ONE CoreWordGuessEvent must exist for duplicate actionId");
        var afterConcGuess = raidSessionRepository.findById(guessSessionId).orElseThrow();
        assertEquals(shieldPreVal + 5, afterConcGuess.getBossShieldRemaining(),
                "Concurrent duplicate wrong guess must apply +5 shield penalty ONCE");
        assertEquals(roundPreVal + 1, afterConcGuess.getCurrentRound(),
                "Concurrent duplicate guess must advance round ONCE");
        assertEquals(hpPreVal - gRes1.getBossDamageToPlayer(), afterConcGuess.getPlayerHp(),
                "Concurrent duplicate guess must deduct Player HP ONCE");

        // 14. P7.2 LIVE SQL SERVER (Phase D #5): Distinct actionId executes as a separate guess action
        LexRaidGuessCoreWordRequest distinctGuess = new LexRaidGuessCoreWordRequest();
        distinctGuess.setUserId(userAId);
        distinctGuess.setStageCoreWordId(activeCoreId);
        distinctGuess.setGuessedWord("WRONGAGAIN");
        distinctGuess.setActionId("sql-distinct-guess-" + suffix);
        LexRaidActionResultDto gDistinct = lexRaidService.guessCoreWord(guessSessionId, distinctGuess);
        assertFalse(gDistinct.isAccepted());
        assertFalse(gDistinct.isReplayed());
        assertEquals(roundPreVal + 2, gDistinct.getCurrentRound());
        Integer totalGuessRows = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM dbo.core_word_guess_events WHERE raid_session_id = ?",
                Integer.class, guessSessionId);
        assertEquals(2, totalGuessRows);
    }

    @Test
    void p721GuessCoreWordReplayResponseIntegrityOnLiveSqlServer() throws Exception {
        // Explicit DB safety assertion (in addition to @BeforeEach)
        assertEquals("GamifiedLearningPlatform_P6_Test",
                jdbcTemplate.queryForObject("SELECT DB_NAME()", String.class));

        String suffix = String.valueOf(System.nanoTime());
        String regJson = "{\"username\":\"p721_" + suffix + "\",\"email\":\"p721_" + suffix + "@test.local\","
                + "\"password\":\"TestPass123!\",\"displayName\":\"Replay Tester\"}";
        MvcResult regRes = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON).content(regJson))
                .andExpect(status().isCreated()).andReturn();
        Long userId = extractLong(regRes.getResponse().getContentAsString(), "userId");
        assertNotNull(userId);

        Map<String, Object> cw1Row = jdbcTemplate.queryForMap(
                "SELECT TOP 1 scw.stage_core_word_id, w.word_id, w.word_text "
                        + "FROM dbo.stage_core_words scw "
                        + "JOIN dbo.vocabulary_words w ON w.word_id = scw.word_id "
                        + "WHERE scw.stage_id = 1 ORDER BY scw.reveal_order ASC");
        Long stageCoreWordId = ((Number) cw1Row.get("stage_core_word_id")).longValue();
        Long coreWordId = ((Number) cw1Row.get("word_id")).longValue();
        String coreWordText = String.valueOf(cw1Row.get("word_text"));
        assertNotNull(coreWordText);

        // =====================================================================
        // LIVE SQL D1: Correct guess advances Wave 1 -> Wave 2, then retry ("test-wave-replay-001")
        // =====================================================================
        LexRaidSessionStartRequest d1Start = new LexRaidSessionStartRequest();
        d1Start.setUserId(userId);
        d1Start.setStageId(1L);
        d1Start.setPlayMode("CAMPAIGN");
        d1Start.setHeroCode("warrior");
        LexRaidSessionDto d1Session = lexRaidService.startSession(d1Start);
        Long d1SessionId = d1Session.getRaidSessionId();

        var d1Entity = raidSessionRepository.findById(d1SessionId).orElseThrow();
        d1Entity.setWaveIndex(1);
        d1Entity.setBossHpRemaining(10);
        d1Entity.setBossShieldRemaining(0);
        d1Entity.setComboCount(2);
        d1Entity.setTotalScore(50);
        d1Entity.setPlayerHp(112);
        d1Entity.setCurrentRound(1);
        raidSessionRepository.saveAndFlush(d1Entity);

        LexRaidGuessCoreWordRequest d1Req = new LexRaidGuessCoreWordRequest();
        d1Req.setUserId(userId);
        d1Req.setStageCoreWordId(stageCoreWordId);
        d1Req.setGuessedWord(coreWordText);
        d1Req.setActionId("test-wave-replay-001");

        LexRaidActionResultDto d1First = lexRaidService.guessCoreWord(d1SessionId, d1Req);
        assertTrue(d1First.isAccepted());
        assertFalse(d1First.isReplayed());
        assertTrue(d1First.isWaveAdvanced(), "Live SQL D1 must advance Wave 1 -> Wave 2");
        assertEquals(1, d1First.getPreviousWaveIndex());
        assertEquals(2, d1First.getWaveIndex());
        assertEquals("WAVE_ENTER", d1First.getBossActionType());
        assertEquals(0, d1First.getBossDamageToPlayer());
        assertEquals("ACTIVE", d1First.getRaidStatus());

        String d1MetaJson = jdbcTemplate.queryForObject(
                "SELECT outcome_meta_json FROM dbo.core_word_guess_events WHERE raid_session_id = ? AND action_id = ?",
                String.class, d1SessionId, "test-wave-replay-001");
        assertNotNull(d1MetaJson, "outcome_meta_json must be persisted non-null in SQL Server for D1");
        assertTrue(d1MetaJson.contains("\"waveAdvanced\":true"));

        var d1AfterFirst = raidSessionRepository.findById(d1SessionId).orElseThrow();
        int d1ScoreAfterFirst = d1AfterFirst.getTotalScore();
        int d1ComboAfterFirst = d1AfterFirst.getComboCount();
        int d1PlayerHpAfterFirst = d1AfterFirst.getPlayerHp();
        int d1BossHpAfterFirst = d1AfterFirst.getBossHpRemaining();
        Integer d1TimesGuessedAfterFirst = jdbcTemplate.queryForObject(
                "SELECT times_guessed FROM dbo.user_word_mastery WHERE user_id = ? AND word_id = ?",
                Integer.class, userId, coreWordId);

        LexRaidActionResultDto d1Retry = lexRaidService.guessCoreWord(d1SessionId, d1Req);
        assertTrue(d1Retry.isAccepted());
        assertTrue(d1Retry.isReplayed());
        assertEquals(d1First.isWaveAdvanced(), d1Retry.isWaveAdvanced());
        assertEquals(d1First.getPreviousWaveIndex(), d1Retry.getPreviousWaveIndex());
        assertEquals(d1First.getWaveIndex(), d1Retry.getWaveIndex());
        assertEquals(d1First.getBossActionType(), d1Retry.getBossActionType());
        assertEquals(0, d1Retry.getBossDamageToPlayer());
        assertEquals(d1First.getDamageDealt(), d1Retry.getDamageDealt());
        assertEquals(d1First.getScoreGain(), d1Retry.getScoreGain());

        var d1AfterRetry = raidSessionRepository.findById(d1SessionId).orElseThrow();
        assertEquals(d1ScoreAfterFirst, d1AfterRetry.getTotalScore(), "D1 replay must not increment score again");
        assertEquals(d1ComboAfterFirst, d1AfterRetry.getComboCount(), "D1 replay must not change combo again");
        assertEquals(d1PlayerHpAfterFirst, d1AfterRetry.getPlayerHp(), "D1 replay must not change player HP");
        assertEquals(d1BossHpAfterFirst, d1AfterRetry.getBossHpRemaining(), "D1 replay must not damage Wave 2 boss");
        assertEquals(2, d1AfterRetry.getWaveIndex());
        assertEquals(1, jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM dbo.core_word_guess_events WHERE raid_session_id = ? AND action_id = ?",
                Integer.class, d1SessionId, "test-wave-replay-001"));
        assertEquals(0, jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM dbo.boss_action_events WHERE raid_session_id = ?",
                Integer.class, d1SessionId));
        assertEquals(d1TimesGuessedAfterFirst, jdbcTemplate.queryForObject(
                "SELECT times_guessed FROM dbo.user_word_mastery WHERE user_id = ? AND word_id = ?",
                Integer.class, userId, coreWordId), "D1 replay must not update mastery again");

        // =====================================================================
        // LIVE SQL D2: Correct guess ends Wave 5 in WON + real milestones, then retry
        // =====================================================================
        LexRaidSessionStartRequest d2Start = new LexRaidSessionStartRequest();
        d2Start.setUserId(userId);
        d2Start.setStageId(1L);
        d2Start.setPlayMode("CAMPAIGN");
        d2Start.setHeroCode("warrior");
        LexRaidSessionDto d2Session = lexRaidService.startSession(d2Start);
        Long d2SessionId = d2Session.getRaidSessionId();

        var d2Entity = raidSessionRepository.findById(d2SessionId).orElseThrow();
        d2Entity.setWaveIndex(d2Entity.getTotalWaves()); // Final Wave 5
        d2Entity.setBossHpRemaining(10);
        d2Entity.setBossShieldRemaining(0);
        d2Entity.setCurrentRound(2);
        raidSessionRepository.saveAndFlush(d2Entity);

        String d2ActionId = "test-victory-replay-" + suffix;
        LexRaidGuessCoreWordRequest d2Req = new LexRaidGuessCoreWordRequest();
        d2Req.setUserId(userId);
        d2Req.setStageCoreWordId(stageCoreWordId);
        d2Req.setGuessedWord(coreWordText);
        d2Req.setActionId(d2ActionId);

        LexRaidActionResultDto d2First = lexRaidService.guessCoreWord(d2SessionId, d2Req);
        assertTrue(d2First.isAccepted());
        assertFalse(d2First.isReplayed());
        assertEquals("WON", d2First.getRaidStatus());
        assertEquals("WON", d2First.getResultCode());
        assertFalse(d2First.isWaveAdvanced());
        assertNotNull(d2First.getSession().getGrantedMilestones());
        assertFalse(d2First.getSession().getGrantedMilestones().isEmpty(),
                "First Campaign Stage 1 victory must grant at least one milestone in SQL Server");

        String d2MetaJson = jdbcTemplate.queryForObject(
                "SELECT outcome_meta_json FROM dbo.core_word_guess_events WHERE raid_session_id = ? AND action_id = ?",
                String.class, d2SessionId, d2ActionId);
        assertNotNull(d2MetaJson, "outcome_meta_json must be flushed non-null in SQL Server on terminal victory");
        assertTrue(d2MetaJson.contains("\"raidStatus\":\"WON\""));

        User uAfterWin = userRepository.findById(userId).orElseThrow();
        int xpAfterWin = uAfterWin.getXpTotal();
        int coinsAfterWin = uAfterWin.getCoins();
        Integer rewardTxAfterWin = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM dbo.reward_transactions WHERE user_id = ?", Integer.class, userId);
        Integer milestonesAfterWin = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM dbo.user_milestone_rewards WHERE user_id = ?", Integer.class, userId);

        LexRaidActionResultDto d2Retry = lexRaidService.guessCoreWord(d2SessionId, d2Req);
        assertTrue(d2Retry.isAccepted());
        assertTrue(d2Retry.isReplayed());
        assertEquals("WON", d2Retry.getRaidStatus());
        assertEquals("WON", d2Retry.getResultCode());
        assertEquals(d2First.getWaveIndex(), d2Retry.getWaveIndex());
        assertEquals(d2First.getPreviousWaveIndex(), d2Retry.getPreviousWaveIndex());
        assertEquals(d2First.getSession().getGrantedMilestones(), d2Retry.getSession().getGrantedMilestones(),
                "Live SQL D2 replay must preserve exact grantedMilestones");
        assertEquals(d2First.getSession().getXpEarned(), d2Retry.getSession().getXpEarned());
        assertEquals(d2First.getSession().getCoinsEarned(), d2Retry.getSession().getCoinsEarned());

        User uAfterWinRetry = userRepository.findById(userId).orElseThrow();
        assertEquals(xpAfterWin, uAfterWinRetry.getXpTotal(), "D2 replay must not double-grant XP");
        assertEquals(coinsAfterWin, uAfterWinRetry.getCoins(), "D2 replay must not double-grant Coins");
        assertEquals(rewardTxAfterWin, jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM dbo.reward_transactions WHERE user_id = ?", Integer.class, userId));
        assertEquals(milestonesAfterWin, jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM dbo.user_milestone_rewards WHERE user_id = ?", Integer.class, userId));
        assertEquals(1, jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM dbo.core_word_guess_events WHERE raid_session_id = ? AND action_id = ?",
                Integer.class, d2SessionId, d2ActionId));

        // =====================================================================
        // LIVE SQL D3: Correct guess on final turn advances wave -> LOST (TURN_LIMIT_EXCEEDED), 0 BossActionEvents, then retry
        // =====================================================================
        LexRaidSessionStartRequest d3Start = new LexRaidSessionStartRequest();
        d3Start.setUserId(userId);
        d3Start.setStageId(1L);
        d3Start.setPlayMode("CAMPAIGN");
        d3Start.setHeroCode("warrior");
        LexRaidSessionDto d3Session = lexRaidService.startSession(d3Start);
        Long d3SessionId = d3Session.getRaidSessionId();

        var d3Entity = raidSessionRepository.findById(d3SessionId).orElseThrow();
        d3Entity.setWaveIndex(1);
        d3Entity.setBossHpRemaining(10);
        d3Entity.setBossShieldRemaining(0);
        d3Entity.setCurrentRound(d3Session.getMaxTurns()); // Final turn
        d3Entity.setPlayerHp(95);
        raidSessionRepository.saveAndFlush(d3Entity);

        String d3ActionId = "test-turnlimit-replay-" + suffix;
        LexRaidGuessCoreWordRequest d3Req = new LexRaidGuessCoreWordRequest();
        d3Req.setUserId(userId);
        d3Req.setStageCoreWordId(stageCoreWordId);
        d3Req.setGuessedWord(coreWordText);
        d3Req.setActionId(d3ActionId);

        LexRaidActionResultDto d3First = lexRaidService.guessCoreWord(d3SessionId, d3Req);
        assertTrue(d3First.isAccepted());
        assertFalse(d3First.isReplayed());
        assertEquals("LOST", d3First.getRaidStatus());
        assertEquals("LOST", d3First.getResultCode());
        assertEquals("TURN_LIMIT_EXCEEDED", d3First.getDefeatedBy());
        assertTrue(d3First.isWaveAdvanced());
        assertEquals(1, d3First.getPreviousWaveIndex());
        assertEquals(2, d3First.getWaveIndex());
        assertEquals("WAVE_ENTER", d3First.getBossActionType());
        assertEquals(95, d3First.getPlayerHp());
        assertEquals(0, jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM dbo.boss_action_events WHERE raid_session_id = ?",
                Integer.class, d3SessionId));

        String d3MetaJson = jdbcTemplate.queryForObject(
                "SELECT outcome_meta_json FROM dbo.core_word_guess_events WHERE raid_session_id = ? AND action_id = ?",
                String.class, d3SessionId, d3ActionId);
        assertNotNull(d3MetaJson, "outcome_meta_json must be flushed non-null in SQL Server on TURN_LIMIT_EXCEEDED");
        assertTrue(d3MetaJson.contains("\"defeatedBy\":\"TURN_LIMIT_EXCEEDED\""));

        Integer rewardTxAfterLoss = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM dbo.reward_transactions WHERE user_id = ?", Integer.class, userId);

        LexRaidActionResultDto d3Retry = lexRaidService.guessCoreWord(d3SessionId, d3Req);
        assertTrue(d3Retry.isAccepted());
        assertTrue(d3Retry.isReplayed());
        assertEquals("LOST", d3Retry.getRaidStatus());
        assertEquals("LOST", d3Retry.getResultCode());
        assertEquals("TURN_LIMIT_EXCEEDED", d3Retry.getDefeatedBy(),
                "Live SQL D3 replay MUST preserve TURN_LIMIT_EXCEEDED with zero BossActionEvents");
        assertTrue(d3Retry.isWaveAdvanced());
        assertEquals(1, d3Retry.getPreviousWaveIndex());
        assertEquals(2, d3Retry.getWaveIndex());
        assertEquals("WAVE_ENTER", d3Retry.getBossActionType());
        assertEquals(95, d3Retry.getPlayerHp());
        assertEquals(0, jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM dbo.boss_action_events WHERE raid_session_id = ?",
                Integer.class, d3SessionId));
        assertEquals(1, jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM dbo.core_word_guess_events WHERE raid_session_id = ? AND action_id = ?",
                Integer.class, d3SessionId, d3ActionId));
        assertEquals(rewardTxAfterLoss, jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM dbo.reward_transactions WHERE user_id = ?", Integer.class, userId));

        // =====================================================================
        // LIVE SQL D7: Distinct actionIds with identical guessedWord execute as separate logical actions
        // =====================================================================
        LexRaidSessionStartRequest d7Start = new LexRaidSessionStartRequest();
        d7Start.setUserId(userId);
        d7Start.setStageId(1L);
        d7Start.setPlayMode("PRACTICE");
        d7Start.setHeroCode("warrior");
        LexRaidSessionDto d7Session = lexRaidService.startSession(d7Start);
        Long d7SessionId = d7Session.getRaidSessionId();

        LexRaidGuessCoreWordRequest d7FirstReq = new LexRaidGuessCoreWordRequest();
        d7FirstReq.setUserId(userId);
        d7FirstReq.setStageCoreWordId(stageCoreWordId);
        d7FirstReq.setGuessedWord("SAMEWRONGSQL");
        d7FirstReq.setActionId("test-distinct-sql-1-" + suffix);
        LexRaidActionResultDto d7Res1 = lexRaidService.guessCoreWord(d7SessionId, d7FirstReq);
        assertFalse(d7Res1.isAccepted());
        assertFalse(d7Res1.isReplayed());

        LexRaidGuessCoreWordRequest d7SecondReq = new LexRaidGuessCoreWordRequest();
        d7SecondReq.setUserId(userId);
        d7SecondReq.setStageCoreWordId(stageCoreWordId);
        d7SecondReq.setGuessedWord("SAMEWRONGSQL");
        d7SecondReq.setActionId("test-distinct-sql-2-" + suffix);
        LexRaidActionResultDto d7Res2 = lexRaidService.guessCoreWord(d7SessionId, d7SecondReq);
        assertFalse(d7Res2.isAccepted());
        assertFalse(d7Res2.isReplayed(), "Distinct actionId with same guessed word must not replay");
        assertEquals(d7Res1.getCurrentRound() + 1, d7Res2.getCurrentRound());
        assertEquals(2, jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM dbo.core_word_guess_events WHERE raid_session_id = ?",
                Integer.class, d7SessionId));

        // =====================================================================
        // LIVE SQL D8 (P8.1): Delayed replay after subsequent turns, HP drop, clue/reveal changes, and new board snapshot
        // verifies complete top-level historical consistency vs live nested session state on SQL Server
        // =====================================================================
        LexRaidSessionStartRequest d8Start = new LexRaidSessionStartRequest();
        d8Start.setUserId(userId);
        d8Start.setStageId(1L);
        d8Start.setPlayMode("PRACTICE");
        d8Start.setHeroCode("warrior");
        LexRaidSessionDto d8Session = lexRaidService.startSession(d8Start);
        Long d8SessionId = d8Session.getRaidSessionId();
        assertNotNull(d8Session.getBoard(), "startSession must return persisted Turn-1 board on live SQL Server");

        var d8Entity = raidSessionRepository.findById(d8SessionId).orElseThrow();
        d8Entity.setBossHpRemaining(10);
        d8Entity.setBossShieldRemaining(0);
        raidSessionRepository.saveAndFlush(d8Entity);

        String d8ActionId = "test-delayed-sql-p81-" + suffix;
        LexRaidGuessCoreWordRequest d8Req = new LexRaidGuessCoreWordRequest();
        d8Req.setUserId(userId);
        d8Req.setStageCoreWordId(stageCoreWordId);
        d8Req.setGuessedWord(coreWordText);
        d8Req.setActionId(d8ActionId);

        LexRaidActionResultDto d8First = lexRaidService.guessCoreWord(d8SessionId, d8Req);
        assertTrue(d8First.isAccepted());
        assertFalse(d8First.isReplayed());
        assertTrue(d8First.isWaveAdvanced());
        assertNotNull(d8First.getBoard());
        assertFalse(d8First.getBoard().isEmpty());

        String d8MetaJson = jdbcTemplate.queryForObject(
                "SELECT outcome_meta_json FROM dbo.core_word_guess_events WHERE raid_session_id = ? AND action_id = ?",
                String.class, d8SessionId, d8ActionId);
        assertNotNull(d8MetaJson);
        assertTrue(d8MetaJson.length() <= 1000, "outcome_meta_json must fit NVARCHAR(1000)");
        assertTrue(d8MetaJson.contains("\"clueProgressJson\""));
        assertTrue(d8MetaJson.contains("\"hintRevealCount\""));
        assertTrue(d8MetaJson.contains("\"boardCompact\""));

        // Execute subsequent turn + mutate live board snapshot & topicWordsSolved on SQL Server
        LexRaidEndTurnRequest d8FollowUpTurn = new LexRaidEndTurnRequest();
        d8FollowUpTurn.setUserId(userId);
        d8FollowUpTurn.setReason("PASS");
        d8FollowUpTurn.setActionId("test-delayed-sql-followup-" + suffix);
        LexRaidActionResultDto d8AfterFollowUp = lexRaidService.endTurn(d8SessionId, d8FollowUpTurn);
        assertTrue(d8AfterFollowUp.getPlayerHp() < d8First.getPlayerHp());
        assertTrue(d8AfterFollowUp.getCurrentRound() > d8First.getCurrentRound());

        jdbcTemplate.update(
                "INSERT INTO dbo.board_snapshots (raid_session_id, round_no, snapshot_no, board_json, reason_code) VALUES (?, ?, ?, ?, ?)",
                d8SessionId,
                d8AfterFollowUp.getCurrentRound(),
                99,
                "[[\"Q\",\"Q\",\"Q\",\"Q\",\"Q\",\"Q\"],[\"Q\",\"Q\",\"Q\",\"Q\",\"Q\",\"Q\"],[\"Q\",\"Q\",\"Q\",\"Q\",\"Q\",\"Q\"],[\"Q\",\"Q\",\"Q\",\"Q\",\"Q\",\"Q\"]]",
                "POST_SUBMIT"
        );

        var d8Mutated = raidSessionRepository.findById(d8SessionId).orElseThrow();
        d8Mutated.setTopicWordsSolved(9);
        raidSessionRepository.saveAndFlush(d8Mutated);

        // Delayed replay of original actionId must preserve ALL historical top-level fields while session reflects live DB state
        LexRaidActionResultDto d8Delayed = lexRaidService.guessCoreWord(d8SessionId, d8Req);
        assertTrue(d8Delayed.isReplayed());
        assertTrue(d8Delayed.isAccepted());
        assertEquals(d8First.getWaveIndex(), d8Delayed.getWaveIndex());
        assertEquals(d8First.getPreviousWaveIndex(), d8Delayed.getPreviousWaveIndex());
        assertEquals(d8First.isWaveAdvanced(), d8Delayed.isWaveAdvanced());
        assertEquals(d8First.getPlayerHp(), d8Delayed.getPlayerHp());
        assertEquals(d8First.getCurrentRound(), d8Delayed.getCurrentRound());
        assertEquals(d8First.getClueProgressJson(), d8Delayed.getClueProgressJson());
        assertEquals(d8First.getActiveCoreIndex(), d8Delayed.getActiveCoreIndex());
        assertEquals(d8First.getActiveStageCoreWordId(), d8Delayed.getActiveStageCoreWordId());
        assertEquals(d8First.getActiveCoreWordMask(), d8Delayed.getActiveCoreWordMask());
        assertEquals(d8First.getActiveClueText(), d8Delayed.getActiveClueText());
        assertEquals(d8First.getCoreWords(), d8Delayed.getCoreWords());
        assertEquals(d8First.getBoard(), d8Delayed.getBoard(),
                "Live SQL delayed replay must reproduce original historical board, not later board snapshot");
        // Nested session reflects newer live SQL state
        assertEquals(d8AfterFollowUp.getPlayerHp(), d8Delayed.getSession().getPlayerHp());
        assertEquals(d8AfterFollowUp.getCurrentRound(), d8Delayed.getSession().getCurrentRound());
        assertEquals("Q", d8Delayed.getSession().getBoard().get(0).get(0),
                "Nested session.board must reflect latest persisted board snapshot on SQL Server");
    }

    @Test
    void testV1EndToEndMorphologyQuizMasteryAndCompilerWardenOnSqlServer() throws Exception {
        String connectedDb = jdbcTemplate.queryForObject("SELECT DB_NAME()", String.class);
        assertEquals("GamifiedLearningPlatform_P6_Test", connectedDb);

        // 0. Confirm V1 migration linked active questions to vocabulary_words
        Integer linkedCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM dbo.questions WHERE word_id IS NOT NULL", Integer.class);
        assertNotNull(linkedCount);
        assertTrue(linkedCount >= 15, "Expected >= 15 quiz questions linked to vocabulary_words, got: " + linkedCount);

        // 1. Unauthorized protected requests must be rejected with 401
        mockMvc.perform(post("/api/v1/quiz/sessions/start")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"questionSetId\":4}"))
                .andExpect(status().isUnauthorized());

        // 2. Live /word-meaning morphology verification (false positives vs valid vs unknown)
        String onlyMeaningJson = mockMvc.perform(get("/api/v1/lex-raid/word-meaning").param("word", "ONLY"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertTrue(onlyMeaningJson.contains("\"verified\":false"), "ONLY must NOT be verified morphology: " + onlyMeaningJson);
        assertTrue(onlyMeaningJson.contains("\"formCode\":\"BASE\""));

        String encMeaningJson = mockMvc.perform(get("/api/v1/lex-raid/word-meaning").param("word", "ENCRYPTION"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertTrue(encMeaningJson.contains("\"verified\":true"), "ENCRYPTION must be verified morphology: " + encMeaningJson);
        assertTrue(encMeaningJson.contains("\"formCode\":\"NOUN_TION\""));

        String junkMeaningJson = mockMvc.perform(get("/api/v1/lex-raid/word-meaning").param("word", "QWERTYED"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertTrue(junkMeaningJson.contains("\"verified\":false"), "QWERTYED must NOT be verified: " + junkMeaningJson);
        assertTrue(junkMeaningJson.contains("\"formCode\":\"UNVERIFIED\""));

        // 3. Register isolated V1 test account
        String suffix = String.valueOf(System.nanoTime());
        String username = "v1qa_" + suffix.substring(Math.max(0, suffix.length() - 8));
        String email = username + "@example.test";
        String regJson = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"email\":\"" + email
                                + "\",\"password\":\"StrongPass#123\",\"displayName\":\"V1 QA User\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String token = extractString(regJson, "accessToken");
        Long userId = extractLong(regJson, "userId");
        assertNotNull(token);
        assertNotNull(userId);

        // 4. Vocabulary -> Quiz -> Mastery -> Recall live SQL Server loop (Set 4: IELTS Tech Core)
        String quizStartJson = mockMvc.perform(post("/api/v1/quiz/sessions/start")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"questionSetId\":4}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        Long quizSessionId = extractLong(quizStartJson, "gameSessionId");
        assertNotNull(quizSessionId);

        // Pick Q16 (algorithm) wrong answer & Q17 (encrypt) right answer directly from test DB
        Long q16WrongAnsId = jdbcTemplate.queryForObject(
                "SELECT TOP 1 answer_id FROM dbo.answers WHERE question_id = 16 AND is_correct = 0 ORDER BY answer_id", Long.class);
        Long q17RightAnsId = jdbcTemplate.queryForObject(
                "SELECT TOP 1 answer_id FROM dbo.answers WHERE question_id = 17 AND is_correct = 1 ORDER BY answer_id", Long.class);
        Long q16WordId = jdbcTemplate.queryForObject("SELECT word_id FROM dbo.questions WHERE question_id = 16", Long.class);
        Long q17WordId = jdbcTemplate.queryForObject("SELECT word_id FROM dbo.questions WHERE question_id = 17", Long.class);
        assertNotNull(q16WordId);
        assertNotNull(q17WordId);

        // 4a. Incorrect answer on Q16 -> creates user_word_mastery & marks dueForRecall=true
        String q16SubmitJson = mockMvc.perform(post("/api/v1/quiz/sessions/" + quizSessionId + "/submit")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"questionId\":16,\"selectedAnswerId\":" + q16WrongAnsId + ",\"responseTimeMs\":900}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertTrue(q16SubmitJson.contains("\"correct\":false"));
        assertTrue(q16SubmitJson.contains("\"masteryUpdated\":true"));
        assertTrue(q16SubmitJson.contains("\"dueForRecall\":true"));

        // 4b. Duplicate submission for Q16 in same session -> HTTP 400 and times_reviewed remains 1!
        mockMvc.perform(post("/api/v1/quiz/sessions/" + quizSessionId + "/submit")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"questionId\":16,\"selectedAnswerId\":" + q16WrongAnsId + ",\"responseTimeMs\":900}"))
                .andExpect(status().isBadRequest());
        Integer q16Reviews = jdbcTemplate.queryForObject(
                "SELECT times_reviewed FROM dbo.user_word_mastery WHERE user_id = ? AND word_id = ?",
                Integer.class, userId, q16WordId);
        assertEquals(1, q16Reviews, "Duplicate quiz submission must NOT double-update user_word_mastery");

        // 4c. Missed quiz word must immediately appear in GET /api/v1/mastery/due
        String dueJson = mockMvc.perform(get("/api/v1/mastery/due").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertTrue(dueJson.contains("\"wordId\":" + q16WordId), "Missed quiz word must appear in Recall due queue: " + dueJson);

        // 4d. Correct answer on Q17 -> updates mastery to REVIEWED_CORRECT (NOT silently MASTERED on 1st try)
        String q17SubmitJson = mockMvc.perform(post("/api/v1/quiz/sessions/" + quizSessionId + "/submit")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"questionId\":17,\"selectedAnswerId\":" + q17RightAnsId + ",\"responseTimeMs\":800}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertTrue(q17SubmitJson.contains("\"correct\":true"));
        assertTrue(q17SubmitJson.contains("\"masteryUpdated\":true"));
        assertTrue(q17SubmitJson.contains("\"masteryState\":\"REVIEWED_CORRECT\""));

        // 4e. Complete Recall challenge on missed Q16 word -> closes full Vocab -> Quiz -> Mastery -> Recall loop
        String recallChalJson = mockMvc.perform(post("/api/v1/mastery/recall-challenge?wordId=" + q16WordId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String challengeId = extractString(recallChalJson, "challengeId");
        String targetWordText = jdbcTemplate.queryForObject(
                "SELECT word_text FROM dbo.vocabulary_words WHERE word_id = ?", String.class, q16WordId);
        assertNotNull(challengeId);
        String recallResJson = mockMvc.perform(post("/api/v1/mastery/recall")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"challengeId\":\"" + challengeId + "\",\"wordId\":" + q16WordId + ",\"selectedWord\":\"" + targetWordText + "\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertTrue(recallResJson.contains("\"correct\":true"));
        assertTrue(recallResJson.contains("\"intervalDays\":1"));

        // 5. Original Boss Prototype (BOSS_COMPILER_WARDEN — Rote Carapace) live SQL Server test
        String raidStartJson = mockMvc.perform(post("/api/v1/lex-raid/sessions/start")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"stageId\":2,\"playMode\":\"PRACTICE\",\"heroCode\":\"warrior\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        Long raidSessionId = extractLong(raidStartJson, "raidSessionId");
        assertNotNull(raidSessionId);
        assertTrue(raidStartJson.contains("\"BOSS_COMPILER_WARDEN\""),
                "Stage 2 Practice must deterministically preserve BOSS_COMPILER_WARDEN in roster");

        // Position session onto Wave 5 (BOSS_COMPILER_WARDEN) with deterministic 5x7 board containing TIME, DEVELOPED, WATER
        var wardenSession = raidSessionRepository.findById(raidSessionId).orElseThrow();
        wardenSession.setWaveIndex(5);
        wardenSession.setBossHpRemaining(220);
        wardenSession.setBossShieldRemaining(30);
        wardenSession.setBossStatusesJson("{}");
        raidSessionRepository.saveAndFlush(wardenSession);

        jdbcTemplate.update(
                "INSERT INTO dbo.board_snapshots (raid_session_id, round_no, snapshot_no, board_json, reason_code) VALUES (?, 1, 90, ?, 'POST_SUBMIT')",
                raidSessionId,
                "[[\"T\",\"I\",\"M\",\"E\",\"D\",\"E\",\"V\"],[\"E\",\"L\",\"O\",\"P\",\"E\",\"D\",\"W\"],[\"A\",\"T\",\"E\",\"R\",\"S\",\"C\",\"H\"],[\"N\",\"B\",\"G\",\"K\",\"U\",\"F\",\"P\"],[\"R\",\"I\",\"O\",\"A\",\"L\",\"M\",\"N\"]]"
        );

        // 5a. Short 4-letter rote word "TIME" -> CARAPACE_RESISTED, stays ARMORED
        String roteBody = "{\"submittedWord\":\"TIME\",\"actionId\":\"v1-sql-rote-" + suffix + "\","
                + "\"path\":[{\"row\":0,\"col\":0,\"value\":\"T\"},{\"row\":0,\"col\":1,\"value\":\"I\"},{\"row\":0,\"col\":2,\"value\":\"M\"},{\"row\":0,\"col\":3,\"value\":\"E\"}]}";
        String roteJson = mockMvc.perform(post("/api/v1/lex-raid/sessions/" + raidSessionId + "/submit-word")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(roteBody))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertTrue(roteJson.contains("\"bossMechanicCode\":\"ROTE_CARAPACE\""));
        assertTrue(roteJson.contains("\"bossMechanicEvent\":\"CARAPACE_RESISTED\""));
        assertTrue(roteJson.contains("\"bossMechanicState\":\"ARMORED\""));

        // Refresh snapshot for next deterministic word DEVELOPED
        jdbcTemplate.update(
                "INSERT INTO dbo.board_snapshots (raid_session_id, round_no, snapshot_no, board_json, reason_code) VALUES (?, 2, 91, ?, 'POST_SUBMIT')",
                raidSessionId,
                "[[\"T\",\"I\",\"M\",\"E\",\"D\",\"E\",\"V\"],[\"E\",\"L\",\"O\",\"P\",\"E\",\"D\",\"W\"],[\"A\",\"T\",\"E\",\"R\",\"S\",\"C\",\"H\"],[\"N\",\"B\",\"G\",\"K\",\"U\",\"F\",\"P\"],[\"R\",\"I\",\"O\",\"A\",\"L\",\"M\",\"N\"]]"
        );

        // 5b. Verified morphology word "DEVELOPED" -> AFFIX_ECHO + CARAPACE_SHATTERED -> SHATTERED!
        String shatterActionId = "v1-sql-shatter-" + suffix;
        String shatterBody = "{\"submittedWord\":\"DEVELOPED\",\"actionId\":\"" + shatterActionId + "\","
                + "\"path\":[{\"row\":0,\"col\":4,\"value\":\"D\"},{\"row\":0,\"col\":5,\"value\":\"E\"},{\"row\":0,\"col\":6,\"value\":\"V\"},"
                + "{\"row\":1,\"col\":0,\"value\":\"E\"},{\"row\":1,\"col\":1,\"value\":\"L\"},{\"row\":1,\"col\":2,\"value\":\"O\"},"
                + "{\"row\":1,\"col\":3,\"value\":\"P\"},{\"row\":1,\"col\":4,\"value\":\"E\"},{\"row\":1,\"col\":5,\"value\":\"D\"}]}";
        String shatterJson = mockMvc.perform(post("/api/v1/lex-raid/sessions/" + raidSessionId + "/submit-word")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(shatterBody))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertTrue(shatterJson.contains("\"morphologyVerified\":true"));
        assertTrue(shatterJson.contains("\"morphologyEffectCode\":\"AFFIX_ECHO\""));
        assertTrue(shatterJson.contains("\"bossMechanicEvent\":\"CARAPACE_SHATTERED\""));
        assertTrue(shatterJson.contains("\"bossMechanicState\":\"SHATTERED\""));

        // 5c. Duplicate submit-word replay with same actionId -> replayed=true without mutating HP/state again
        Long hpAfterShatter = extractLong(shatterJson, "bossHpRemaining");
        String replayJson = mockMvc.perform(post("/api/v1/lex-raid/sessions/" + raidSessionId + "/submit-word")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(shatterBody))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertTrue(replayJson.contains("\"replayed\":true"));
        assertEquals(hpAfterShatter, extractLong(replayJson, "bossHpRemaining"));

        // 5d. Reload session via GET -> persisted SHATTERED boss state matches cleanly
        String reloadedSessionJson = mockMvc.perform(get("/api/v1/lex-raid/sessions/" + raidSessionId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertTrue(reloadedSessionJson.contains("\"bossMechanicCode\":\"ROTE_CARAPACE\""));
        assertTrue(reloadedSessionJson.contains("\"bossMechanicState\":\"SHATTERED\""));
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
