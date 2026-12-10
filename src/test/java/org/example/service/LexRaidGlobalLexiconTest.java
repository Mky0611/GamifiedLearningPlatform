package org.example.service;

import org.example.config.LexRaidBalanceConfig;
import org.example.dto.LexRaidActionResultDto;
import org.example.dto.LexRaidSubmitWordRequest;
import org.example.dto.WordPathTileDto;
import org.example.entity.*;
import org.example.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class LexRaidGlobalLexiconTest {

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

    private LexRaidServiceImpl service;
    private RaidSession session;
    private VocabularySet vocabSet;
    private BoardSnapshot snapshot;

    @BeforeEach
    void setUp() {
        EnglishLexiconService lexicon = new EnglishLexiconService(Set.of("WATER", "TIME", "LIGHT"));
        LexRaidBalanceConfig balance = new LexRaidBalanceConfig();
        service = new LexRaidServiceImpl(
                stageRepository,
                stageObjectiveRepository,
                stageCoreWordRepository,
                vocabularyWordRepository,
                userRepository,
                gameModeRepository,
                gameSessionRepository,
                raidSessionRepository,
                boardSnapshotRepository,
                wordSubmitEventRepository,
                coreWordGuessEventRepository,
                userWordMasteryRepository,
                userStageProgressRepository,
                bossRepository,
                rpgProgressionService,
                lexicon,
                balance
        );

        User user = new User();
        user.setUserId(10L);
        user.setXpTotal(0);
        user.setLevelCurrent(1);
        user.setCoins(0);

        Boss boss = new Boss();
        boss.setBossId(1L);
        boss.setCode("CRABBY");
        boss.setName("Crabby");
        boss.setBaseHp(500);
        boss.setBaseShield(0);

        vocabSet = new VocabularySet();
        vocabSet.setVocabularySetId(20L);

        Stage stage = new Stage();
        stage.setStageId(1L);
        stage.setBoardRows(5);
        stage.setBoardCols(5);
        stage.setVocabularySet(vocabSet);
        stage.setBoss(boss);

        GameSession gameSession = new GameSession();
        gameSession.setGameSessionId(100L);
        gameSession.setUser(user);
        gameSession.setStatus("IN_PROGRESS");

        session = new RaidSession();
        session.setRaidSessionId(200L);
        session.setGameSession(gameSession);
        session.setStage(stage);
        session.setStatus("ACTIVE");
        session.setCurrentRound(1);
        session.setBossHpRemaining(500);
        session.setBossShieldRemaining(0);
        session.setComboCount(0);
        session.setManaValue(0);
        session.setRageValue(0);
        session.setTotalScore(0);
        session.setClueProgressJson("[]");

        // 5x5 deterministic snapshot board containing WATER (non-adjacent), CACHE, LIGHT, and GO (2,2 -> 3,3)
        snapshot = new BoardSnapshot();
        snapshot.setRaidSession(session);
        snapshot.setSnapshotNo(1);
        snapshot.setBoardJson("["
                + "[\"W\",\"C\",\"L\",\"X\",\"Y\"],"
                + "[\"Q\",\"A\",\"I\",\"Z\",\"M\"],"
                + "[\"P\",\"C\",\"G\",\"T\",\"E\"],"
                + "[\"R\",\"H\",\"H\",\"O\",\"D\"],"
                + "[\"N\",\"E\",\"T\",\"K\",\"A\"]"
                + "]");

        lenient().when(raidSessionRepository.findById(200L)).thenReturn(Optional.of(session));
        lenient().when(stageCoreWordRepository.findByStageStageIdOrderByRevealOrderAsc(1L)).thenReturn(List.of());
        lenient().when(vocabularyWordRepository.findTop40ByVocabularySetVocabularySetIdOrderByWordTextAsc(20L)).thenReturn(List.of());
        lenient().when(boardSnapshotRepository.findTopByRaidSessionRaidSessionIdOrderBySnapshotNoDesc(200L))
                .thenReturn(Optional.of(snapshot));
        lenient().when(wordSubmitEventRepository.findByRaidSessionRaidSessionIdAndIsValidTrue(200L)).thenReturn(List.of());
        lenient().when(wordSubmitEventRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        lenient().when(raidSessionRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
    }

    private WordPathTileDto tile(int r, int c, String val) {
        WordPathTileDto dto = new WordPathTileDto();
        dto.setRow(r);
        dto.setCol(c);
        dto.setValue(val);
        return dto;
    }

    @Test
    void acceptsValidGlobalNonTopicWordWithNonAdjacentTilesWithoutPollutingMastery() {
        when(vocabularyWordRepository.findByVocabularySetVocabularySetIdAndNormalizedText(20L, "WATER"))
                .thenReturn(Optional.empty());

        LexRaidSubmitWordRequest req = new LexRaidSubmitWordRequest();
        req.setSubmittedWord("water");
        // Non-adjacent path: (0,0) W -> (4,4) A -> (2,3) T -> (2,4) E -> (3,0) R
        req.setPath(List.of(
                tile(0, 0, "W"),
                tile(4, 4, "A"),
                tile(2, 3, "T"),
                tile(2, 4, "E"),
                tile(3, 0, "R")
        ));

        LexRaidActionResultDto result = service.submitWord(200L, req);

        assertTrue(result.isAccepted());
        assertEquals("GLOBAL", result.getWordCategory());
        assertFalse(result.isTopicBonusApplied());
        assertFalse(result.isHasMeaningCard());
        assertNull(result.getVocabularyWordId());
        // length=5, combo=1 -> 5*5 + 1*2 = 27
        assertEquals(27, result.getDamageDealt());
        assertEquals(0, result.getBonusDamage());
        // floor(5/2) = 2
        assertEquals(2, result.getManaGain());
        assertEquals(2, result.getManaAfter());

        verify(userWordMasteryRepository, never()).save(any());

        ArgumentCaptor<WordSubmitEvent> eventCaptor = ArgumentCaptor.forClass(WordSubmitEvent.class);
        verify(wordSubmitEventRepository).save(eventCaptor.capture());
        assertEquals("GLOBAL", eventCaptor.getValue().getWordType());
        assertNull(eventCaptor.getValue().getVocabularyWord());
        assertTrue(eventCaptor.getValue().getIsValid());
    }

    @Test
    void grantsTopicBonusDamageAndManaCapSixForTopicWords() {
        VocabularyWord topicWord = new VocabularyWord();
        topicWord.setWordId(55L);
        topicWord.setWordText("CACHE");
        topicWord.setNormalizedText("CACHE");
        topicWord.setMeaningVi("bo nho dem");
        when(vocabularyWordRepository.findByVocabularySetVocabularySetIdAndNormalizedText(20L, "CACHE"))
                .thenReturn(Optional.of(topicWord));

        session.setManaValue(5); // 1 away from cap 6
        LexRaidSubmitWordRequest req = new LexRaidSubmitWordRequest();
        req.setSubmittedWord("CACHE");
        req.setPath(List.of(
                tile(0, 1, "C"),
                tile(1, 1, "A"),
                tile(2, 1, "C"),
                tile(3, 1, "H"),
                tile(2, 4, "E")
        ));

        LexRaidActionResultDto result = service.submitWord(200L, req);

        assertTrue(result.isAccepted());
        assertEquals("TOPIC", result.getWordCategory());
        assertTrue(result.isTopicBonusApplied());
        assertTrue(result.isHasMeaningCard());
        assertEquals(55L, result.getVocabularyWordId());
        // Base = 5*5 + 1*2 = 27, +30% = Math.round(27 * 1.3) = 35 -> bonus = 8
        assertEquals(35, result.getDamageDealt());
        assertEquals(8, result.getBonusDamage());
        // Mana was 5, gain capped at 6 -> manaAfter = 6, delta manaGain = 1
        assertEquals(6, result.getManaAfter());
        assertEquals(1, result.getManaGain());
        verify(userWordMasteryRepository, times(1)).save(any());
    }

    @Test
    void rejectsInvalidWordDuplicateWordTileReuseAndFakeBoardCoords() {
        // 1) Invalid word not in DB or lexicon
        when(vocabularyWordRepository.findByVocabularySetVocabularySetIdAndNormalizedText(20L, "XQZ"))
                .thenReturn(Optional.empty());
        LexRaidSubmitWordRequest invalidReq = new LexRaidSubmitWordRequest();
        invalidReq.setSubmittedWord("XQZ");
        invalidReq.setPath(List.of(tile(0, 3, "X"), tile(1, 0, "Q"), tile(1, 3, "Z")));
        LexRaidActionResultDto invalidRes = service.submitWord(200L, invalidReq);
        assertFalse(invalidRes.isAccepted());
        assertEquals("INVALID", invalidRes.getWordCategory());

        // 2) Tile reuse ((0,2) used twice or duplicated in path)
        LexRaidSubmitWordRequest reuseReq = new LexRaidSubmitWordRequest();
        reuseReq.setSubmittedWord("TEE");
        reuseReq.setPath(List.of(tile(2, 3, "T"), tile(2, 4, "E"), tile(2, 4, "E")));
        LexRaidActionResultDto reuseRes = service.submitWord(200L, reuseReq);
        assertFalse(reuseRes.isAccepted());
        assertEquals("INVALID", reuseRes.getWordCategory());

        // 3) Fake board coordinates (claiming (0,0) is 'T' when snapshot has 'W')
        LexRaidSubmitWordRequest fakeCoordsReq = new LexRaidSubmitWordRequest();
        fakeCoordsReq.setSubmittedWord("TIME");
        fakeCoordsReq.setPath(List.of(tile(0, 0, "T"), tile(1, 2, "I"), tile(1, 4, "M"), tile(2, 4, "E")));
        LexRaidActionResultDto fakeRes = service.submitWord(200L, fakeCoordsReq);
        assertFalse(fakeRes.isAccepted());
        assertEquals("INVALID", fakeRes.getWordCategory());

        // 4) Duplicate valid word already used in session
        WordSubmitEvent prior = new WordSubmitEvent();
        prior.setIsValid(true);
        prior.setSubmittedWord("WATER");
        when(wordSubmitEventRepository.findByRaidSessionRaidSessionIdAndIsValidTrue(200L))
                .thenReturn(List.of(prior));
        LexRaidSubmitWordRequest dupReq = new LexRaidSubmitWordRequest();
        dupReq.setSubmittedWord("water");
        dupReq.setPath(List.of(
                tile(0, 0, "W"), tile(4, 4, "A"), tile(2, 3, "T"), tile(2, 4, "E"), tile(3, 0, "R")
        ));
        LexRaidActionResultDto dupRes = service.submitWord(200L, dupReq);
        assertFalse(dupRes.isAccepted());
        assertEquals("INVALID", dupRes.getWordCategory());
    }

    @Test
    void rejectsMissingOrEmptyPathAndIgnoresClientForgedBoardJson() {
        when(vocabularyWordRepository.findByVocabularySetVocabularySetIdAndNormalizedText(20L, "WATER"))
                .thenReturn(Optional.empty());

        // 1) Missing path (null) must be rejected
        LexRaidSubmitWordRequest nullPathReq = new LexRaidSubmitWordRequest();
        nullPathReq.setSubmittedWord("WATER");
        nullPathReq.setPath(null);
        nullPathReq.setBoardJson("[[\"W\",\"A\",\"T\",\"E\",\"R\"]]");
        LexRaidActionResultDto nullRes = service.submitWord(200L, nullPathReq);
        assertFalse(nullRes.isAccepted());
        assertEquals("INVALID", nullRes.getWordCategory());

        // 2) Empty path ([]) must be rejected
        LexRaidSubmitWordRequest emptyPathReq = new LexRaidSubmitWordRequest();
        emptyPathReq.setSubmittedWord("WATER");
        emptyPathReq.setPath(List.of());
        emptyPathReq.setBoardJson("[[\"W\",\"A\",\"T\",\"E\",\"R\"]]");
        LexRaidActionResultDto emptyRes = service.submitWord(200L, emptyPathReq);
        assertFalse(emptyRes.isAccepted());
        assertEquals("INVALID", emptyRes.getWordCategory());

        // Client forged boardJson must NEVER overwrite authoritative BoardSnapshot
        verify(boardSnapshotRepository, never()).save(any());
    }

    @Test
    void acceptsWhitelistedTwoLetterWordGoAndPersistsKillingBlowBeforeFinalize() {
        // 1) Whitelisted everyday 2-letter word GO is valid and deals proportional damage (2*5 + 1*2 = 12) + 1 MP
        when(vocabularyWordRepository.findByVocabularySetVocabularySetIdAndNormalizedText(20L, "GO"))
                .thenReturn(Optional.empty());
        LexRaidSubmitWordRequest goReq = new LexRaidSubmitWordRequest();
        goReq.setSubmittedWord("go");
        goReq.setPath(List.of(tile(2, 2, "G"), tile(3, 3, "O")));
        LexRaidActionResultDto goRes = service.submitWord(200L, goReq);
        assertTrue(goRes.isAccepted());
        assertEquals("GLOBAL", goRes.getWordCategory());
        assertEquals(12, goRes.getDamageDealt());
        assertEquals(1, goRes.getManaGain());

        // 2) Killing blow saves WordSubmitEvent BEFORE finalizeGameSessionAndAward
        session.setBossHpRemaining(20);
        session.setStatus("ACTIVE");
        when(vocabularyWordRepository.findByVocabularySetVocabularySetIdAndNormalizedText(20L, "WATER"))
                .thenReturn(Optional.empty());
        when(gameSessionRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(session.getGameSession()));
        List<WordSubmitEvent> persistedEvents = new java.util.ArrayList<>();
        when(wordSubmitEventRepository.save(any())).thenAnswer(inv -> {
            WordSubmitEvent ev = inv.getArgument(0);
            persistedEvents.add(ev);
            return ev;
        });
        when(wordSubmitEventRepository.findByRaidSessionRaidSessionIdAndIsValidTrue(200L))
                .thenAnswer(inv -> persistedEvents.stream().filter(e -> Boolean.TRUE.equals(e.getIsValid())).toList());
        when(coreWordGuessEventRepository.findByRaidSessionRaidSessionIdAndIsCorrectTrue(200L))
                .thenReturn(List.of());
        when(rpgProgressionService.calculateLexRaidXp(true, 40)).thenReturn(120);
        when(rpgProgressionService.calculateLexRaidCoins(true, 40)).thenReturn(24);

        LexRaidSubmitWordRequest killReq = new LexRaidSubmitWordRequest();
        killReq.setSubmittedWord("water");
        killReq.setPath(List.of(
                tile(0, 0, "W"), tile(4, 4, "A"), tile(2, 3, "T"), tile(2, 4, "E"), tile(3, 0, "R")
        ));
        LexRaidActionResultDto killRes = service.submitWord(200L, killReq);
        assertTrue(killRes.isAccepted());
        assertEquals("WON", killRes.getRaidStatus());
        assertEquals(40, killRes.getScoreGain());
        verify(rpgProgressionService).applyReward(any(), eq(120), eq(24));

        // 3) Completed session rejects subsequent submitWord attempts cleanly
        LexRaidActionResultDto blockedRes = service.submitWord(200L, killReq);
        assertFalse(blockedRes.isAccepted());
        assertEquals("INVALID", blockedRes.getWordCategory());
    }

    @Test
    void persistsAuthoritativeNextBoardOnGuessCoreWordAndAcceptsSubsequentSubmitWord() {
        VocabularyWord wordLearn = new VocabularyWord();
        wordLearn.setWordId(61L);
        wordLearn.setWordText("LEARN");
        wordLearn.setNormalizedText("LEARN");
        wordLearn.setMeaningVi("hoc hoi");

        VocabularyWord wordStack = new VocabularyWord();
        wordStack.setWordId(62L);
        wordStack.setWordText("STACK");
        wordStack.setNormalizedText("STACK");
        wordStack.setMeaningVi("ngan xep");

        StageCoreWord cw1 = new StageCoreWord();
        cw1.setStageCoreWordId(301L);
        cw1.setRevealOrder(1);
        cw1.setWord(wordLearn);
        cw1.setBonusDamage(40);
        cw1.setBonusXp(25);

        StageCoreWord cw2 = new StageCoreWord();
        cw2.setStageCoreWordId(302L);
        cw2.setRevealOrder(2);
        cw2.setWord(wordStack);
        cw2.setBonusDamage(50);
        cw2.setBonusXp(35);

        VocabularyWord wordCache = new VocabularyWord();
        wordCache.setWordId(63L);
        wordCache.setWordText("CACHE");
        wordCache.setNormalizedText("CACHE");
        wordCache.setMeaningVi("bo nho dem");

        when(stageCoreWordRepository.findByStageStageIdOrderByRevealOrderAsc(1L)).thenReturn(List.of(cw1, cw2));
        when(vocabularyWordRepository.findTop40ByVocabularySetVocabularySetIdOrderByWordTextAsc(20L))
                .thenReturn(List.of(wordLearn, wordCache, wordStack));

        // Maintain live authoritative snapshot stack across start/guessCoreWord/submitWord
        final java.util.concurrent.atomic.AtomicReference<BoardSnapshot> latestSnap =
                new java.util.concurrent.atomic.AtomicReference<>(snapshot);
        when(boardSnapshotRepository.findTopByRaidSessionRaidSessionIdOrderBySnapshotNoDesc(200L))
                .thenAnswer(inv -> Optional.ofNullable(latestSnap.get()));
        when(boardSnapshotRepository.countByRaidSessionRaidSessionId(200L))
                .thenAnswer(inv -> (long) latestSnap.get().getSnapshotNo());
        when(boardSnapshotRepository.save(any())).thenAnswer(inv -> {
            BoardSnapshot saved = inv.getArgument(0);
            latestSnap.set(saved);
            return saved;
        });

        org.example.dto.LexRaidGuessCoreWordRequest guessReq = new org.example.dto.LexRaidGuessCoreWordRequest();
        guessReq.setStageCoreWordId(301L);
        guessReq.setGuessedWord("LEARN");
        guessReq.setActionId("glt-guess-board-1");

        LexRaidActionResultDto guessRes = service.guessCoreWord(200L, guessReq);
        assertTrue(guessRes.isAccepted());
        assertNull(guessRes.getActiveCoreWord(), "D-04A: unsolved active core word must stay masked");
        assertEquals(302L, guessRes.getActiveStageCoreWordId());
        assertEquals(5, guessRes.getActiveCoreWordLength());
        assertEquals("_ _ _ _ _", guessRes.getActiveCoreWordMask());
        assertNotNull(guessRes.getBoard());
        assertEquals(5, guessRes.getBoard().size());
        assertEquals("POST_SUBMIT", latestSnap.get().getReasonCode());

        // Step A: Form non-finishing topic word "CACHE" from returned authoritative nextBoard
        List<WordPathTileDto> cachePath = findWordPathOnBoard(guessRes.getBoard(), "CACHE");
        when(vocabularyWordRepository.findByVocabularySetVocabularySetIdAndNormalizedText(20L, "CACHE"))
                .thenReturn(Optional.of(wordCache));
        LexRaidSubmitWordRequest submitCacheReq = new LexRaidSubmitWordRequest();
        submitCacheReq.setSubmittedWord("CACHE");
        submitCacheReq.setPath(cachePath);
        submitCacheReq.setBoardJson("[[\"Z\",\"Z\",\"Z\",\"Z\",\"Z\"]]");

        LexRaidActionResultDto cacheRes = service.submitWord(200L, submitCacheReq);
        assertTrue(cacheRes.isAccepted(), "submitWord must validate against persisted nextBoard from guessCoreWord");
        assertEquals("TOPIC", cacheRes.getWordCategory());
        assertEquals("POST_SUBMIT", latestSnap.get().getReasonCode());

        // Step B: Solve final Core Word "STACK" against remaining Boss HP using persisted POST_SUBMIT snapshot -> WON
        session.setBossHpRemaining(45);
        List<WordPathTileDto> stackPath = findWordPathOnBoard(cacheRes.getBoard(), "STACK");
        when(vocabularyWordRepository.findByVocabularySetVocabularySetIdAndNormalizedText(20L, "STACK"))
                .thenReturn(Optional.of(wordStack));
        LexRaidSubmitWordRequest submitAfterCore = new LexRaidSubmitWordRequest();
        submitAfterCore.setSubmittedWord("STACK");
        submitAfterCore.setPath(stackPath);
        submitAfterCore.setBoardJson("[[\"Z\",\"Z\",\"Z\",\"Z\",\"Z\"]]");

        LexRaidActionResultDto submitRes = service.submitWord(200L, submitAfterCore);
        assertTrue(submitRes.isAccepted(), "submitWord must validate against persisted POST_SUBMIT board");
        assertEquals("CORE", submitRes.getWordCategory());
        assertEquals("WON", submitRes.getRaidStatus());
    }

    @Test
    void guessCoreWordAppliesHeavyDamageParityWithoutAutoWipingHighHpBoss() {
        VocabularyWord wordSingle = new VocabularyWord();
        wordSingle.setWordId(64L);
        wordSingle.setWordText("LEARN");
        wordSingle.setNormalizedText("LEARN");
        StageCoreWord onlyCw = new StageCoreWord();
        onlyCw.setStageCoreWordId(309L);
        onlyCw.setRevealOrder(1);
        onlyCw.setWord(wordSingle);
        onlyCw.setBonusDamage(40);
        onlyCw.setBonusXp(25);

        session.setBossHpRemaining(200);
        session.setBossShieldRemaining(30);
        when(stageCoreWordRepository.findByStageStageIdOrderByRevealOrderAsc(1L)).thenReturn(List.of(onlyCw));

        org.example.dto.LexRaidGuessCoreWordRequest guessReq = new org.example.dto.LexRaidGuessCoreWordRequest();
        guessReq.setStageCoreWordId(309L);
        guessReq.setGuessedWord("LEARN");
        guessReq.setActionId("glt-guess-parity-1");

        LexRaidActionResultDto res = service.guessCoreWord(200L, guessReq);
        assertTrue(res.isAccepted());
        assertTrue(res.getDamageDealt() >= 55, "Core word damage must align with >= 55 parity");
        assertEquals(0, session.getBossShieldRemaining());
        assertEquals(200 - res.getDamageDealt(), session.getBossHpRemaining());
        assertEquals("ACTIVE", session.getStatus());
    }

    @Test
    void guessCoreWordDoesNotResetBossHpWhenNextCoreWordExistsAndBossSurvives() {
        VocabularyWord wordOne = new VocabularyWord();
        wordOne.setWordId(65L);
        wordOne.setWordText("LEARN");
        wordOne.setNormalizedText("LEARN");
        StageCoreWord cw1 = new StageCoreWord();
        cw1.setStageCoreWordId(310L);
        cw1.setRevealOrder(1);
        cw1.setWord(wordOne);
        cw1.setBonusDamage(40);
        cw1.setBonusXp(25);

        VocabularyWord wordTwo = new VocabularyWord();
        wordTwo.setWordId(66L);
        wordTwo.setWordText("STACK");
        wordTwo.setNormalizedText("STACK");
        StageCoreWord cw2 = new StageCoreWord();
        cw2.setStageCoreWordId(311L);
        cw2.setRevealOrder(2);
        cw2.setWord(wordTwo);
        cw2.setBonusDamage(45);
        cw2.setBonusXp(30);

        session.setBossHpRemaining(500);
        session.setBossShieldRemaining(0);
        when(stageCoreWordRepository.findByStageStageIdOrderByRevealOrderAsc(1L)).thenReturn(List.of(cw1, cw2));

        org.example.dto.LexRaidGuessCoreWordRequest guessReq = new org.example.dto.LexRaidGuessCoreWordRequest();
        guessReq.setStageCoreWordId(310L);
        guessReq.setGuessedWord("LEARN");
        guessReq.setActionId("glt-guess-carry-1");

        LexRaidActionResultDto res = service.guessCoreWord(200L, guessReq);
        assertTrue(res.isAccepted());
        assertNull(res.getActiveCoreWord(), "D-04A: unsolved active core word must stay masked");
        assertEquals(311L, res.getActiveStageCoreWordId());
        assertEquals(5, res.getActiveCoreWordLength());
        assertEquals(500 - res.getDamageDealt(), session.getBossHpRemaining(), "Remaining Boss HP must carry over instead of resetting to baseHp");
        assertTrue(session.getBossHpRemaining() < 500 && session.getBossHpRemaining() > 0);
        assertEquals("ACTIVE", session.getStatus());
    }

    @Test
    void escalatesDamageQuadraticallyForLongWordsAndPreservesShortBaseline() {
        LexRaidBalanceConfig cfg = new LexRaidBalanceConfig();
        // Short words (2..5 chars) keep exact baseline (len * 5 + combo * 2)
        assertEquals(12, cfg.computeBaseDamage(2, 1));
        assertEquals(27, cfg.computeBaseDamage(5, 1));
        assertEquals(0, cfg.computeLengthBonusDamage(5));
        // Long words (6+ chars) scale quadratically (len * len + combo * 2)
        assertEquals(38, cfg.computeBaseDamage(6, 1));   // 36 + 2
        assertEquals(51, cfg.computeBaseDamage(7, 1));   // 49 + 2
        assertEquals(66, cfg.computeBaseDamage(8, 1));   // 64 + 2
        assertEquals(83, cfg.computeBaseDamage(9, 1));   // 81 + 2
        assertEquals(102, cfg.computeBaseDamage(10, 1)); // 100 + 2
        assertEquals(146, cfg.computeBaseDamage(12, 1)); // 144 + 2
        assertTrue(cfg.computeTotalDamage(9, 1, true) > cfg.computeTotalDamage(5, 1, true) * 2);
    }

    @Test
    void recognizesMorphologicalFormsAndTranslatesViaDbRoot() {
        EnglishLexiconService fullLex = new EnglishLexiconService();
        assertTrue(fullLex.isValidEnglishWord("COMPILING"));
        assertTrue(fullLex.isValidEnglishWord("COMPILED"));
        assertTrue(fullLex.isValidEnglishWord("QUICKLY"));
        assertTrue(fullLex.isValidEnglishWord("CREATION"));
        assertTrue(fullLex.isValidEnglishWord("DEVELOPED"));
        assertTrue(fullLex.isValidEnglishWord("WENT"));
        assertTrue(fullLex.isValidEnglishWord("BUILT"));

        assertEquals("VERB_ING", fullLex.analyzeMorphology("COMPILING").formCode());
        assertEquals("COMPILE", fullLex.analyzeMorphology("COMPILING").rootCandidate());
        assertEquals("PAST_ED", fullLex.analyzeMorphology("DEVELOPED").formCode());
        assertEquals("ADVERB_LY", fullLex.analyzeMorphology("QUICKLY").formCode());
        assertEquals("NOUN_TION", fullLex.analyzeMorphology("CREATION").formCode());
        assertEquals("PAST_IRREGULAR", fullLex.analyzeMorphology("BUILT").formCode());
        assertEquals("BUILD", fullLex.analyzeMorphology("BUILT").rootCandidate());

        LexRaidServiceImpl fullService = new LexRaidServiceImpl(
                stageRepository, stageObjectiveRepository, stageCoreWordRepository, vocabularyWordRepository,
                userRepository, gameModeRepository, gameSessionRepository, raidSessionRepository,
                boardSnapshotRepository, wordSubmitEventRepository, coreWordGuessEventRepository,
                userWordMasteryRepository, userStageProgressRepository, bossRepository,
                rpgProgressionService, fullLex, new LexRaidBalanceConfig()
        );
        VocabularyWord compileWord = new VocabularyWord();
        compileWord.setWordId(1L);
        compileWord.setWordText("compile");
        compileWord.setNormalizedText("compile");
        compileWord.setPartOfSpeech("verb");
        compileWord.setMeaningVi("biên dịch");
        when(vocabularyWordRepository.findFirstByNormalizedTextIgnoreCaseAndIsActiveTrue("COMPILING"))
                .thenReturn(Optional.empty());
        when(vocabularyWordRepository.findFirstByNormalizedTextIgnoreCaseAndIsActiveTrue("COMPILE"))
                .thenReturn(Optional.of(compileWord));

        java.util.Map<String, Object> lookup = fullService.lookupWordMeaning("COMPILING");
        assertEquals(true, lookup.get("valid"));
        assertEquals("COMPILE", lookup.get("rootWord"));
        assertTrue(String.valueOf(lookup.get("formattedMeaning")).contains("biên dịch"));
    }

    @Test
    void replacesOnlyConsumedTilesAndKeepsUntouchedTilesStableOnNormalAttack() {
        when(vocabularyWordRepository.findByVocabularySetVocabularySetIdAndNormalizedText(20L, "WATER"))
                .thenReturn(Optional.empty());

        LexRaidSubmitWordRequest req = new LexRaidSubmitWordRequest();
        req.setSubmittedWord("WATER");
        req.setPath(List.of(
                tile(0, 0, "W"),
                tile(4, 4, "A"),
                tile(2, 3, "T"),
                tile(2, 4, "E"),
                tile(3, 0, "R")
        ));
        LexRaidActionResultDto res = service.submitWord(200L, req);
        assertTrue(res.isAccepted());
        List<List<String>> next = res.getBoard();
        assertNotNull(next);
        assertEquals(5, next.size());
        // Untouched coordinates must remain identical to snapshot!
        assertEquals("C", next.get(0).get(1));
        assertEquals("L", next.get(0).get(2));
        assertEquals("X", next.get(0).get(3));
        assertEquals("Y", next.get(0).get(4));
        assertEquals("Q", next.get(1).get(0));
        assertEquals("A", next.get(1).get(1));
        assertEquals("I", next.get(1).get(2));
        assertEquals("P", next.get(2).get(0));
        assertEquals("N", next.get(4).get(0));
    }

    private List<WordPathTileDto> findWordPathOnBoard(List<List<String>> board, String word) {
        List<WordPathTileDto> path = new java.util.ArrayList<>();
        boolean[][] used = new boolean[board.size()][board.get(0).size()];
        for (char ch : word.toCharArray()) {
            boolean found = false;
            for (int r = 0; r < board.size() && !found; r++) {
                List<String> row = board.get(r);
                for (int c = 0; c < row.size() && !found; c++) {
                    if (!used[r][c] && String.valueOf(ch).equalsIgnoreCase(row.get(c))) {
                        used[r][c] = true;
                        path.add(tile(r, c, row.get(c)));
                        found = true;
                    }
                }
            }
            assertTrue(found, "Persisted board must contain letter " + ch + " for word " + word);
        }
        return path;
    }
}
