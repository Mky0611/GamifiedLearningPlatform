package org.example.service;

import org.example.config.LexRaidBalanceConfig;
import org.example.config.RpgCatalogRegistry;
import org.example.dto.*;
import org.example.entity.*;
import org.example.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class LexRaidAuthoritativeCombatTest {

    @Mock private StageRepository stageRepository;
    @Mock private StageObjectiveRepository stageObjectiveRepository;
    @Mock private StageCoreWordRepository stageCoreWordRepository;
    @Mock private VocabularyWordRepository vocabularyWordRepository;
    @Mock private UserRepository userRepository;
    @Mock private GameModeRepository gameModeRepository;
    @Mock private GameSessionRepository gameSessionRepository;
    @Mock private RaidSessionRepository raidSessionRepository;
    @Mock private BoardSnapshotRepository boardSnapshotRepository;
    @Mock private WordSubmitEventRepository wordSubmitEventRepository;
    @Mock private CoreWordGuessEventRepository coreWordGuessEventRepository;
    @Mock private UserWordMasteryRepository userWordMasteryRepository;
    @Mock private UserStageProgressRepository userStageProgressRepository;
    @Mock private BossRepository bossRepository;
    @Mock private RpgProgressionService rpgProgressionService;
    @Mock private HeroOwnershipRepository heroOwnershipRepository;
    @Mock private UserSkillUnlockRepository skillUnlockRepository;
    @Mock private UserHeroLoadoutRepository heroLoadoutRepository;
    @Mock private SkillCastEventRepository skillCastEventRepository;
    @Mock private ProgressionService progressionService;
    @Mock private BossActionEventRepository bossActionEventRepository;
    @Mock private RaidRoundRepository raidRoundRepository;

    private LexRaidServiceImpl service;
    private User user;
    private Stage stage;
    private GameSession gameSession;
    private RaidSession raidSession;
    private BoardSnapshot snapshot;

    @BeforeEach
    void setUp() {
        service = new LexRaidServiceImpl(
                stageRepository, stageObjectiveRepository, stageCoreWordRepository, vocabularyWordRepository,
                userRepository, gameModeRepository, gameSessionRepository, raidSessionRepository,
                boardSnapshotRepository, wordSubmitEventRepository, coreWordGuessEventRepository,
                userWordMasteryRepository, userStageProgressRepository, bossRepository, rpgProgressionService,
                new EnglishLexiconService(Set.of("WATER", "LIGHT", "STACK")), new LexRaidBalanceConfig(),
                new RpgCatalogRegistry(), heroOwnershipRepository, skillUnlockRepository, heroLoadoutRepository,
                skillCastEventRepository, progressionService,
                new LexRaidCombatEngine(), bossActionEventRepository, raidRoundRepository
        );

        user = new User();
        user.setUserId(10L);
        user.setUsername("hero10");

        Game game = new Game();
        game.setGameId(1L);
        game.setCode("LEX_RAID");

        Boss boss = new Boss();
        boss.setBossId(1L);
        boss.setCode("BOSS_DRAGON");
        boss.setName("Lex Dragon");
        boss.setBaseHp(100);
        boss.setBaseShield(10);
        boss.setRageThreshold(50);

        VocabularySet vs = new VocabularySet();
        vs.setVocabularySetId(20L);
        vs.setTitle("IT Core");

        stage = new Stage();
        stage.setStageId(1L);
        stage.setCode("STAGE_1");
        stage.setName("Gate 1");
        stage.setChapterNo(1);
        stage.setStageNo(1);
        stage.setTurnLimit(5);
        stage.setBoardRows(5);
        stage.setBoardCols(5);
        stage.setGame(game);
        stage.setBoss(boss);
        stage.setVocabularySet(vs);

        gameSession = new GameSession();
        gameSession.setGameSessionId(100L);
        gameSession.setUser(user);
        gameSession.setStatus("IN_PROGRESS");

        raidSession = new RaidSession();
        raidSession.setRaidSessionId(200L);
        raidSession.setGameSession(gameSession);
        raidSession.setStage(stage);
        raidSession.setStatus("ACTIVE");
        raidSession.setCurrentRound(1);
        raidSession.setBossPhaseNo(1);
        raidSession.setBossHpRemaining(100);
        raidSession.setBossShieldRemaining(0);
        raidSession.setManaValue(2);
        raidSession.setComboCount(0);
        raidSession.setRageValue(0);
        raidSession.setTotalScore(0);
        raidSession.setClueProgressJson("[]");
        raidSession.setWaveIndex(1);
        raidSession.setTotalWaves(5);
        raidSession.setPlayMode("CAMPAIGN");
        raidSession.setHeroCode("warrior");
        raidSession.setPlayerHp(112);
        raidSession.setPlayerMaxHp(112);
        raidSession.setBossStatusesJson("{}");
        raidSession.setSkillCooldownsJson("{}");
        raidSession.setEncounterRosterJson("["
                + "{\"waveIndex\":1,\"enemyCode\":\"WAVE_SCOUT\",\"enemyName\":\"Scout\",\"boss\":false,\"maxHp\":28,\"shield\":0},"
                + "{\"waveIndex\":2,\"enemyCode\":\"WAVE_ACOLYTE\",\"enemyName\":\"Acolyte\",\"boss\":false,\"maxHp\":36,\"shield\":5},"
                + "{\"waveIndex\":3,\"enemyCode\":\"WAVE_WARDEN\",\"enemyName\":\"Warden\",\"boss\":false,\"maxHp\":45,\"shield\":9},"
                + "{\"waveIndex\":4,\"enemyCode\":\"WAVE_ELITE\",\"enemyName\":\"Elite\",\"boss\":false,\"maxHp\":56,\"shield\":13},"
                + "{\"waveIndex\":5,\"enemyCode\":\"BOSS_DRAGON\",\"enemyName\":\"Lex Dragon\",\"boss\":true,\"maxHp\":100,\"shield\":10}"
                + "]");

        snapshot = new BoardSnapshot();
        snapshot.setRaidSession(raidSession);
        snapshot.setSnapshotNo(1);
        snapshot.setBoardJson("["
                + "[\"W\",\"C\",\"L\",\"X\",\"Y\"],"
                + "[\"Q\",\"A\",\"I\",\"Z\",\"M\"],"
                + "[\"P\",\"C\",\"G\",\"T\",\"E\"],"
                + "[\"R\",\"H\",\"H\",\"O\",\"D\"],"
                + "[\"N\",\"E\",\"T\",\"K\",\"A\"]"
                + "]");

        lenient().when(raidSessionRepository.findByIdForUpdate(200L)).thenReturn(Optional.of(raidSession));
        lenient().when(raidSessionRepository.findById(200L)).thenReturn(Optional.of(raidSession));
        lenient().when(raidSessionRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        lenient().when(gameSessionRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        lenient().when(gameSessionRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(gameSession));
        lenient().when(boardSnapshotRepository.findTopByRaidSessionRaidSessionIdOrderBySnapshotNoDesc(200L))
                .thenReturn(Optional.of(snapshot));
        lenient().when(stageCoreWordRepository.findByStageStageIdOrderByRevealOrderAsc(1L)).thenReturn(List.of());
        lenient().when(vocabularyWordRepository.findAllActiveByVocabularySetId(20L)).thenReturn(List.of());
        lenient().when(wordSubmitEventRepository.findByRaidSessionRaidSessionIdAndIsValidTrue(200L)).thenReturn(List.of());
        lenient().when(coreWordGuessEventRepository.findByRaidSessionRaidSessionIdAndIsCorrectTrue(200L)).thenReturn(List.of());
        lenient().when(wordSubmitEventRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
    }

    private WordPathTileDto tile(int r, int c, String val) {
        WordPathTileDto dto = new WordPathTileDto();
        dto.setRow(r);
        dto.setCol(c);
        dto.setValue(val);
        return dto;
    }

    @Test
    void runtimeStrictlyMasksUnsolvedCoreWordsWithoutLeakingPlaintext() {
        VocabularyWord secretWord = new VocabularyWord();
        secretWord.setWordId(90L);
        secretWord.setWordText("KERNEL");
        secretWord.setNormalizedText("KERNEL");
        secretWord.setMeaningVi("nhan he dieu hanh");
        StageCoreWord cw = new StageCoreWord();
        cw.setStageCoreWordId(501L);
        cw.setRevealOrder(1);
        cw.setWord(secretWord);

        when(stageRepository.findById(1L)).thenReturn(Optional.of(stage));
        when(stageObjectiveRepository.findByStageStageIdOrderBySortOrderAsc(1L)).thenReturn(List.of());
        when(stageCoreWordRepository.findByStageStageIdOrderByRevealOrderAsc(1L)).thenReturn(List.of(cw));

        LexRaidStageRuntimeDto runtime = service.getStageRuntime(1L);
        assertNull(runtime.getCoreWord(), "D-04A: coreWord must be null on public runtime");
        assertNull(runtime.getActiveCoreWord(), "D-04A: activeCoreWord must be null on public runtime");
        assertEquals(6, runtime.getActiveCoreWordLength());
        assertEquals("_ _ _ _ _ _", runtime.getActiveCoreWordMask());
        assertEquals(1, runtime.getCoreWords().size());
        assertNull(runtime.getCoreWords().get(0).getCoreWord());
        assertEquals("_ _ _ _ _ _", runtime.getCoreWords().get(0).getMaskedPattern());
        assertFalse(runtime.getCoreWords().get(0).isSolved());
    }

    @Test
    void submitWordExecutesBossCounterattackPersistsEventsAndTriggersWaveAndDefeat() {
        // 1. Non-lethal submitWord triggers enemy counterattack -> playerHp drops, currentRound=2, BossActionEvent & RaidRound saved
        raidSession.setBossHpRemaining(80);
        raidSession.setPlayerHp(112);
        when(vocabularyWordRepository.findByVocabularySetVocabularySetIdAndNormalizedText(20L, "WATER"))
                .thenReturn(Optional.empty());

        LexRaidSubmitWordRequest req = new LexRaidSubmitWordRequest();
        req.setUserId(10L);
        req.setActionId("act-w1");
        req.setSubmittedWord("WATER");
        req.setPath(List.of(tile(0, 0, "W"), tile(4, 4, "A"), tile(2, 3, "T"), tile(2, 4, "E"), tile(3, 0, "R")));

        LexRaidActionResultDto res = service.submitWord(200L, req);
        assertTrue(res.isAccepted());
        assertFalse(res.isWaveAdvanced());
        assertEquals("BASIC_ATTACK", res.getBossActionType());
        assertEquals(10, res.getBossDamageToPlayer()); // Wave 1 minion = 8 + 1*2 = 10
        assertEquals(102, res.getPlayerHp());
        assertEquals(2, res.getCurrentRound());
        assertEquals(5, res.getMaxTurns());
        assertEquals(4, res.getRemainingTurns());
        verify(bossActionEventRepository, times(1)).save(any(BossActionEvent.class));
        verify(raidRoundRepository, times(1)).save(any(RaidRound.class));

        // 2. Duplicate actionId returns clean idempotent replay WITHOUT extra boss attack or HP loss
        WordSubmitEvent savedEv = new WordSubmitEvent();
        savedEv.setIsValid(true);
        savedEv.setSubmittedWord("WATER");
        savedEv.setDamageValue(27);
        savedEv.setManaGain(2);
        savedEv.setBaseScore(40);
        savedEv.setWordType("GLOBAL");
        savedEv.setActionId("act-w1");
        when(wordSubmitEventRepository.findByRaidSessionRaidSessionIdAndActionId(200L, "act-w1"))
                .thenReturn(Optional.of(savedEv));

        LexRaidActionResultDto replay = service.submitWord(200L, req);
        assertTrue(replay.isReplayed());
        assertEquals(102, replay.getPlayerHp(), "Idempotent replay must not re-apply boss counterattack");
        verify(bossActionEventRepository, times(1)).save(any(BossActionEvent.class));

        // 3. Wave 1 lethal submitWord advances Wave 1 -> Wave 2 with waveAdvanced=true and NO ambush counterattack
        raidSession.setBossHpRemaining(15);
        when(vocabularyWordRepository.findByVocabularySetVocabularySetIdAndNormalizedText(20L, "LIGHT"))
                .thenReturn(Optional.empty());
        LexRaidSubmitWordRequest killWaveReq = new LexRaidSubmitWordRequest();
        killWaveReq.setUserId(10L);
        killWaveReq.setActionId("act-w2");
        killWaveReq.setSubmittedWord("LIGHT");
        killWaveReq.setPath(List.of(tile(0, 2, "L"), tile(1, 2, "I"), tile(2, 2, "G"), tile(3, 2, "H"), tile(2, 3, "T")));

        LexRaidActionResultDto waveRes = service.submitWord(200L, killWaveReq);
        assertTrue(waveRes.isAccepted());
        assertTrue(waveRes.isWaveAdvanced());
        assertEquals(1, waveRes.getPreviousWaveIndex());
        assertEquals(2, waveRes.getWaveIndex());
        assertEquals("WAVE_ENTER", waveRes.getBossActionType());
        assertEquals(0, waveRes.getBossDamageToPlayer());
        assertEquals(36, waveRes.getBossHpRemaining());
    }

    @Test
    void endTurnEnforcesStunGuardMitigationPlayerDeathAndTurnLimitDefeat() {
        // 1. Freeze/stun suppresses enemy attack
        raidSession.setBossStatusesJson("{\"freeze\":1}");
        LexRaidEndTurnRequest stunReq = new LexRaidEndTurnRequest();
        stunReq.setUserId(10L);
        stunReq.setReason("PASS");
        stunReq.setActionId("et-stun-1");

        LexRaidActionResultDto stunned = service.endTurn(200L, stunReq);
        assertEquals("STUNNED", stunned.getBossActionType());
        assertEquals(0, stunned.getBossDamageToPlayer());
        assertEquals(112, stunned.getPlayerHp());
        assertEquals(2, stunned.getCurrentRound());

        // 2. Guard 50% reduces Wave 1 10-dmg hit to 5 dmg
        raidSession.setBossStatusesJson("{\"guard_pct\":50}");
        stunReq.setActionId("et-guard-2");
        LexRaidActionResultDto guarded = service.endTurn(200L, stunReq);
        assertEquals(5, guarded.getBossDamageToPlayer());
        assertEquals(107, guarded.getPlayerHp());
        assertEquals(3, guarded.getCurrentRound());

        // 3. Turn limit exceeded (maxTurns = 5; advance rounds 3->4->5->6) triggers authoritative LOST
        when(userStageProgressRepository.findByUserUserIdAndStageStageId(10L, 1L)).thenReturn(Optional.empty());
        stunReq.setActionId("et-round-3");
        service.endTurn(200L, stunReq); // round 3 -> 4
        stunReq.setActionId("et-round-4");
        service.endTurn(200L, stunReq); // round 4 -> 5
        stunReq.setActionId("et-round-5");
        LexRaidActionResultDto timeoutDefeat = service.endTurn(200L, stunReq); // round 5 -> 6 (> 5 maxTurns!)
        assertEquals("LOST", timeoutDefeat.getRaidStatus());
        assertEquals("TURN_LIMIT_EXCEEDED", timeoutDefeat.getDefeatedBy());
        assertEquals("COMPLETED", gameSession.getStatus());
        assertEquals("LOST", gameSession.getResultCode());
    }

    @Test
    void practiceModeAwardsZeroXpZeroCoinsAndStartSessionAutoAbandonsStaleActiveRun() {
        // 1. Practice Mode awards 0 XP and 0 Coins even on WON with high verified score
        raidSession.setPlayMode("PRACTICE");
        raidSession.setWaveIndex(5);
        raidSession.setTotalWaves(5);
        raidSession.setBossHpRemaining(0);
        WordSubmitEvent validEv = new WordSubmitEvent();
        validEv.setBaseScore(350);
        validEv.setIsValid(true);
        when(wordSubmitEventRepository.findByRaidSessionRaidSessionIdAndIsValidTrue(200L)).thenReturn(List.of(validEv));
        when(userStageProgressRepository.findByUserUserIdAndStageStageId(10L, 1L)).thenReturn(Optional.empty());

        LexRaidSessionDto finished = service.finishSession(200L, null, 10L);
        assertEquals("WON", finished.getResultCode());
        assertEquals(0, finished.getXpEarned(), "D-01A: Practice Mode must award 0 XP");
        assertEquals(0, finished.getCoinsEarned(), "D-01A: Practice Mode must award 0 Coins");
        verify(rpgProgressionService, never()).applyReward(any(), anyInt(), anyInt());

        // 2. Starting a new session auto-abandons any existing ACTIVE RaidSession for that user (D-15)
        GameSession oldGs = new GameSession();
        oldGs.setGameSessionId(77L);
        oldGs.setStatus("IN_PROGRESS");
        RaidSession oldRs = new RaidSession();
        oldRs.setRaidSessionId(88L);
        oldRs.setStatus("ACTIVE");
        oldRs.setGameSession(oldGs);

        GameMode mode = new GameMode();
        mode.setCode("CAMPAIGN");
        mode.setGame(stage.getGame());

        when(userRepository.findById(10L)).thenReturn(Optional.of(user));
        when(stageRepository.findById(1L)).thenReturn(Optional.of(stage));
        when(stageRepository.findByStatusOrderByChapterNoAscStageNoAsc("ACTIVE")).thenReturn(List.of(stage));
        when(heroOwnershipRepository.existsByUserUserIdAndHeroCode(10L, "warrior")).thenReturn(true);
        when(gameModeRepository.findByGame_CodeAndCodeIgnoreCase("LEX_RAID", "CAMPAIGN")).thenReturn(Optional.of(mode));
        when(raidSessionRepository.findByGameSessionUserUserIdAndStatus(10L, "ACTIVE")).thenReturn(List.of(oldRs));
        when(raidSessionRepository.save(any())).thenAnswer(inv -> {
            RaidSession rs = inv.getArgument(0);
            if (rs.getRaidSessionId() == null) rs.setRaidSessionId(201L);
            return rs;
        });

        LexRaidSessionStartRequest startReq = new LexRaidSessionStartRequest();
        startReq.setUserId(10L);
        startReq.setStageId(1L);
        startReq.setPlayMode("CAMPAIGN");

        LexRaidSessionDto started = service.startSession(startReq);
        assertEquals(201L, started.getRaidSessionId());
        assertEquals("ABANDONED", oldRs.getStatus());
        assertEquals("ABANDONED", oldGs.getStatus());
        assertNull(oldGs.getResultCode(), "SQL CHECK CK_game_sessions_result_code requires null/WON/LOST/DRAW");
    }

    @Test
    void raidDiscoveryNeverPromotesWordToMasteredWithoutRecall() {
        VocabularyWord topicWord = new VocabularyWord();
        topicWord.setWordId(55L);
        topicWord.setWordText("CACHE");
        topicWord.setNormalizedText("CACHE");
        topicWord.setMeaningVi("bo nho dem");

        UserWordMastery existing = new UserWordMastery();
        existing.setUser(user);
        existing.setWord(topicWord);
        existing.setTimesSeen(6);
        existing.setTimesFound(6);
        existing.setTimesGuessed(0);
        existing.setTimesReviewed(0);
        existing.setTimesAnsweredCorrect(0);
        existing.setMasteryScore(java.math.BigDecimal.valueOf(38));
        existing.setMasteryState("FOUND");

        when(vocabularyWordRepository.findByVocabularySetVocabularySetIdAndNormalizedText(20L, "CACHE"))
                .thenReturn(Optional.of(topicWord));
        when(userWordMasteryRepository.findByUserUserIdAndWordWordId(10L, 55L))
                .thenReturn(Optional.of(existing));

        LexRaidSubmitWordRequest req = new LexRaidSubmitWordRequest();
        req.setUserId(10L);
        req.setSubmittedWord("CACHE");
        req.setPath(List.of(tile(0, 1, "C"), tile(1, 1, "A"), tile(2, 1, "C"), tile(3, 1, "H"), tile(2, 4, "E")));

        service.submitWord(200L, req);

        ArgumentCaptor<UserWordMastery> captor = ArgumentCaptor.forClass(UserWordMastery.class);
        verify(userWordMasteryRepository).save(captor.capture());
        assertEquals("FOUND", captor.getValue().getMasteryState(), "D-03: Raid discovery must NEVER auto-promote to MASTERED");
        assertTrue(captor.getValue().getMasteryScore().intValue() <= 40);
    }

    @Test
    void expiredSessionAutoAbandonsAndRejectsFurtherCombatActions() throws Exception {
        // Simulate session started 65 minutes ago (> 60 min TTL)
        java.lang.reflect.Field startedAtField = RaidSession.class.getDeclaredField("startedAt");
        startedAtField.setAccessible(true);
        startedAtField.set(raidSession, LocalDateTime.now().minusMinutes(65));

        LexRaidEndTurnRequest req = new LexRaidEndTurnRequest();
        req.setUserId(10L);
        req.setActionId("et-expired-1");
        LexRaidActionResultDto res = service.endTurn(200L, req);

        assertFalse(res.isAccepted());
        assertEquals("ABANDONED", raidSession.getStatus());
        assertEquals("ABANDONED", gameSession.getStatus());
        verify(bossActionEventRepository, never()).save(any());
    }

    @Test
    void endTurnEnforcesActionIdIdempotencyIncludingTerminalDefeatAndDistinctActions() {
        Map<String, BossActionEvent> storedBossEvents = new LinkedHashMap<>();
        Map<Integer, RaidRound> storedRounds = new LinkedHashMap<>();
        when(bossActionEventRepository.save(any(BossActionEvent.class))).thenAnswer(inv -> {
            BossActionEvent ev = inv.getArgument(0);
            if (ev.getActionId() != null) storedBossEvents.put(ev.getActionId(), ev);
            return ev;
        });
        when(bossActionEventRepository.findByRaidSessionRaidSessionIdAndActionId(eq(200L), anyString()))
                .thenAnswer(inv -> Optional.ofNullable(storedBossEvents.get(inv.getArgument(1))));
        when(raidRoundRepository.save(any(RaidRound.class))).thenAnswer(inv -> {
            RaidRound rr = inv.getArgument(0);
            storedRounds.put(rr.getRoundNo(), rr);
            return rr;
        });
        when(raidRoundRepository.findByRaidSessionRaidSessionIdAndRoundNo(eq(200L), anyInt()))
                .thenAnswer(inv -> Optional.ofNullable(storedRounds.get(inv.getArgument(1))));

        // B4 Test 1: Duplicate end-turn with same actionId executes boss counterattack ONCE
        LexRaidEndTurnRequest turn1 = new LexRaidEndTurnRequest();
        turn1.setUserId(10L);
        turn1.setReason("PASS");
        turn1.setActionId("end-turn-1");

        LexRaidActionResultDto first = service.endTurn(200L, turn1);
        assertTrue(first.isAccepted());
        assertFalse(first.isReplayed());
        assertEquals("BASIC_ATTACK", first.getBossActionType());
        assertEquals(10, first.getBossDamageToPlayer());
        assertEquals(102, first.getPlayerHp());
        assertEquals(2, first.getCurrentRound());

        LexRaidActionResultDto retry = service.endTurn(200L, turn1);
        assertTrue(retry.isAccepted());
        assertTrue(retry.isReplayed());
        assertEquals("BASIC_ATTACK", retry.getBossActionType());
        assertEquals(10, retry.getBossDamageToPlayer());
        assertEquals(102, retry.getPlayerHp(), "Duplicate end-turn must NOT deduct Player HP twice");
        assertEquals(2, retry.getCurrentRound(), "Duplicate end-turn must NOT increment round twice");
        verify(bossActionEventRepository, times(1)).save(any(BossActionEvent.class));
        verify(raidRoundRepository, times(1)).save(any(RaidRound.class));

        // B4 Test 3: Distinct actionId executes as a separate turn
        LexRaidEndTurnRequest turn2 = new LexRaidEndTurnRequest();
        turn2.setUserId(10L);
        turn2.setReason("TIMEOUT");
        turn2.setActionId("end-turn-2");

        LexRaidActionResultDto second = service.endTurn(200L, turn2);
        assertTrue(second.isAccepted());
        assertFalse(second.isReplayed());
        assertEquals("TIMEOUT_STRIKE", second.getBossActionType());
        assertEquals(92, second.getPlayerHp());
        assertEquals(3, second.getCurrentRound());
        verify(bossActionEventRepository, times(2)).save(any(BossActionEvent.class));

        // Terminal defeat retry: fatal end-turn retried with same actionId replays cleanly without double finalization
        raidSession.setPlayerHp(5);
        when(userStageProgressRepository.findByUserUserIdAndStageStageId(10L, 1L)).thenReturn(Optional.empty());
        LexRaidEndTurnRequest fatalTurn = new LexRaidEndTurnRequest();
        fatalTurn.setUserId(10L);
        fatalTurn.setReason("PASS");
        fatalTurn.setActionId("end-turn-fatal");

        LexRaidActionResultDto fatalRes = service.endTurn(200L, fatalTurn);
        assertTrue(fatalRes.isAccepted());
        assertFalse(fatalRes.isReplayed());
        assertEquals("LOST", fatalRes.getRaidStatus());
        assertEquals("PLAYER_HP_ZERO", fatalRes.getDefeatedBy());
        assertEquals(0, fatalRes.getPlayerHp());

        LexRaidActionResultDto fatalReplay = service.endTurn(200L, fatalTurn);
        assertTrue(fatalReplay.isAccepted());
        assertTrue(fatalReplay.isReplayed());
        assertEquals("LOST", fatalReplay.getRaidStatus());
        assertEquals("PLAYER_HP_ZERO", fatalReplay.getDefeatedBy());
        verify(bossActionEventRepository, times(3)).save(any(BossActionEvent.class));

        // New distinct actionId after terminal LOST is strictly rejected
        LexRaidEndTurnRequest afterClosed = new LexRaidEndTurnRequest();
        afterClosed.setUserId(10L);
        afterClosed.setActionId("end-turn-after-loss");
        LexRaidActionResultDto rejected = service.endTurn(200L, afterClosed);
        assertFalse(rejected.isAccepted());
        assertFalse(rejected.isReplayed());
    }

    @Test
    void waveTransitionsSameRoundSkillKillUpsertAndFinalBossKillPreventDoubleAwardOrDeadBossHits() {
        Map<Integer, RaidRound> storedRounds = new LinkedHashMap<>();
        when(raidRoundRepository.save(any(RaidRound.class))).thenAnswer(inv -> {
            RaidRound rr = inv.getArgument(0);
            storedRounds.put(rr.getRoundNo(), rr);
            return rr;
        });
        when(raidRoundRepository.findByRaidSessionRaidSessionIdAndRoundNo(eq(200L), anyInt()))
                .thenAnswer(inv -> Optional.ofNullable(storedRounds.get(inv.getArgument(1))));

        // ISSUE-P7-02: Killing Wave 1 with castSkill in Round 1 + endTurn in Round 1 upserts ONE RaidRound(roundNo=1)
        raidSession.setWaveIndex(1);
        raidSession.setBossHpRemaining(10);
        raidSession.setManaValue(6);
        when(heroOwnershipRepository.existsByUserUserIdAndHeroCode(10L, "warrior")).thenReturn(true);
        UserSkillUnlock knightSlash = new UserSkillUnlock();
        knightSlash.setSkillCode("knight_slash");
        knightSlash.setSkillLevel(1);
        UserSkillUnlock slash = new UserSkillUnlock();
        slash.setSkillCode("heavy_slash");
        slash.setSkillLevel(1);
        when(skillUnlockRepository.findByUserUserIdAndSkillCode(10L, "knight_slash")).thenReturn(Optional.of(knightSlash));
        when(skillUnlockRepository.findByUserUserIdAndSkillCode(10L, "heavy_slash")).thenReturn(Optional.of(slash));
        UserHeroLoadout loadout = new UserHeroLoadout();
        loadout.setActiveSlotsJson("[\"knight_slash\",\"heavy_slash\"]");
        when(heroLoadoutRepository.findByUserIdAndHeroCode(10L, "warrior")).thenReturn(Optional.of(loadout));

        LexRaidCastSkillRequest skillKill = new LexRaidCastSkillRequest();
        skillKill.setUserId(10L);
        skillKill.setSkillCode("heavy_slash");
        skillKill.setActionId("skill-wave1-kill");

        LexRaidActionResultDto wave1Clear = service.castSkill(200L, skillKill);
        assertTrue(wave1Clear.isAccepted());
        assertTrue(wave1Clear.isWaveAdvanced());
        assertEquals(2, wave1Clear.getWaveIndex());
        assertEquals(1, wave1Clear.getCurrentRound());
        assertEquals(1, storedRounds.size());

        LexRaidEndTurnRequest sameRoundEnd = new LexRaidEndTurnRequest();
        sameRoundEnd.setUserId(10L);
        sameRoundEnd.setReason("PASS");
        sameRoundEnd.setActionId("same-round-end-1");
        LexRaidActionResultDto afterSameRoundEnd = service.endTurn(200L, sameRoundEnd);
        assertTrue(afterSameRoundEnd.isAccepted());
        assertEquals(2, afterSameRoundEnd.getCurrentRound());
        assertEquals(1, storedRounds.size(), "ISSUE-P7-02: Round 1 must upsert instead of inserting duplicate row");
        assertTrue(storedRounds.get(1).getDamageDealt() > 0 && storedRounds.get(1).getDamageTaken() > 0);

        // B3 #5 & #6: Wave 4 -> Wave 5 -> Kill Final Boss on final turn (maxTurns=5) => VICTORY, NO counterattack, NO double award
        raidSession.setWaveIndex(4);
        raidSession.setBossHpRemaining(10);
        raidSession.setBossShieldRemaining(0);
        raidSession.setCurrentRound(4);
        when(vocabularyWordRepository.findByVocabularySetVocabularySetIdAndNormalizedText(20L, "WATER"))
                .thenReturn(Optional.empty());
        LexRaidSubmitWordRequest wave4Kill = new LexRaidSubmitWordRequest();
        wave4Kill.setUserId(10L);
        wave4Kill.setActionId("act-wave4-kill");
        wave4Kill.setSubmittedWord("WATER");
        wave4Kill.setPath(List.of(tile(0, 0, "W"), tile(4, 4, "A"), tile(2, 3, "T"), tile(2, 4, "E"), tile(3, 0, "R")));

        LexRaidActionResultDto w4Res = service.submitWord(200L, wave4Kill);
        assertTrue(w4Res.isWaveAdvanced());
        assertEquals(5, w4Res.getWaveIndex());
        assertEquals(5, w4Res.getCurrentRound());
        assertEquals("ACTIVE", w4Res.getRaidStatus());

        // Final turn (round 5 of 5): killing final Wave 5 boss -> WON cleanly without turn-limit defeat
        raidSession.setBossHpRemaining(10);
        raidSession.setBossShieldRemaining(0);
        List<WordSubmitEvent> savedWordEvents = new ArrayList<>();
        when(wordSubmitEventRepository.save(any(WordSubmitEvent.class))).thenAnswer(inv -> {
            WordSubmitEvent ev = inv.getArgument(0);
            savedWordEvents.add(ev);
            return ev;
        });
        when(wordSubmitEventRepository.findByRaidSessionRaidSessionIdAndIsValidTrue(200L))
                .thenAnswer(inv -> savedWordEvents.stream().filter(e -> Boolean.TRUE.equals(e.getIsValid())).toList());
        when(wordSubmitEventRepository.findByRaidSessionRaidSessionIdAndActionId(eq(200L), anyString()))
                .thenAnswer(inv -> {
                    String aid = inv.getArgument(1);
                    return savedWordEvents.stream().filter(e -> aid.equals(e.getActionId())).findFirst();
                });
        when(vocabularyWordRepository.findByVocabularySetVocabularySetIdAndNormalizedText(20L, "LIGHT"))
                .thenReturn(Optional.empty());
        when(userStageProgressRepository.findByUserUserIdAndStageStageId(10L, 1L)).thenReturn(Optional.empty());
        when(rpgProgressionService.calculateLexRaidXp(eq(true), anyInt())).thenReturn(80);
        when(rpgProgressionService.calculateLexRaidCoins(eq(true), anyInt())).thenReturn(20);

        LexRaidSubmitWordRequest winReq = new LexRaidSubmitWordRequest();
        winReq.setUserId(10L);
        winReq.setActionId("act-wave5-win");
        winReq.setSubmittedWord("LIGHT");
        winReq.setPath(List.of(tile(0, 2, "L"), tile(1, 2, "I"), tile(2, 2, "G"), tile(3, 2, "H"), tile(2, 3, "T")));

        LexRaidActionResultDto winRes = service.submitWord(200L, winReq);
        assertTrue(winRes.isAccepted());
        assertEquals("WON", winRes.getRaidStatus());
        assertEquals(0, winRes.getBossDamageToPlayer(), "Final killing blow must not receive posthumous boss counterattack");
        verify(rpgProgressionService, times(1)).applyReward(eq(user), eq(80), eq(20));

        // Retrying exact winning blow actionId returns clean replay WITHOUT double reward
        LexRaidActionResultDto winReplay = service.submitWord(200L, winReq);
        assertTrue(winReplay.isReplayed());
        assertEquals("WON", winReplay.getRaidStatus());
        verify(rpgProgressionService, times(1)).applyReward(any(), anyInt(), anyInt());

        // Attacking dead boss with a brand-new actionId is rejected
        LexRaidSubmitWordRequest deadHit = new LexRaidSubmitWordRequest();
        deadHit.setUserId(10L);
        deadHit.setActionId("act-after-win");
        deadHit.setSubmittedWord("STACK");
        deadHit.setPath(List.of(tile(0, 0, "W")));
        LexRaidActionResultDto deadRes = service.submitWord(200L, deadHit);
        assertFalse(deadRes.isAccepted());
        assertFalse(deadRes.isReplayed());
    }

    @Test
    void syncSessionNeverAllowsClientToInjectForgedBoardIntoBoardSnapshots() {
        LexRaidSessionSyncRequest tamper = new LexRaidSessionSyncRequest();
        tamper.setCurrentRound(99);
        tamper.setBoardJson("[[\"A\",\"B\",\"C\",\"D\",\"E\"]]");

        LexRaidSessionDto synced = service.syncSession(200L, tamper, "MANUAL_SAVE", 10L);
        assertEquals(1, synced.getCurrentRound());
        verify(boardSnapshotRepository, never()).save(any(BoardSnapshot.class));
    }

    @Test
    void guessCoreWordWrongRetryEnforcesSinglePenaltyCounterattackAndEvent() {
        VocabularyWord word1 = new VocabularyWord();
        word1.setWordId(91L);
        word1.setWordText("KERNEL");
        word1.setNormalizedText("KERNEL");
        word1.setMeaningVi("nhan he thong");
        StageCoreWord cw1 = new StageCoreWord();
        cw1.setStageCoreWordId(601L);
        cw1.setRevealOrder(1);
        cw1.setWord(word1);
        cw1.setBonusDamage(40);
        cw1.setBonusXp(25);
        when(stageCoreWordRepository.findByStageStageIdOrderByRevealOrderAsc(1L)).thenReturn(List.of(cw1));

        Map<String, CoreWordGuessEvent> storedGuesses = new LinkedHashMap<>();
        when(coreWordGuessEventRepository.save(any(CoreWordGuessEvent.class))).thenAnswer(inv -> {
            CoreWordGuessEvent ev = inv.getArgument(0);
            if (ev.getActionId() != null) storedGuesses.put(ev.getActionId(), ev);
            return ev;
        });
        when(coreWordGuessEventRepository.findByRaidSessionRaidSessionIdAndActionId(eq(200L), anyString()))
                .thenAnswer(inv -> Optional.ofNullable(storedGuesses.get(inv.getArgument(1))));
        when(bossActionEventRepository.save(any(BossActionEvent.class))).thenAnswer(inv -> inv.getArgument(0));

        raidSession.setBossShieldRemaining(10);
        raidSession.setPlayerHp(112);

        LexRaidGuessCoreWordRequest wrongReq = new LexRaidGuessCoreWordRequest();
        wrongReq.setUserId(10L);
        wrongReq.setStageCoreWordId(601L);
        wrongReq.setGuessedWord("WRONGGUESS");
        wrongReq.setActionId("guess-wrong-1");

        LexRaidActionResultDto first = service.guessCoreWord(200L, wrongReq);
        assertFalse(first.isAccepted());
        assertFalse(first.isReplayed());
        assertEquals(15, first.getBossShieldRemaining(), "Wrong guess applies +5 shield penalty once");
        assertEquals(10, first.getBossDamageToPlayer());
        assertEquals(102, first.getPlayerHp());
        assertEquals(2, first.getCurrentRound());

        // Retry with exact same actionId -> zero extra penalty, zero extra counterattack, zero duplicate event
        LexRaidActionResultDto retry = service.guessCoreWord(200L, wrongReq);
        assertFalse(retry.isAccepted());
        assertTrue(retry.isReplayed());
        assertEquals(5, retry.getShieldDamage());
        assertEquals(15, retry.getBossShieldRemaining(), "Retry must NOT apply a second +5 shield penalty");
        assertEquals(102, retry.getPlayerHp(), "Retry must NOT trigger a second Boss counterattack");
        assertEquals(2, retry.getCurrentRound(), "Retry must NOT advance round again");
        assertEquals(10, retry.getBossDamageToPlayer());
        verify(coreWordGuessEventRepository, times(1)).save(any(CoreWordGuessEvent.class));
        verify(bossActionEventRepository, times(1)).save(any(BossActionEvent.class));
        verify(raidRoundRepository, times(1)).save(any(RaidRound.class));
    }

    @Test
    void guessCoreWordCorrectRetryAfterAdvancingCoreWordReplaysWithoutPenalizingNextWord() {
        VocabularyWord word1 = new VocabularyWord();
        word1.setWordId(91L);
        word1.setWordText("LEARN");
        word1.setNormalizedText("LEARN");
        word1.setMeaningVi("hoc");
        StageCoreWord cw1 = new StageCoreWord();
        cw1.setStageCoreWordId(601L);
        cw1.setRevealOrder(1);
        cw1.setWord(word1);
        cw1.setBonusDamage(40);
        cw1.setBonusXp(25);

        VocabularyWord word2 = new VocabularyWord();
        word2.setWordId(92L);
        word2.setWordText("STACK");
        word2.setNormalizedText("STACK");
        word2.setMeaningVi("ngan xep");
        StageCoreWord cw2 = new StageCoreWord();
        cw2.setStageCoreWordId(602L);
        cw2.setRevealOrder(2);
        cw2.setWord(word2);
        cw2.setBonusDamage(45);
        cw2.setBonusXp(30);

        when(stageCoreWordRepository.findByStageStageIdOrderByRevealOrderAsc(1L)).thenReturn(List.of(cw1, cw2));
        when(userWordMasteryRepository.findByUserUserIdAndWordWordId(10L, 91L)).thenReturn(Optional.empty());
        when(userStageProgressRepository.findByUserUserIdAndStageStageId(10L, 1L)).thenReturn(Optional.empty());

        Map<String, CoreWordGuessEvent> storedGuesses = new LinkedHashMap<>();
        when(coreWordGuessEventRepository.save(any(CoreWordGuessEvent.class))).thenAnswer(inv -> {
            CoreWordGuessEvent ev = inv.getArgument(0);
            if (ev.getActionId() != null) storedGuesses.put(ev.getActionId(), ev);
            return ev;
        });
        when(coreWordGuessEventRepository.findByRaidSessionRaidSessionIdAndActionId(eq(200L), anyString()))
                .thenAnswer(inv -> Optional.ofNullable(storedGuesses.get(inv.getArgument(1))));
        when(bossActionEventRepository.save(any(BossActionEvent.class))).thenAnswer(inv -> inv.getArgument(0));

        raidSession.setBossHpRemaining(200);
        raidSession.setBossShieldRemaining(20);
        raidSession.setPlayerHp(112);

        LexRaidGuessCoreWordRequest correctReq = new LexRaidGuessCoreWordRequest();
        correctReq.setUserId(10L);
        correctReq.setStageCoreWordId(601L);
        correctReq.setGuessedWord("LEARN");
        correctReq.setActionId("guess-ok-1");

        LexRaidActionResultDto first = service.guessCoreWord(200L, correctReq);
        assertTrue(first.isAccepted());
        assertFalse(first.isReplayed());
        assertTrue(first.isCoreSolved());
        assertEquals(602L, first.getActiveStageCoreWordId(), "Active core word must advance to CW2");
        assertEquals(0, first.getBossShieldRemaining());
        int hpAfterFirst = first.getBossHpRemaining();
        int playerHpAfterFirst = first.getPlayerHp();

        // Retry exact same correct request AFTER active core word advanced to CW2 ("STACK")
        LexRaidActionResultDto retry = service.guessCoreWord(200L, correctReq);
        assertTrue(retry.isAccepted(), "Retry of solved Core Word must replay original accepted=true");
        assertTrue(retry.isReplayed());
        assertTrue(retry.isCoreSolved());
        assertEquals(first.getDamageDealt(), retry.getDamageDealt());
        assertEquals(0, retry.getBossShieldRemaining(), "Must NOT penalize against next Core Word");
        assertEquals(hpAfterFirst, retry.getBossHpRemaining(), "Must NOT deal extra damage");
        assertEquals(playerHpAfterFirst, retry.getPlayerHp(), "Must NOT trigger extra Boss counterattack");
        assertEquals(602L, retry.getActiveStageCoreWordId());
        verify(coreWordGuessEventRepository, times(1)).save(any(CoreWordGuessEvent.class));
        verify(userWordMasteryRepository, times(1)).save(any(UserWordMastery.class));
        verify(bossActionEventRepository, times(1)).save(any(BossActionEvent.class));

        // Distinct actionId targeting CW2 executes normally as a second action
        LexRaidGuessCoreWordRequest secondDistinct = new LexRaidGuessCoreWordRequest();
        secondDistinct.setUserId(10L);
        secondDistinct.setStageCoreWordId(602L);
        secondDistinct.setGuessedWord("STACK");
        secondDistinct.setActionId("guess-ok-2");
        when(userWordMasteryRepository.findByUserUserIdAndWordWordId(10L, 92L)).thenReturn(Optional.empty());

        LexRaidActionResultDto secondRes = service.guessCoreWord(200L, secondDistinct);
        assertTrue(secondRes.isAccepted());
        assertFalse(secondRes.isReplayed());
        assertTrue(secondRes.getBossHpRemaining() < hpAfterFirst);
        verify(coreWordGuessEventRepository, times(2)).save(any(CoreWordGuessEvent.class));
    }

    @Test
    void missingBlankOrOversizedActionIdRejectedWithHttp400AndZeroCombatMutation() throws Exception {
        // Service-level validation checks (missing, blank, >80 chars) -> zero mutation
        LexRaidEndTurnRequest missingEnd = new LexRaidEndTurnRequest();
        missingEnd.setUserId(10L);
        missingEnd.setReason("PASS");
        assertThrows(IllegalArgumentException.class, () -> service.endTurn(200L, missingEnd));

        LexRaidEndTurnRequest blankEnd = new LexRaidEndTurnRequest();
        blankEnd.setUserId(10L);
        blankEnd.setActionId("   ");
        assertThrows(IllegalArgumentException.class, () -> service.endTurn(200L, blankEnd));

        LexRaidEndTurnRequest longEnd = new LexRaidEndTurnRequest();
        longEnd.setUserId(10L);
        longEnd.setActionId("a".repeat(81));
        assertThrows(IllegalArgumentException.class, () -> service.endTurn(200L, longEnd));

        LexRaidGuessCoreWordRequest missingGuess = new LexRaidGuessCoreWordRequest();
        missingGuess.setUserId(10L);
        missingGuess.setStageCoreWordId(601L);
        missingGuess.setGuessedWord("LEARN");
        assertThrows(IllegalArgumentException.class, () -> service.guessCoreWord(200L, missingGuess));

        LexRaidGuessCoreWordRequest longGuess = new LexRaidGuessCoreWordRequest();
        longGuess.setUserId(10L);
        longGuess.setStageCoreWordId(601L);
        longGuess.setGuessedWord("LEARN");
        longGuess.setActionId("g".repeat(81));
        assertThrows(IllegalArgumentException.class, () -> service.guessCoreWord(200L, longGuess));

        // Verify ZERO combat mutation occurred
        assertEquals(112, raidSession.getPlayerHp());
        assertEquals(1, raidSession.getCurrentRound());
        verify(bossActionEventRepository, never()).save(any());
        verify(coreWordGuessEventRepository, never()).save(any());

        // HTTP Controller validation check (standalone MockMvc -> HTTP 400 Bad Request)
        org.springframework.test.web.servlet.MockMvc mvc =
                org.springframework.test.web.servlet.setup.MockMvcBuilders
                        .standaloneSetup(new org.example.controller.LexRaidController(service))
                        .build();
        var auth = new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(
                new org.example.security.AuthenticatedUserPrincipal(10L, "hero10", "USER"),
                null,
                List.of()
        );

        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .post("/api/v1/lex-raid/sessions/200/end-turn")
                        .principal(auth)
                        .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"PASS\"}"))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isBadRequest())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.success").value(false));

        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .post("/api/v1/lex-raid/sessions/200/guess-core-word")
                        .principal(auth)
                        .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                        .content("{\"stageCoreWordId\":601,\"guessedWord\":\"LEARN\"}"))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isBadRequest())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.success").value(false));

        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .post("/api/v1/lex-raid/sessions/200/guess-core-word")
                        .principal(auth)
                        .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                        .content("{\"stageCoreWordId\":601,\"guessedWord\":\"LEARN\",\"actionId\":\"   \"}"))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isBadRequest())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.success").value(false));

        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .post("/api/v1/lex-raid/sessions/200/guess-core-word")
                        .principal(auth)
                        .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                        .content("{\"stageCoreWordId\":601,\"guessedWord\":\"LEARN\",\"actionId\":\"" + "z".repeat(81) + "\"}"))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isBadRequest())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.success").value(false));

        // PO Decision 1: submitWord.actionId remains optional (null allowed), but blank whitespace or >80 chars rejected
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .post("/api/v1/lex-raid/sessions/200/submit-word")
                        .principal(auth)
                        .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                        .content("{\"submittedWord\":\"WATER\",\"actionId\":\"" + "x".repeat(81) + "\"}"))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isBadRequest())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.success").value(false));

        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .post("/api/v1/lex-raid/sessions/200/submit-word")
                        .principal(auth)
                        .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                        .content("{\"submittedWord\":\"WATER\",\"actionId\":\"   \"}"))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isBadRequest())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.success").value(false));

        // Optional submitWord.actionId omitted -> still accepted through controller validation (PO Decision 1)
        when(vocabularyWordRepository.findByVocabularySetVocabularySetIdAndNormalizedText(20L, "WATER"))
                .thenReturn(Optional.empty());
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .post("/api/v1/lex-raid/sessions/200/submit-word")
                        .principal(auth)
                        .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                        .content("{\"submittedWord\":\"WATER\",\"path\":["
                                + "{\"row\":0,\"col\":0,\"letter\":\"W\"},"
                                + "{\"row\":4,\"col\":4,\"letter\":\"A\"},"
                                + "{\"row\":2,\"col\":3,\"letter\":\"T\"},"
                                + "{\"row\":2,\"col\":4,\"letter\":\"E\"},"
                                + "{\"row\":3,\"col\":0,\"letter\":\"R\"}]}"))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("$.success").value(true));
    }

    @Test
    void guessCoreWordWaveAdvanceReplayPreservesWaveMetadataAndSingleMutation() {
        // Test D1: Correct guess advances Wave 1 -> Wave 2, then retry with actionId "test-wave-replay-001"
        VocabularyWord word1 = new VocabularyWord();
        word1.setWordId(91L);
        word1.setWordText("LEARN");
        word1.setNormalizedText("LEARN");
        word1.setMeaningVi("hoc");
        StageCoreWord cw1 = new StageCoreWord();
        cw1.setStageCoreWordId(601L);
        cw1.setRevealOrder(1);
        cw1.setWord(word1);
        cw1.setBonusDamage(40);
        cw1.setBonusXp(25);

        VocabularyWord word2 = new VocabularyWord();
        word2.setWordId(92L);
        word2.setWordText("STACK");
        word2.setNormalizedText("STACK");
        word2.setMeaningVi("ngan xep");
        StageCoreWord cw2 = new StageCoreWord();
        cw2.setStageCoreWordId(602L);
        cw2.setRevealOrder(2);
        cw2.setWord(word2);
        cw2.setBonusDamage(45);
        cw2.setBonusXp(30);

        when(stageCoreWordRepository.findByStageStageIdOrderByRevealOrderAsc(1L)).thenReturn(List.of(cw1, cw2));
        when(userWordMasteryRepository.findByUserUserIdAndWordWordId(10L, 91L)).thenReturn(Optional.empty());
        when(userStageProgressRepository.findByUserUserIdAndStageStageId(10L, 1L)).thenReturn(Optional.empty());

        Map<String, CoreWordGuessEvent> storedGuesses = new LinkedHashMap<>();
        when(coreWordGuessEventRepository.save(any(CoreWordGuessEvent.class))).thenAnswer(inv -> {
            CoreWordGuessEvent ev = inv.getArgument(0);
            if (ev.getActionId() != null) storedGuesses.put(ev.getActionId(), ev);
            return ev;
        });
        when(coreWordGuessEventRepository.findByRaidSessionRaidSessionIdAndActionId(eq(200L), anyString()))
                .thenAnswer(inv -> Optional.ofNullable(storedGuesses.get(inv.getArgument(1))));

        raidSession.setWaveIndex(1);
        raidSession.setTotalWaves(5);
        raidSession.setBossHpRemaining(20);
        raidSession.setBossShieldRemaining(5);
        raidSession.setComboCount(2);
        raidSession.setTotalScore(50);
        raidSession.setPlayerHp(112);
        raidSession.setCurrentRound(1);

        LexRaidGuessCoreWordRequest req = new LexRaidGuessCoreWordRequest();
        req.setUserId(10L);
        req.setStageCoreWordId(601L);
        req.setGuessedWord("LEARN");
        req.setActionId("test-wave-replay-001");

        LexRaidActionResultDto first = service.guessCoreWord(200L, req);
        assertTrue(first.isAccepted());
        assertFalse(first.isReplayed());
        assertTrue(first.isCoreSolved());
        assertTrue(first.isWaveAdvanced(), "Original guess must advance Wave 1 -> Wave 2");
        assertEquals(1, first.getPreviousWaveIndex());
        assertEquals(2, first.getWaveIndex());
        assertEquals("WAVE_ENTER", first.getBossActionType());
        assertEquals(0, first.getBossDamageToPlayer());
        assertEquals("ACTIVE", first.getRaidStatus());
        assertNull(first.getDefeatedBy());

        int scoreAfterFirst = raidSession.getTotalScore();
        int comboAfterFirst = raidSession.getComboCount();
        int playerHpAfterFirst = raidSession.getPlayerHp();
        int bossHpAfterFirst = raidSession.getBossHpRemaining();
        int roundAfterFirst = raidSession.getCurrentRound();
        assertTrue(scoreAfterFirst > 50);
        assertNotNull(storedGuesses.get("test-wave-replay-001").getOutcomeMetaJson());

        // Retry exact same request with same actionId
        LexRaidActionResultDto retry = service.guessCoreWord(200L, req);
        assertTrue(retry.isAccepted());
        assertTrue(retry.isReplayed(), "Retry must report replayed=true");
        assertTrue(retry.isCoreSolved());
        assertEquals(first.isWaveAdvanced(), retry.isWaveAdvanced(), "Replay must preserve waveAdvanced=true");
        assertEquals(first.getPreviousWaveIndex(), retry.getPreviousWaveIndex(), "Replay must preserve previousWaveIndex=1");
        assertEquals(first.getWaveIndex(), retry.getWaveIndex(), "Replay must preserve waveIndex=2");
        assertEquals(first.getBossActionType(), retry.getBossActionType(), "Replay must preserve bossActionType=WAVE_ENTER");
        assertEquals(0, retry.getBossDamageToPlayer());
        assertEquals(first.getDamageDealt(), retry.getDamageDealt());
        assertEquals(first.getScoreGain(), retry.getScoreGain());
        assertEquals(first.getRaidStatus(), retry.getRaidStatus());
        assertNull(retry.getDefeatedBy());

        // Zero duplicate side effects
        assertEquals(scoreAfterFirst, raidSession.getTotalScore(), "Score must NOT increase again");
        assertEquals(comboAfterFirst, raidSession.getComboCount(), "Combo must NOT change again");
        assertEquals(playerHpAfterFirst, raidSession.getPlayerHp(), "Player HP must NOT change again");
        assertEquals(bossHpAfterFirst, raidSession.getBossHpRemaining(), "Wave 2 Boss HP must NOT be damaged again");
        assertEquals(roundAfterFirst, raidSession.getCurrentRound(), "Round must NOT advance again");
        assertEquals(2, raidSession.getWaveIndex(), "Wave must NOT advance a second time");
        verify(coreWordGuessEventRepository, times(1)).save(any(CoreWordGuessEvent.class));
        verify(userWordMasteryRepository, times(1)).save(any(UserWordMastery.class));
        verify(bossActionEventRepository, never()).save(any(BossActionEvent.class));
        verify(raidRoundRepository, times(1)).save(any(RaidRound.class));

        // Backward-compatibility check: historical row with null outcome_meta_json still replays safely without NPE
        storedGuesses.get("test-wave-replay-001").setOutcomeMetaJson(null);
        LexRaidActionResultDto legacyReplay = service.guessCoreWord(200L, req);
        assertTrue(legacyReplay.isReplayed());
        assertTrue(legacyReplay.isAccepted());
        assertEquals(2, legacyReplay.getWaveIndex());
    }

    @Test
    void guessCoreWordVictoryReplayPreservesStatusAndMilestonesWithoutDoubleAward() {
        // Test D2: Correct guess kills final Wave 5 boss -> WON + grantedMilestones -> retry preserves all without double award
        VocabularyWord finalWord = new VocabularyWord();
        finalWord.setWordId(95L);
        finalWord.setWordText("FINAL");
        finalWord.setNormalizedText("FINAL");
        finalWord.setMeaningVi("cuoi cung");
        StageCoreWord cwFinal = new StageCoreWord();
        cwFinal.setStageCoreWordId(605L);
        cwFinal.setRevealOrder(1);
        cwFinal.setWord(finalWord);
        cwFinal.setBonusDamage(45);
        cwFinal.setBonusXp(35);

        when(stageCoreWordRepository.findByStageStageIdOrderByRevealOrderAsc(1L)).thenReturn(List.of(cwFinal));
        when(userWordMasteryRepository.findByUserUserIdAndWordWordId(10L, 95L)).thenReturn(Optional.empty());
        when(userStageProgressRepository.findByUserUserIdAndStageStageId(10L, 1L)).thenReturn(Optional.empty());
        when(rpgProgressionService.calculateLexRaidXp(eq(true), anyInt())).thenReturn(90);
        when(rpgProgressionService.calculateLexRaidCoins(eq(true), anyInt())).thenReturn(25);
        List<String> expectedMilestones = List.of("stage_first_clear_1 (+2 SP)", "skill_unlock_phantom_dash");
        when(progressionService.recordCampaignVictoryMilestones(eq(user), eq(stage), anyBoolean(), anyBoolean(), anyInt()))
                .thenReturn(expectedMilestones);

        Map<String, CoreWordGuessEvent> storedGuesses = new LinkedHashMap<>();
        when(coreWordGuessEventRepository.save(any(CoreWordGuessEvent.class))).thenAnswer(inv -> {
            CoreWordGuessEvent ev = inv.getArgument(0);
            if (ev.getActionId() != null) storedGuesses.put(ev.getActionId(), ev);
            return ev;
        });
        when(coreWordGuessEventRepository.findByRaidSessionRaidSessionIdAndActionId(eq(200L), anyString()))
                .thenAnswer(inv -> Optional.ofNullable(storedGuesses.get(inv.getArgument(1))));

        raidSession.setWaveIndex(5);
        raidSession.setTotalWaves(5);
        raidSession.setBossHpRemaining(20);
        raidSession.setBossShieldRemaining(0);
        raidSession.setCurrentRound(3);
        raidSession.setPlayerHp(112);

        LexRaidGuessCoreWordRequest winReq = new LexRaidGuessCoreWordRequest();
        winReq.setUserId(10L);
        winReq.setStageCoreWordId(605L);
        winReq.setGuessedWord("FINAL");
        winReq.setActionId("test-victory-replay-001");

        LexRaidActionResultDto first = service.guessCoreWord(200L, winReq);
        assertTrue(first.isAccepted());
        assertFalse(first.isReplayed());
        assertEquals("WON", first.getRaidStatus());
        assertEquals("WON", first.getResultCode());
        assertFalse(first.isWaveAdvanced());
        assertEquals(5, first.getPreviousWaveIndex());
        assertEquals(5, first.getWaveIndex());
        assertEquals(0, first.getBossHpRemaining());
        assertEquals(0, first.getBossDamageToPlayer());
        assertEquals(expectedMilestones, first.getSession().getGrantedMilestones());
        assertEquals(90, first.getSession().getXpEarned());
        assertEquals(25, first.getSession().getCoinsEarned());
        int scoreAfterWin = raidSession.getTotalScore();
        assertNotNull(storedGuesses.get("test-victory-replay-001").getOutcomeMetaJson());

        // Retry exact same winning request
        LexRaidActionResultDto retry = service.guessCoreWord(200L, winReq);
        assertTrue(retry.isAccepted());
        assertTrue(retry.isReplayed());
        assertEquals("WON", retry.getRaidStatus());
        assertEquals("WON", retry.getResultCode());
        assertFalse(retry.isWaveAdvanced());
        assertEquals(5, retry.getPreviousWaveIndex());
        assertEquals(5, retry.getWaveIndex());
        assertEquals(0, retry.getBossDamageToPlayer());
        assertEquals("WON", retry.getSession().getStatus());
        assertEquals("WON", retry.getSession().getResultCode());
        assertEquals(expectedMilestones, retry.getSession().getGrantedMilestones(),
                "Replay of winning Core Word must preserve original grantedMilestones");
        assertEquals(90, retry.getSession().getXpEarned());
        assertEquals(25, retry.getSession().getCoinsEarned());

        // Zero double rewards, zero double milestones, zero duplicate events
        assertEquals(scoreAfterWin, raidSession.getTotalScore());
        verify(rpgProgressionService, times(1)).applyReward(eq(user), eq(90), eq(25));
        verify(progressionService, times(1)).recordCampaignVictoryMilestones(eq(user), eq(stage), anyBoolean(), anyBoolean(), anyInt());
        verify(coreWordGuessEventRepository, times(1)).save(any(CoreWordGuessEvent.class));
        verify(userWordMasteryRepository, times(1)).save(any(UserWordMastery.class));
        verify(bossActionEventRepository, never()).save(any(BossActionEvent.class));
    }

    @Test
    void guessCoreWordTurnLimitDefeatReplayPreservesDefeatedByWithoutBossEvent() {
        // Test D3: Correct guess kills Wave 1 on final turn (currentRound=5 == maxTurns=5) -> advances to Wave 2 -> LOST (TURN_LIMIT_EXCEEDED) with ZERO BossActionEvents
        VocabularyWord word1 = new VocabularyWord();
        word1.setWordId(91L);
        word1.setWordText("LEARN");
        word1.setNormalizedText("LEARN");
        word1.setMeaningVi("hoc");
        StageCoreWord cw1 = new StageCoreWord();
        cw1.setStageCoreWordId(601L);
        cw1.setRevealOrder(1);
        cw1.setWord(word1);
        cw1.setBonusDamage(40);
        cw1.setBonusXp(25);

        when(stageCoreWordRepository.findByStageStageIdOrderByRevealOrderAsc(1L)).thenReturn(List.of(cw1));
        when(userWordMasteryRepository.findByUserUserIdAndWordWordId(10L, 91L)).thenReturn(Optional.empty());
        when(userStageProgressRepository.findByUserUserIdAndStageStageId(10L, 1L)).thenReturn(Optional.empty());
        when(rpgProgressionService.calculateLexRaidXp(eq(false), anyInt())).thenReturn(15);
        when(rpgProgressionService.calculateLexRaidCoins(eq(false), anyInt())).thenReturn(4);

        Map<String, CoreWordGuessEvent> storedGuesses = new LinkedHashMap<>();
        when(coreWordGuessEventRepository.save(any(CoreWordGuessEvent.class))).thenAnswer(inv -> {
            CoreWordGuessEvent ev = inv.getArgument(0);
            if (ev.getActionId() != null) storedGuesses.put(ev.getActionId(), ev);
            return ev;
        });
        when(coreWordGuessEventRepository.findByRaidSessionRaidSessionIdAndActionId(eq(200L), anyString()))
                .thenAnswer(inv -> Optional.ofNullable(storedGuesses.get(inv.getArgument(1))));
        when(coreWordGuessEventRepository.findByRaidSessionRaidSessionIdAndIsCorrectTrue(200L))
                .thenAnswer(inv -> storedGuesses.values().stream()
                        .filter(e -> Boolean.TRUE.equals(e.getIsCorrect())).toList());

        raidSession.setWaveIndex(1);
        raidSession.setTotalWaves(5);
        raidSession.setBossHpRemaining(20);
        raidSession.setBossShieldRemaining(0);
        raidSession.setCurrentRound(5); // Final turn (stage.turnLimit = 5)
        raidSession.setPlayerHp(95);

        LexRaidGuessCoreWordRequest defeatReq = new LexRaidGuessCoreWordRequest();
        defeatReq.setUserId(10L);
        defeatReq.setStageCoreWordId(601L);
        defeatReq.setGuessedWord("LEARN");
        defeatReq.setActionId("test-turn-limit-defeat-001");

        LexRaidActionResultDto first = service.guessCoreWord(200L, defeatReq);
        assertTrue(first.isAccepted());
        assertFalse(first.isReplayed());
        assertEquals("LOST", first.getRaidStatus());
        assertEquals("LOST", first.getResultCode());
        assertEquals("TURN_LIMIT_EXCEEDED", first.getDefeatedBy());
        assertTrue(first.isWaveAdvanced());
        assertEquals(1, first.getPreviousWaveIndex());
        assertEquals(2, first.getWaveIndex());
        assertEquals("WAVE_ENTER", first.getBossActionType());
        assertEquals(0, first.getBossDamageToPlayer());
        assertEquals(95, first.getPlayerHp());
        verify(bossActionEventRepository, never()).save(any(BossActionEvent.class));

        // Retry exact same turn-limit-defeat request
        LexRaidActionResultDto retry = service.guessCoreWord(200L, defeatReq);
        assertTrue(retry.isAccepted());
        assertTrue(retry.isReplayed());
        assertEquals("LOST", retry.getRaidStatus());
        assertEquals("LOST", retry.getResultCode());
        assertEquals("TURN_LIMIT_EXCEEDED", retry.getDefeatedBy(),
                "Replay MUST preserve TURN_LIMIT_EXCEEDED even when zero BossActionEvents exist");
        assertTrue(retry.isWaveAdvanced());
        assertEquals(1, retry.getPreviousWaveIndex());
        assertEquals(2, retry.getWaveIndex());
        assertEquals("WAVE_ENTER", retry.getBossActionType());
        assertEquals(0, retry.getBossDamageToPlayer());
        assertEquals(95, retry.getPlayerHp(), "Player HP must remain unchanged on replay");
        assertEquals("LOST", retry.getSession().getStatus());

        verify(bossActionEventRepository, never()).save(any(BossActionEvent.class));
        verify(coreWordGuessEventRepository, times(1)).save(any(CoreWordGuessEvent.class));
        verify(userWordMasteryRepository, times(1)).save(any(UserWordMastery.class));
        verify(rpgProgressionService, times(1)).applyReward(eq(user), eq(15), eq(4));
    }

    @Test
    void guessCoreWordDistinctActionIdsWithSameGuessedWordExecuteAsSeparateActions() {
        // Test D7: Same guessedWord with two distinct actionIds must remain distinct logical actions
        VocabularyWord word1 = new VocabularyWord();
        word1.setWordId(91L);
        word1.setWordText("KERNEL");
        word1.setNormalizedText("KERNEL");
        word1.setMeaningVi("nhan he thong");
        StageCoreWord cw1 = new StageCoreWord();
        cw1.setStageCoreWordId(601L);
        cw1.setRevealOrder(1);
        cw1.setWord(word1);
        cw1.setBonusDamage(40);
        cw1.setBonusXp(25);
        when(stageCoreWordRepository.findByStageStageIdOrderByRevealOrderAsc(1L)).thenReturn(List.of(cw1));

        Map<String, CoreWordGuessEvent> storedGuesses = new LinkedHashMap<>();
        when(coreWordGuessEventRepository.save(any(CoreWordGuessEvent.class))).thenAnswer(inv -> {
            CoreWordGuessEvent ev = inv.getArgument(0);
            if (ev.getActionId() != null) storedGuesses.put(ev.getActionId(), ev);
            return ev;
        });
        when(coreWordGuessEventRepository.findByRaidSessionRaidSessionIdAndActionId(eq(200L), anyString()))
                .thenAnswer(inv -> Optional.ofNullable(storedGuesses.get(inv.getArgument(1))));

        raidSession.setBossShieldRemaining(10);
        raidSession.setPlayerHp(112);

        LexRaidGuessCoreWordRequest firstReq = new LexRaidGuessCoreWordRequest();
        firstReq.setUserId(10L);
        firstReq.setStageCoreWordId(601L);
        firstReq.setGuessedWord("SAMEWRONG");
        firstReq.setActionId("distinct-sameword-001");

        LexRaidActionResultDto res1 = service.guessCoreWord(200L, firstReq);
        assertFalse(res1.isAccepted());
        assertFalse(res1.isReplayed());
        assertEquals(15, res1.getBossShieldRemaining());
        assertEquals(2, res1.getCurrentRound());

        LexRaidGuessCoreWordRequest secondReq = new LexRaidGuessCoreWordRequest();
        secondReq.setUserId(10L);
        secondReq.setStageCoreWordId(601L);
        secondReq.setGuessedWord("SAMEWRONG"); // Identical word, different actionId
        secondReq.setActionId("distinct-sameword-002");

        LexRaidActionResultDto res2 = service.guessCoreWord(200L, secondReq);
        assertFalse(res2.isAccepted());
        assertFalse(res2.isReplayed(), "Different actionId with same guessedWord must NOT be treated as replay");
        assertEquals(20, res2.getBossShieldRemaining());
        assertEquals(3, res2.getCurrentRound());
        verify(coreWordGuessEventRepository, times(2)).save(any(CoreWordGuessEvent.class));
        verify(bossActionEventRepository, times(2)).save(any(BossActionEvent.class));
    }

    @Test
    void guessCoreWordDelayedReplayAfterSubsequentWaveAndHpChangeStaysSelfConsistent() {
        // P8.1 Complete Delayed-Replay Contract:
        // EVERY top-level action-result field (combat state, wave, round, clueProgressJson, activeCoreWord metadata,
        // coreWords list, and board) stays 100% consistent with the original action snapshot, while nested `session`
        // reflects the latest live persisted session state (including newer clueProgressJson and newer board).
        VocabularyWord word1 = new VocabularyWord();
        word1.setWordId(91L);
        word1.setWordText("LEARN");
        word1.setNormalizedText("LEARN");
        word1.setMeaningVi("hoc");
        StageCoreWord cw1 = new StageCoreWord();
        cw1.setStageCoreWordId(601L);
        cw1.setRevealOrder(1);
        cw1.setWord(word1);
        cw1.setBonusDamage(40);
        cw1.setBonusXp(25);

        VocabularyWord word2 = new VocabularyWord();
        word2.setWordId(92L);
        word2.setWordText("STACK");
        word2.setNormalizedText("STACK");
        word2.setMeaningVi("ngan xep");
        StageCoreWord cw2 = new StageCoreWord();
        cw2.setStageCoreWordId(602L);
        cw2.setRevealOrder(2);
        cw2.setWord(word2);
        cw2.setBonusDamage(45);
        cw2.setBonusXp(30);

        when(stageCoreWordRepository.findByStageStageIdOrderByRevealOrderAsc(1L)).thenReturn(List.of(cw1, cw2));
        when(userWordMasteryRepository.findByUserUserIdAndWordWordId(10L, 91L)).thenReturn(Optional.empty());
        when(userStageProgressRepository.findByUserUserIdAndStageStageId(10L, 1L)).thenReturn(Optional.empty());

        Map<String, CoreWordGuessEvent> storedGuesses = new LinkedHashMap<>();
        when(coreWordGuessEventRepository.save(any(CoreWordGuessEvent.class))).thenAnswer(inv -> {
            CoreWordGuessEvent ev = inv.getArgument(0);
            if (ev.getActionId() != null) storedGuesses.put(ev.getActionId(), ev);
            return ev;
        });
        when(coreWordGuessEventRepository.findByRaidSessionRaidSessionIdAndActionId(eq(200L), anyString()))
                .thenAnswer(inv -> Optional.ofNullable(storedGuesses.get(inv.getArgument(1))));

        raidSession.setWaveIndex(1);
        raidSession.setTotalWaves(5);
        raidSession.setBossHpRemaining(20);
        raidSession.setBossShieldRemaining(0);
        raidSession.setPlayerHp(112);
        raidSession.setComboCount(3);
        raidSession.setCurrentRound(1);
        raidSession.setTopicWordsSolved(0); // hintRevealCount = 0 at action time

        LexRaidGuessCoreWordRequest req1 = new LexRaidGuessCoreWordRequest();
        req1.setUserId(10L);
        req1.setStageCoreWordId(601L);
        req1.setGuessedWord("LEARN");
        req1.setActionId("delayed-replay-001");

        LexRaidActionResultDto original = service.guessCoreWord(200L, req1);
        assertTrue(original.isWaveAdvanced());
        assertEquals(2, original.getWaveIndex());
        assertEquals(112, original.getPlayerHp());
        assertEquals(2, original.getCurrentRound());
        assertEquals("ACTIVE", original.getRaidStatus());
        assertEquals("[{\"stageCoreWordId\":601}]", original.getClueProgressJson());
        assertEquals(1, original.getActiveCoreIndex());
        assertEquals(602L, original.getActiveStageCoreWordId());
        assertEquals(5, original.getActiveCoreWordLength());
        assertEquals("_ _ _ _ _", original.getActiveCoreWordMask());
        assertNotNull(original.getBoard());
        assertEquals(5, original.getBoard().size());

        // Simulate subsequent gameplay mutating raidSession, clueProgressJson, topicWordsSolved, AND board later in battle
        raidSession.setWaveIndex(3);
        raidSession.setPlayerHp(68);
        raidSession.setBossHpRemaining(35);
        raidSession.setBossShieldRemaining(12);
        raidSession.setComboCount(0);
        raidSession.setCurrentRound(4);
        raidSession.setTopicWordsSolved(6); // would raise live hintRevealCount from 0 -> 2
        raidSession.setClueProgressJson("[{\"stageCoreWordId\":601},{\"stageCoreWordId\":602}]"); // second core word also solved later
        raidSession.setStatus("LOST");
        gameSession.setResultCode("LOST");

        BoardSnapshot laterSnapshot = new BoardSnapshot();
        laterSnapshot.setRaidSession(raidSession);
        laterSnapshot.setSnapshotNo(9);
        laterSnapshot.setBoardJson("["
                + "[\"Z\",\"Z\",\"Z\",\"Z\",\"Z\"],"
                + "[\"Z\",\"Z\",\"Z\",\"Z\",\"Z\"],"
                + "[\"Z\",\"Z\",\"Z\",\"Z\",\"Z\"],"
                + "[\"Z\",\"Z\",\"Z\",\"Z\",\"Z\"],"
                + "[\"Z\",\"Z\",\"Z\",\"Z\",\"Z\"]"
                + "]");
        when(boardSnapshotRepository.findTopByRaidSessionRaidSessionIdOrderBySnapshotNoDesc(200L))
                .thenReturn(Optional.of(laterSnapshot));

        // Delayed replay of original actionId arrives after subsequent mutations
        LexRaidActionResultDto delayedReplay = service.guessCoreWord(200L, req1);
        assertTrue(delayedReplay.isReplayed());
        assertTrue(delayedReplay.isAccepted());

        // 1. ALL top-level combat fields stay 100% consistent with original Wave 1->2 outcome
        assertTrue(delayedReplay.isWaveAdvanced());
        assertEquals(1, delayedReplay.getPreviousWaveIndex());
        assertEquals(2, delayedReplay.getWaveIndex());
        assertEquals(112, delayedReplay.getPlayerHp());
        assertEquals(original.getBossHpRemaining(), delayedReplay.getBossHpRemaining());
        assertEquals(original.getBossShieldRemaining(), delayedReplay.getBossShieldRemaining());
        assertEquals(3, delayedReplay.getComboAfter());
        assertEquals(original.getRageValue(), delayedReplay.getRageValue());
        assertEquals(2, delayedReplay.getCurrentRound());
        assertEquals(original.getRemainingTurns(), delayedReplay.getRemainingTurns());
        assertEquals("ACTIVE", delayedReplay.getRaidStatus());
        assertEquals(original.getCurrentEnemyCode(), delayedReplay.getCurrentEnemyCode());
        assertEquals(original.getCurrentEnemyName(), delayedReplay.getCurrentEnemyName());

        // 2. ALL top-level clue, Core Word, and board fields match original historical snapshot (NOT later mutated state)
        assertEquals("[{\"stageCoreWordId\":601}]", delayedReplay.getClueProgressJson());
        assertEquals(1, delayedReplay.getActiveCoreIndex());
        assertEquals(602L, delayedReplay.getActiveStageCoreWordId());
        assertNull(delayedReplay.getActiveCoreWord());
        assertEquals(5, delayedReplay.getActiveCoreWordLength());
        assertEquals("_ _ _ _ _", delayedReplay.getActiveCoreWordMask());
        assertEquals(original.getActiveClueText(), delayedReplay.getActiveClueText());
        assertEquals(2, delayedReplay.getCoreWords().size());
        assertTrue(delayedReplay.getCoreWords().get(0).isSolved());
        assertFalse(delayedReplay.getCoreWords().get(1).isSolved());
        assertEquals("_ _ _ _ _", delayedReplay.getCoreWords().get(1).getMaskedPattern());
        assertEquals(original.getBoard(), delayedReplay.getBoard());
        assertNotEquals("Z", delayedReplay.getBoard().get(0).get(0),
                "Historical replay board must not be overwritten by later board snapshot");

        // 3. Nested session DTO accurately reflects latest live persisted state (including newer clueProgressJson & board)
        assertEquals(3, delayedReplay.getSession().getWaveIndex());
        assertEquals(68, delayedReplay.getSession().getPlayerHp());
        assertEquals(4, delayedReplay.getSession().getCurrentRound());
        assertEquals("LOST", delayedReplay.getSession().getStatus());
        assertEquals("[{\"stageCoreWordId\":601},{\"stageCoreWordId\":602}]", delayedReplay.getSession().getClueProgressJson());
        assertEquals("Z", delayedReplay.getSession().getBoard().get(0).get(0));

        // 4. Zero state mutation
        assertEquals(68, raidSession.getPlayerHp());
        assertEquals(3, raidSession.getWaveIndex());
        assertEquals("[{\"stageCoreWordId\":601},{\"stageCoreWordId\":602}]", raidSession.getClueProgressJson());
        verify(coreWordGuessEventRepository, times(1)).save(any(CoreWordGuessEvent.class));
    }

    @Test
    void startSessionReturnsPersistedInitialBoardMatchingSnapshotForTurnOneSync() {
        Game game = new Game();
        game.setGameId(7L);
        game.setCode("LEX_RAID");
        stage.setGame(game);
        GameMode mode = new GameMode();
        mode.setGameModeId(11L);
        mode.setGame(game);
        mode.setCode("CAMPAIGN");

        when(userRepository.findById(10L)).thenReturn(Optional.of(user));
        when(stageRepository.findById(1L)).thenReturn(Optional.of(stage));
        when(stageRepository.findByStatusOrderByChapterNoAscStageNoAsc("ACTIVE")).thenReturn(List.of(stage));
        when(gameModeRepository.findByGame_CodeAndCodeIgnoreCase("LEX_RAID", "CAMPAIGN")).thenReturn(Optional.of(mode));
        when(raidSessionRepository.save(any(RaidSession.class))).thenAnswer(inv -> {
            RaidSession rs = inv.getArgument(0);
            if (rs.getRaidSessionId() == null) rs.setRaidSessionId(305L);
            return rs;
        });
        List<BoardSnapshot> savedSnapshots = new ArrayList<>();
        when(boardSnapshotRepository.save(any(BoardSnapshot.class))).thenAnswer(inv -> {
            BoardSnapshot bs = inv.getArgument(0);
            savedSnapshots.add(bs);
            return bs;
        });

        LexRaidSessionStartRequest startReq = new LexRaidSessionStartRequest();
        startReq.setUserId(10L);
        startReq.setStageId(1L);
        startReq.setPlayMode("CAMPAIGN");
        startReq.setHeroCode("warrior");

        LexRaidSessionDto started = service.startSession(startReq);
        assertNotNull(started.getBoard(), "startSession must return the authoritative persisted initial board");
        assertEquals(5, started.getBoard().size());
        assertEquals(5, started.getBoard().get(0).size());
        assertEquals(1, savedSnapshots.size());
        assertEquals(new LexRaidCombatEngine().encodeBoard(started.getBoard()), savedSnapshots.get(0).getBoardJson());

        // getSession also returns latest persisted board snapshot
        LexRaidSessionDto fetched = service.getSession(200L, 10L);
        assertNotNull(fetched.getBoard());
        assertEquals(5, fetched.getBoard().size());
        assertEquals("W", fetched.getBoard().get(0).get(0));
    }
}
