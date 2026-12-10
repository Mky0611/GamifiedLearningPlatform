package org.example.service;

import org.example.config.LexRaidBalanceConfig;
import org.example.dto.*;
import org.example.entity.*;
import org.example.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * LexRaid V1 Regression Tests:
 * - Feature A: Verified Morphology Classification (false positives, positives, edge cases, unknown words) & Authoritative Combat Effects
 * - Feature B: Vocabulary -> Quiz -> Mastery -> Recall loop (correct, incorrect, duplicate submission, SM-2 scheduling)
 * - Feature C: Original Boss Prototype BOSS_COMPILER_WARDEN ("Rote Carapace") authoritative state machine & replay safety
 */
@ExtendWith(MockitoExtension.class)
class LexRaidV1FeaturesTest {

    // LexRaid mocks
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

    // Quiz + Mastery mocks
    @Mock private QuestionSetRepository questionSetRepository;
    @Mock private QuestionRepository questionRepository;
    @Mock private AnswerRepository answerRepository;
    @Mock private GameRepository gameRepository;
    @Mock private QuizAttemptRepository quizAttemptRepository;
    @Mock private MasteryRecallChallengeRepository challengeRepository;

    private EnglishLexiconService fullLexicon;
    private LexRaidServiceImpl raidService;
    private MasteryServiceImpl masteryService;
    private QuizServiceImpl quizService;

    @BeforeEach
    void setUp() {
        fullLexicon = new EnglishLexiconService();
        LexRaidBalanceConfig balance = new LexRaidBalanceConfig();
        raidService = new LexRaidServiceImpl(
                stageRepository, stageObjectiveRepository, stageCoreWordRepository, vocabularyWordRepository,
                userRepository, gameModeRepository, gameSessionRepository, raidSessionRepository,
                boardSnapshotRepository, wordSubmitEventRepository, coreWordGuessEventRepository,
                userWordMasteryRepository, userStageProgressRepository, bossRepository,
                rpgProgressionService, fullLexicon, balance
        );

        masteryService = new MasteryServiceImpl(
                userRepository, userWordMasteryRepository, vocabularyWordRepository, challengeRepository
        );

        quizService = new QuizServiceImpl(
                questionSetRepository, questionRepository, answerRepository, userRepository,
                gameRepository, gameModeRepository, gameSessionRepository, quizAttemptRepository,
                rpgProgressionService
        );
        quizService.setMasteryService(masteryService);
    }

    // =========================================================================
    // FEATURE A — VERIFIED MORPHOLOGY REGRESSION TESTS
    // =========================================================================

    @Test
    void falsePositiveWordsAreNeverClassifiedAsVerifiedDerivations() {
        // Known false positives from Phase 0 / PO review
        String[] falsePositives = {
                "ONLY", "EARLY", "WICKED", "MORNING",
                "FRIENDLY", "LOVELY", "LONELY", "SILLY", "DAILY", "DEADLY", "TIMELY", "UGLY",
                "SACRED", "NAKED", "HUNDRED",
                "EVENING", "CEILING", "DARLING", "NOTHING", "SPRING", "STRING",
                "NATION", "STATION", "PASSION", "MISSION", "VERSION", "VISION", "SECTION", "OPTION", "FUNCTION", "QUESTION"
        };

        for (String word : falsePositives) {
            EnglishLexiconService.MorphologyAnalysis res = fullLexicon.analyzeMorphology(word);
            assertFalse(res.verified(), "False positive should NOT be verified: " + word + " -> " + res);
            assertFalse(res.derived(), "False positive should NOT be marked derived: " + word + " -> " + res);
            assertEquals("BASE", res.formCode(), "Known root word should resolve as BASE, not " + res.formCode() + ": " + word);
            assertNull(res.rootCandidate(), "False positive should have null rootCandidate: " + word);
        }
    }

