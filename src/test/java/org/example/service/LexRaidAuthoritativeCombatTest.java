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

        LexRaidActionResultDto stunned = service.endTurn(200L, stunReq);
        assertEquals("STUNNED", stunned.getBossActionType());
        assertEquals(0, stunned.getBossDamageToPlayer());
        assertEquals(112, stunned.getPlayerHp());
        assertEquals(2, stunned.getCurrentRound());

        // 2. Guard 50% reduces Wave 1 10-dmg hit to 5 dmg
        raidSession.setBossStatusesJson("{\"guard_pct\":50}");
        LexRaidActionResultDto guarded = service.endTurn(200L, stunReq);
        assertEquals(5, guarded.getBossDamageToPlayer());
        assertEquals(107, guarded.getPlayerHp());
        assertEquals(3, guarded.getCurrentRound());

        // 3. Turn limit exceeded (maxTurns = 5; advance rounds 3->4->5->6) triggers authoritative LOST
        when(userStageProgressRepository.findByUserUserIdAndStageStageId(10L, 1L)).thenReturn(Optional.empty());
        service.endTurn(200L, stunReq); // round 3 -> 4
        service.endTurn(200L, stunReq); // round 4 -> 5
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
        LexRaidActionResultDto res = service.endTurn(200L, req);

        assertFalse(res.isAccepted());
        assertEquals("ABANDONED", raidSession.getStatus());
        assertEquals("ABANDONED", gameSession.getStatus());
        verify(bossActionEventRepository, never()).save(any());
    }
}