    @Test
    void unknownAndGibberishWordsReturnUnverifiedWithZeroDerivedFlag() {
        String[] unknowns = {"ZXQTION", "BLARGHING", "QWERTYED", "FOOBARLY", "XYZZY", "A", ""};
        for (String w : unknowns) {
            EnglishLexiconService.MorphologyAnalysis res = fullLexicon.analyzeMorphology(w);
            assertFalse(res.verified(), "Unknown word must not be verified: " + w);
            assertFalse(res.derived(), "Unknown word must not be derived: " + w);
            assertEquals("UNVERIFIED", res.formCode(), "Unknown word should return UNVERIFIED: " + w);
        }
    }

    @Test
    void validMorphologicalDerivationsAreVerifiedWithAccurateRoots() {
        assertVerified(fullLexicon.analyzeMorphology("ENCRYPTION"), "NOUN_TION", "ENCRYPT");
        assertVerified(fullLexicon.analyzeMorphology("COMPILATION"), "NOUN_TION", "COMPILE");
        assertVerified(fullLexicon.analyzeMorphology("SOLUTION"), "NOUN_TION", "SOLVE");
        assertVerified(fullLexicon.analyzeMorphology("DECISION"), "NOUN_TION", "DECIDE");
        assertVerified(fullLexicon.analyzeMorphology("COMPILING"), "VERB_ING", "COMPILE");
        assertVerified(fullLexicon.analyzeMorphology("RUNNING"), "VERB_ING", "RUN");
        assertVerified(fullLexicon.analyzeMorphology("DEVELOPED"), "PAST_ED", "DEVELOP");
        assertVerified(fullLexicon.analyzeMorphology("VERIFIED"), "PAST_ED", "VERIFY");
        assertVerified(fullLexicon.analyzeMorphology("QUICKLY"), "ADVERB_LY", "QUICK");
        assertVerified(fullLexicon.analyzeMorphology("ACCURATELY"), "ADVERB_LY", "ACCURATE");
        assertVerified(fullLexicon.analyzeMorphology("BUILT"), "PAST_IRREGULAR", "BUILD");
        assertVerified(fullLexicon.analyzeMorphology("WRITTEN"), "PAST_IRREGULAR", "WRITE");
        assertVerified(fullLexicon.analyzeMorphology("HAPPINESS"), "NOUN_NESS", "HAPPY");
        assertVerified(fullLexicon.analyzeMorphology("DEVELOPMENT"), "NOUN_MENT", "DEVELOP");
    }

    @Test
    void dbPartOfSpeechCrossCheckPreventsAdjectiveFromBecomingAdverbLy() {
        // Even if a word ends in -ly and has a known stem, DB POS="adjective" blocks ADVERB_LY
        EnglishLexiconService.MorphologyAnalysis res = fullLexicon.analyzeMorphology("CALMLY", "adjective");
        assertFalse(res.verified());
        assertEquals("BASE", res.formCode());

        // DB POS="adverb" permits valid ADVERB_LY
        EnglishLexiconService.MorphologyAnalysis adv = fullLexicon.analyzeMorphology("QUICKLY", "adverb");
        assertVerified(adv, "ADVERB_LY", "QUICK");
    }

    @Test
    void authoritativeCombatAppliesMorphologyBonusOnlyForVerifiedDerivationsNotFalsePositives() {
        // Test 1: False positive "ONLY" -> ZERO morphology bonus, morphologyVerified=false
        RaidSession onlySession = createCombatSession("BOSS_ARCHIVE_PHANTOM", 300, 0,
                List.of(
                        List.of("O", "N", "L", "Y", "X", "Z", "Q"),
                        List.of("A", "B", "C", "D", "E", "F", "G"),
                        List.of("H", "I", "J", "K", "M", "P", "R"),
                        List.of("S", "T", "U", "V", "W", "A", "E"),
                        List.of("N", "R", "T", "O", "I", "S", "D")
                ));
        LexRaidSubmitWordRequest onlyReq = new LexRaidSubmitWordRequest();
        onlyReq.setUserId(10L);
        onlyReq.setActionId("v1-morph-only");
        onlyReq.setSubmittedWord("ONLY");
        onlyReq.setPath(List.of(tile(0, 0, "O"), tile(0, 1, "N"), tile(0, 2, "L"), tile(0, 3, "Y")));

        LexRaidActionResultDto onlyRes = raidService.submitWord(onlySession.getRaidSessionId(), onlyReq);
        assertTrue(onlyRes.isAccepted());
        assertFalse(onlyRes.isMorphologyVerified(), "ONLY must NOT receive verified morphology combat bonus");
        assertEquals("BASE", onlyRes.getMorphologyForm());
        assertNull(onlyRes.getMorphologyEffectCode());
        assertEquals(0, onlyRes.getMorphologyBonusDamage());

        // Test 2: Verified "-ly" adverb "QUICKLY" -> AFFIX_HASTE (+2 dmg & extra cooldown tick)
        RaidSession quicklySession = createCombatSession("BOSS_ARCHIVE_PHANTOM", 300, 0,
                List.of(
                        List.of("Q", "U", "I", "C", "K", "L", "Y"),
                        List.of("A", "B", "C", "D", "E", "F", "G"),
                        List.of("H", "I", "J", "K", "M", "P", "R"),
                        List.of("S", "T", "U", "V", "W", "A", "E"),
                        List.of("N", "R", "T", "O", "I", "S", "D")
                ));
        quicklySession.setSkillCooldownsJson("{\"heavy_slash\":3}");
        LexRaidSubmitWordRequest quickReq = new LexRaidSubmitWordRequest();
        quickReq.setUserId(10L);
        quickReq.setActionId("v1-morph-quickly");
        quickReq.setSubmittedWord("QUICKLY");
        quickReq.setPath(List.of(
                tile(0, 0, "Q"), tile(0, 1, "U"), tile(0, 2, "I"), tile(0, 3, "C"),
                tile(0, 4, "K"), tile(0, 5, "L"), tile(0, 6, "Y")
        ));

        LexRaidActionResultDto quickRes = raidService.submitWord(quicklySession.getRaidSessionId(), quickReq);
        assertTrue(quickRes.isAccepted());
        assertTrue(quickRes.isMorphologyVerified());
        assertEquals("ADVERB_LY", quickRes.getMorphologyForm());
        assertEquals("QUICK", quickRes.getMorphologyRoot());
        assertEquals("AFFIX_HASTE", quickRes.getMorphologyEffectCode());
        assertEquals(2, quickRes.getMorphologyBonusDamage());
        // Cooldown started at 3 -> normal turn tick (-1) + AFFIX_HASTE extra tick (-1) = 1
        assertEquals(1, quickRes.getSkillCooldowns().get("heavy_slash"));
    }

    // =========================================================================
    // FEATURE B — VOCABULARY -> QUIZ -> MASTERY -> RECALL LOOP TESTS
    // =========================================================================

    @Test
    void quizCorrectAnswerUpdatesMasteryWithoutSilentlyMarkingMasteredOnFirstTry() {
        User user = makeUser(55L);
        VocabularyWord word = makeWord(7L, "encrypt", "verb", "mã hóa");
        QuestionSet qs = makeQuestionSet(4L, 2);
        Question q = makeQuestion(17L, qs, word, 20);
        Answer correctAns = makeAnswer(101L, q, "encrypt", true);
        GameSession session = makeQuizSession(800L, user, qs);

        when(gameSessionRepository.findByIdForUpdate(800L)).thenReturn(Optional.of(session));
        when(gameSessionRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(quizAttemptRepository.existsByGameSessionGameSessionIdAndQuestionQuestionId(800L, 17L)).thenReturn(false);
        when(questionRepository.findById(17L)).thenReturn(Optional.of(q));
        when(answerRepository.findFirstByQuestionQuestionIdAndIsCorrectTrue(17L)).thenReturn(Optional.of(correctAns));
        when(answerRepository.findById(101L)).thenReturn(Optional.of(correctAns));
        when(quizAttemptRepository.countByGameSessionGameSessionId(800L)).thenReturn(1L);
        when(userWordMasteryRepository.findByUserUserIdAndWordWordId(55L, 7L)).thenReturn(Optional.empty());
        when(userWordMasteryRepository.save(any(UserWordMastery.class))).thenAnswer(inv -> inv.getArgument(0));
        when(rpgProgressionService.calculateQuizXp(anyInt())).thenReturn(15);
        when(rpgProgressionService.calculateQuizCoins(anyInt())).thenReturn(5);

        QuizSubmitAnswerRequest req = new QuizSubmitAnswerRequest();
        req.setQuestionId(17L);
        req.setSelectedAnswerId(101L);

        QuizSubmitAnswerResultDto res = quizService.submitAnswer(800L, req, 55L);

        assertTrue(res.isCorrect());
        assertTrue(res.isMasteryUpdated());
        assertEquals(7L, res.getLinkedWordId());
        assertEquals("encrypt", res.getLinkedWordText());
        assertEquals("REVIEWED_CORRECT", res.getMasteryState(), "Single quiz answer must NOT silently mark MASTERED");
        assertEquals(15, res.getMasteryScore());
        assertEquals(1, res.getIntervalDays());
        assertFalse(res.isDueForRecall());
        assertNotNull(res.getNextReviewAt());
    }

    @Test
    void quizIncorrectAnswerSchedulesWordImmediatelyDueForRecallAndDemotesMastered() {
        User user = makeUser(55L);
        VocabularyWord word = makeWord(5L, "algorithm", "noun", "thuật toán");
        QuestionSet qs = makeQuestionSet(4L, 2);
        Question q = makeQuestion(16L, qs, word, 20);
        Answer correctAns = makeAnswer(102L, q, "algorithm", true);
        Answer wrongAns = makeAnswer(103L, q, "database", false);
        GameSession session = makeQuizSession(801L, user, qs);

        UserWordMastery existing = new UserWordMastery();
        existing.setUser(user);
        existing.setWord(word);
        existing.setMasteryState("MASTERED");
        existing.setMasteryScore(BigDecimal.valueOf(60));
        existing.setTimesSeen(4);
        existing.setTimesReviewed(3);
        existing.setTimesAnsweredCorrect(3);
        existing.setRecallStreak(3);
        existing.setIntervalDays(7);
        existing.setEaseFactor(new BigDecimal("2.50"));
        existing.setLapses(0);
        existing.setWeaknessScore(BigDecimal.ZERO);

        when(gameSessionRepository.findByIdForUpdate(801L)).thenReturn(Optional.of(session));
        when(gameSessionRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(quizAttemptRepository.existsByGameSessionGameSessionIdAndQuestionQuestionId(801L, 16L)).thenReturn(false);
        when(questionRepository.findById(16L)).thenReturn(Optional.of(q));
        when(answerRepository.findFirstByQuestionQuestionIdAndIsCorrectTrue(16L)).thenReturn(Optional.of(correctAns));
        when(answerRepository.findById(103L)).thenReturn(Optional.of(wrongAns));
        when(quizAttemptRepository.countByGameSessionGameSessionId(801L)).thenReturn(1L);
        when(userWordMasteryRepository.findByUserUserIdAndWordWordId(55L, 5L)).thenReturn(Optional.of(existing));
        when(userWordMasteryRepository.save(any(UserWordMastery.class))).thenAnswer(inv -> inv.getArgument(0));
        when(rpgProgressionService.calculateQuizXp(anyInt())).thenReturn(0);
        when(rpgProgressionService.calculateQuizCoins(anyInt())).thenReturn(0);

        QuizSubmitAnswerRequest req = new QuizSubmitAnswerRequest();
        req.setQuestionId(16L);
        req.setSelectedAnswerId(103L);

        QuizSubmitAnswerResultDto res = quizService.submitAnswer(801L, req, 55L);

        assertFalse(res.isCorrect());
        assertTrue(res.isMasteryUpdated());
        assertTrue(res.isDueForRecall(), "Missed quiz word must become immediately due for Recall");
        assertEquals("REVIEWED_CORRECT", res.getMasteryState(), "Previously MASTERED word should demote on lapse");
        assertEquals(48, res.getMasteryScore());
        assertEquals(1, existing.getLapses());
        assertEquals(0, existing.getRecallStreak());
        assertFalse(existing.getNextReviewAt().isAfter(LocalDateTime.now().plusSeconds(5)));
    }

    @Test
    void duplicateQuizSubmissionIsRejectedWithoutDoubleUpdatingMastery() {
        User user = makeUser(55L);
        QuestionSet qs = makeQuestionSet(4L, 2);
        GameSession session = makeQuizSession(802L, user, qs);

        when(gameSessionRepository.findByIdForUpdate(802L)).thenReturn(Optional.of(session));
        when(quizAttemptRepository.existsByGameSessionGameSessionIdAndQuestionQuestionId(802L, 16L)).thenReturn(true);

        QuizSubmitAnswerRequest req = new QuizSubmitAnswerRequest();
        req.setQuestionId(16L);
        req.setSelectedAnswerId(102L);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> quizService.submitAnswer(802L, req, 55L));
        assertTrue(ex.getMessage().contains("da duoc tra loi"));
        verify(userWordMasteryRepository, never()).save(any());
    }

    // =========================================================================
    // FEATURE C — ORIGINAL BOSS PROTOTYPE (BOSS_COMPILER_WARDEN — ROTE CARAPACE)
    // =========================================================================

    @Test
    void compilerWardenResistsShortRoteWordsShattersOnVerifiedMorphologyAndExposesNextTurn() {
        // Board has: TIME (short rote 4-letter base), DEVELOPED (verified PAST_ED), WATER (5-letter base for exposed hit)
        RaidSession wardenSession = createCombatSession("BOSS_COMPILER_WARDEN", 350, 30,
                List.of(
                        List.of("T", "I", "M", "E", "D", "E", "V"),
                        List.of("E", "L", "O", "P", "E", "D", "W"),
                        List.of("A", "T", "E", "R", "S", "C", "H"),
                        List.of("N", "B", "G", "K", "U", "F", "P"),
                        List.of("R", "I", "O", "A", "L", "M", "N")
                ));

        // 1. Short non-topic base word "TIME" while ARMORED -> CARAPACE_RESISTED (-40% DMG, +3 Boss Shield)
        LexRaidSubmitWordRequest roteReq = new LexRaidSubmitWordRequest();
        roteReq.setUserId(10L);
        roteReq.setActionId("cw-rote-1");
        roteReq.setSubmittedWord("TIME");
        roteReq.setPath(List.of(tile(0, 0, "T"), tile(0, 1, "I"), tile(0, 2, "M"), tile(0, 3, "E")));

        LexRaidActionResultDto roteRes = raidService.submitWord(wardenSession.getRaidSessionId(), roteReq);
        assertTrue(roteRes.isAccepted());
        assertEquals("ROTE_CARAPACE", roteRes.getBossMechanicCode());
        assertEquals("ARMORED", roteRes.getBossMechanicState());
        assertEquals("CARAPACE_RESISTED", roteRes.getBossMechanicEvent());
        // Base 4-letter word dmg = 4*5 + 1*2 = 22 -> Rote Carapace reduces by 40% to 13!
        int roteTotalDmg = roteRes.getShieldDamage() + roteRes.getDamageDealt();
        assertEquals(13, roteTotalDmg, "4-letter rote word (base 22) must be resisted by 40% to 13 DMG");
        // Boss started at 30 shield -> reinforced +3 (33) -> took 13 shield damage = 20 remaining
        assertEquals(20, roteRes.getBossShieldRemaining(), "Boss shield should reinforce +3 before resisting rote word");

        // Refresh board snapshot to match our deterministic grid for next test turn
        BoardSnapshot snap2 = new BoardSnapshot();
        snap2.setRaidSession(wardenSession);
        snap2.setSnapshotNo(2);
        snap2.setBoardJson("["
                + "[\"T\",\"I\",\"M\",\"E\",\"D\",\"E\",\"V\"],"
                + "[\"E\",\"L\",\"O\",\"P\",\"E\",\"D\",\"W\"],"
                + "[\"A\",\"T\",\"E\",\"R\",\"S\",\"C\",\"H\"],"
                + "[\"N\",\"B\",\"G\",\"K\",\"U\",\"F\",\"P\"],"
                + "[\"R\",\"I\",\"O\",\"A\",\"L\",\"M\",\"N\"]"
                + "]");
        when(boardSnapshotRepository.findTopByRaidSessionRaidSessionIdOrderBySnapshotNoDesc(wardenSession.getRaidSessionId()))
                .thenReturn(Optional.of(snap2));

        // 2. Verified morphology word "DEVELOPED" (PAST_ED) -> CARAPACE_SHATTERED -> enters SHATTERED state for next turn!
        LexRaidSubmitWordRequest shatterReq = new LexRaidSubmitWordRequest();
        shatterReq.setUserId(10L);
        shatterReq.setActionId("cw-shatter-2");
        shatterReq.setSubmittedWord("DEVELOPED");
        shatterReq.setPath(List.of(
                tile(0, 4, "D"), tile(0, 5, "E"), tile(0, 6, "V"),
                tile(1, 0, "E"), tile(1, 1, "L"), tile(1, 2, "O"),
                tile(1, 3, "P"), tile(1, 4, "E"), tile(1, 5, "D")
        ));

        LexRaidActionResultDto shatterRes = raidService.submitWord(wardenSession.getRaidSessionId(), shatterReq);
        assertTrue(shatterRes.isAccepted());
        assertTrue(shatterRes.isMorphologyVerified());
        assertEquals("PAST_ED", shatterRes.getMorphologyForm());
        assertEquals("CARAPACE_SHATTERED", shatterRes.getBossMechanicEvent());
        assertEquals("SHATTERED", shatterRes.getBossMechanicState(),
                "After end-of-turn tick (2 -> 1), Compiler Warden must remain SHATTERED for player's next turn");

        // 3. Exposed hit on next turn ("WATER") -> CARAPACE_EXPOSED_HIT (+35% DMG) and reforms back to ARMORED after boss turn!
        LexRaidSubmitWordRequest exposedReq = new LexRaidSubmitWordRequest();
        exposedReq.setUserId(10L);
        exposedReq.setActionId("cw-exposed-3");
        exposedReq.setSubmittedWord("WATER");
        exposedReq.setPath(List.of(
                tile(1, 6, "W"), tile(2, 0, "A"), tile(2, 1, "T"), tile(2, 2, "E"), tile(2, 3, "R")
        ));

        LexRaidActionResultDto exposedRes = raidService.submitWord(wardenSession.getRaidSessionId(), exposedReq);
        assertTrue(exposedRes.isAccepted());
        assertEquals("CARAPACE_EXPOSED_HIT", exposedRes.getBossMechanicEvent());
        assertEquals("ARMORED", exposedRes.getBossMechanicState(),
                "After exposed window is consumed and boss turn ticks (1 -> 0), Carapace must reform to ARMORED");
    }

    @Test
    void nonPrototypeBossDoesNotActivateRoteCarapace() {
        RaidSession normalSession = createCombatSession("BOSS_ARCHIVE_PHANTOM", 300, 20,
                List.of(
                        List.of("T", "I", "M", "E", "A", "B", "C"),
                        List.of("D", "E", "F", "G", "H", "I", "J"),
                        List.of("K", "L", "M", "N", "O", "P", "Q"),
                        List.of("R", "S", "T", "U", "V", "W", "X"),
                        List.of("A", "E", "I", "O", "U", "S", "N")
                ));
        LexRaidSubmitWordRequest req = new LexRaidSubmitWordRequest();
        req.setUserId(10L);
        req.setActionId("non-warden-1");
        req.setSubmittedWord("TIME");
        req.setPath(List.of(tile(0, 0, "T"), tile(0, 1, "I"), tile(0, 2, "M"), tile(0, 3, "E")));

        LexRaidActionResultDto res = raidService.submitWord(normalSession.getRaidSessionId(), req);
        assertTrue(res.isAccepted());
        assertNull(res.getBossMechanicCode());
        assertNull(res.getBossMechanicState());
        assertNull(res.getBossMechanicEvent());
    }

    // =========================================================================
    // HELPERS
    // =========================================================================

    private void assertVerified(EnglishLexiconService.MorphologyAnalysis a, String expectedForm, String expectedRoot) {
        assertTrue(a.verified(), "Expected verified morphology for " + a.normalizedWord() + ", got: " + a);
        assertTrue(a.derived(), "Expected derived=true for " + a.normalizedWord());
        assertEquals(expectedForm, a.formCode(), "Wrong formCode for " + a.normalizedWord());
        assertEquals(expectedRoot, a.rootCandidate(), "Wrong root for " + a.normalizedWord());
    }

    private WordPathTileDto tile(int r, int c, String val) {
        WordPathTileDto dto = new WordPathTileDto();
        dto.setRow(r);
        dto.setCol(c);
        dto.setValue(val);
        return dto;
    }

    private RaidSession createCombatSession(String bossCode, int hp, int shield, List<List<String>> grid) {
        long sid = 900L + new Random().nextInt(10000);
        User user = makeUser(10L);
        Boss boss = new Boss();
        boss.setBossId(2L);
        boss.setCode(bossCode);
        boss.setName("BOSS_COMPILER_WARDEN".equals(bossCode) ? "Compiler Warden" : "Archive Phantom");
        boss.setBaseHp(hp);
        boss.setBaseShield(shield);
        boss.setRageThreshold(50);

        VocabularySet set = new VocabularySet();
        set.setVocabularySetId(1L);

        Stage stage = new Stage();
        stage.setStageId("BOSS_COMPILER_WARDEN".equals(bossCode) ? 2L : 1L);
        stage.setChapterNo(2);
        stage.setBoardRows(5);
        stage.setBoardCols(7);
        stage.setTurnLimit(10);
        stage.setVocabularySet(set);
        stage.setBoss(boss);

        GameSession gs = new GameSession();
        gs.setGameSessionId(sid + 50000L);
        gs.setUser(user);
        gs.setStatus("IN_PROGRESS");

        RaidSession rs = new RaidSession();
        rs.setRaidSessionId(sid);
        rs.setGameSession(gs);
        rs.setStage(stage);
        rs.setStatus("ACTIVE");
        rs.setCurrentRound(1);
        rs.setWaveIndex(1);
        rs.setTotalWaves(1);
        rs.setPlayMode("CAMPAIGN");
        rs.setHeroCode("warrior");
        rs.setPlayerHp(112);
        rs.setPlayerMaxHp(112);
        rs.setBossHpRemaining(hp);
        rs.setBossShieldRemaining(shield);
        rs.setComboCount(0);
        rs.setManaValue(2);
        rs.setRageValue(0);
        rs.setTotalScore(0);
        rs.setClueProgressJson("[]");
        rs.setBossStatusesJson("{}");
        rs.setSkillCooldownsJson("{}");
        rs.setEncounterRosterJson("[{\"waveIndex\":1,\"enemyCode\":\"" + bossCode + "\",\"enemyName\":\"" + boss.getName() + "\",\"boss\":true,\"maxHp\":" + hp + ",\"shield\":" + shield + "}]");

        StringBuilder boardJson = new StringBuilder("[");
        for (int r = 0; r < grid.size(); r++) {
            if (r > 0) boardJson.append(',');
            boardJson.append('[');
            for (int c = 0; c < grid.get(r).size(); c++) {
                if (c > 0) boardJson.append(',');
                boardJson.append('"').append(grid.get(r).get(c)).append('"');
            }
            boardJson.append(']');
        }
        boardJson.append(']');

        BoardSnapshot snap = new BoardSnapshot();
        snap.setRaidSession(rs);
        snap.setSnapshotNo(1);
        snap.setBoardJson(boardJson.toString());

        lenient().when(raidSessionRepository.findByIdForUpdate(sid)).thenReturn(Optional.of(rs));
        lenient().when(raidSessionRepository.findById(sid)).thenReturn(Optional.of(rs));
        lenient().when(stageCoreWordRepository.findByStageStageIdOrderByRevealOrderAsc(stage.getStageId())).thenReturn(List.of());
        lenient().when(vocabularyWordRepository.findAllActiveByVocabularySetId(1L)).thenReturn(List.of());
        lenient().when(vocabularyWordRepository.findTop40ByVocabularySetVocabularySetIdOrderByWordTextAsc(1L)).thenReturn(List.of());
        lenient().when(vocabularyWordRepository.findByVocabularySetVocabularySetIdAndNormalizedText(eq(1L), anyString())).thenReturn(Optional.empty());
        lenient().when(vocabularyWordRepository.findFirstByNormalizedTextIgnoreCaseAndIsActiveTrue(anyString())).thenReturn(Optional.empty());
        lenient().when(boardSnapshotRepository.findTopByRaidSessionRaidSessionIdOrderBySnapshotNoDesc(sid)).thenReturn(Optional.of(snap));
        lenient().when(wordSubmitEventRepository.findByRaidSessionRaidSessionIdAndActionId(eq(sid), anyString())).thenReturn(Optional.empty());
        lenient().when(wordSubmitEventRepository.findByRaidSessionRaidSessionIdAndIsValidTrue(sid)).thenReturn(List.of());
        lenient().when(wordSubmitEventRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        lenient().when(raidSessionRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        return rs;
    }

    private User makeUser(Long id) {
        User u = new User();
        u.setUserId(id);
        u.setUsername("v1user" + id);
        u.setXpTotal(0);
        u.setLevelCurrent(1);
        u.setCoins(0);
        return u;
    }

    private VocabularyWord makeWord(Long id, String text, String pos, String meaningVi) {
        VocabularyWord w = new VocabularyWord();
        w.setWordId(id);
        w.setWordText(text);
        w.setNormalizedText(text.toLowerCase(Locale.ROOT));
        w.setPartOfSpeech(pos);
        w.setMeaningVi(meaningVi);
        w.setIsActive(true);
        return w;
    }

    private QuestionSet makeQuestionSet(Long id, int totalQuestions) {
        QuestionSet qs = new QuestionSet();
        qs.setQuestionSetId(id);
        qs.setTitle("IELTS Tech Core");
        qs.setTotalQuestions(totalQuestions);
        qs.setStatus("ACTIVE");
        return qs;
    }

    private Question makeQuestion(Long id, QuestionSet qs, VocabularyWord word, int points) {
        Question q = new Question();
        q.setQuestionId(id);
        q.setQuestionSet(qs);
        q.setWord(word);
        q.setQuestionType("MULTIPLE_CHOICE");
        q.setQuestionText("Meaning of " + (word != null ? word.getWordText() : "test") + "?");
        q.setDifficulty("B2");
        q.setPointsBase(points);
        q.setOrderNo(1);
        q.setStatus("ACTIVE");
        return q;
    }

    private Answer makeAnswer(Long id, Question q, String text, boolean correct) {
        Answer a = new Answer();
        a.setAnswerId(id);
        a.setQuestion(q);
        a.setAnswerText(text);
        a.setIsCorrect(correct);
        a.setAnswerOrder(correct ? 1 : 2);
        return a;
    }

    private GameSession makeQuizSession(Long sessionId, User user, QuestionSet qs) {
        GameSession s = new GameSession();
        s.setGameSessionId(sessionId);
        s.setUser(user);
        s.setStatus("IN_PROGRESS");
        s.setScoreTotal(0);
        s.setMetadataJson("{\"mode\":\"quiz\",\"questionSetId\":" + qs.getQuestionSetId() + "}");
        return s;
    }
}
