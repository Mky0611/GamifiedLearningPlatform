package org.example.service;

import org.example.config.LexRaidBalanceConfig;
import org.example.config.RpgCatalogRegistry;
import org.example.dto.*;
import org.example.entity.*;
import org.example.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ThreadLocalRandom;

@Service
public class LexRaidServiceImpl implements LexRaidService {

    private static final String ACTIVE_STATUS = "ACTIVE";
    private static final String IN_PROGRESS = "IN_PROGRESS";
    private static final String COMPLETED = "COMPLETED";
    private static final String FAILED = "FAILED";
    private static final String ABANDONED = "ABANDONED";
    private static final String CAMPAIGN = "CAMPAIGN";
    private static final String DEFAULT_BOARD_REASON = "MANUAL_SAVE";
    private static final String WON = "WON";
    private static final String LOST = "LOST";
    private static final int DISCOVERY_MASTERY_SCORE_CAP = 40;
    private static final String ENGLISH_LETTER_POOL =
            "EEEEEEEEEEEEEEAAAAAAAAAAIIIIIIIIIIOOOOOOOOOUUUUU" +
            "TTTTTTTTNNNNNNNNSSSSSSSSRRRRRRRRHHHHHLLLLLLDDDDDD" +
            "CCCCMMMMMPPPPPPBBBFFFGGGGWWYYYYKKVVJXZQ";

    private final StageRepository stageRepository;
    private final StageObjectiveRepository stageObjectiveRepository;
    private final StageCoreWordRepository stageCoreWordRepository;
    private final VocabularyWordRepository vocabularyWordRepository;
    private final UserRepository userRepository;
    private final GameModeRepository gameModeRepository;
    private final GameSessionRepository gameSessionRepository;
    private final RaidSessionRepository raidSessionRepository;
    private final BoardSnapshotRepository boardSnapshotRepository;
    private final WordSubmitEventRepository wordSubmitEventRepository;
    private final CoreWordGuessEventRepository coreWordGuessEventRepository;
    private final UserWordMasteryRepository userWordMasteryRepository;
    private final UserStageProgressRepository userStageProgressRepository;
    private final BossRepository bossRepository;
    private final RpgProgressionService rpgProgressionService;
    private final EnglishLexiconService englishLexiconService;
    private final LexRaidBalanceConfig balanceConfig;
    private final RpgCatalogRegistry catalogRegistry;
    private final HeroOwnershipRepository heroOwnershipRepository;
    private final UserSkillUnlockRepository userSkillUnlockRepository;
    private final UserHeroLoadoutRepository userHeroLoadoutRepository;
    private final SkillCastEventRepository skillCastEventRepository;
    private final ProgressionService progressionService;
    private final LexRaidCombatEngine combatEngine;
    private final BossActionEventRepository bossActionEventRepository;
    private final RaidRoundRepository raidRoundRepository;

    @Autowired(required = false)
    private RewardTransactionRepository rewardTransactionRepository;

    @Autowired(required = false)
    private AscensionTowerRunRepository ascensionTowerRunRepository;

    public void setAscensionTowerRunRepository(AscensionTowerRunRepository ascensionTowerRunRepository) {
        this.ascensionTowerRunRepository = ascensionTowerRunRepository;
    }

    public LexRaidServiceImpl(
            StageRepository stageRepository,
            StageObjectiveRepository stageObjectiveRepository,
            StageCoreWordRepository stageCoreWordRepository,
            VocabularyWordRepository vocabularyWordRepository,
            UserRepository userRepository,
            GameModeRepository gameModeRepository,
            GameSessionRepository gameSessionRepository,
            RaidSessionRepository raidSessionRepository,
            BoardSnapshotRepository boardSnapshotRepository,
            WordSubmitEventRepository wordSubmitEventRepository,
            CoreWordGuessEventRepository coreWordGuessEventRepository,
            UserWordMasteryRepository userWordMasteryRepository,
            UserStageProgressRepository userStageProgressRepository,
            BossRepository bossRepository,
            RpgProgressionService rpgProgressionService
    ) {
        this(
                stageRepository, stageObjectiveRepository, stageCoreWordRepository, vocabularyWordRepository,
                userRepository, gameModeRepository, gameSessionRepository, raidSessionRepository,
                boardSnapshotRepository, wordSubmitEventRepository, coreWordGuessEventRepository,
                userWordMasteryRepository, userStageProgressRepository, bossRepository, rpgProgressionService,
                new EnglishLexiconService(), new LexRaidBalanceConfig()
        );
    }

    public LexRaidServiceImpl(
            StageRepository stageRepository,
            StageObjectiveRepository stageObjectiveRepository,
            StageCoreWordRepository stageCoreWordRepository,
            VocabularyWordRepository vocabularyWordRepository,
            UserRepository userRepository,
            GameModeRepository gameModeRepository,
            GameSessionRepository gameSessionRepository,
            RaidSessionRepository raidSessionRepository,
            BoardSnapshotRepository boardSnapshotRepository,
            WordSubmitEventRepository wordSubmitEventRepository,
            CoreWordGuessEventRepository coreWordGuessEventRepository,
            UserWordMasteryRepository userWordMasteryRepository,
            UserStageProgressRepository userStageProgressRepository,
            BossRepository bossRepository,
            RpgProgressionService rpgProgressionService,
            EnglishLexiconService englishLexiconService,
            LexRaidBalanceConfig balanceConfig
    ) {
        this(
                stageRepository, stageObjectiveRepository, stageCoreWordRepository, vocabularyWordRepository,
                userRepository, gameModeRepository, gameSessionRepository, raidSessionRepository,
                boardSnapshotRepository, wordSubmitEventRepository, coreWordGuessEventRepository,
                userWordMasteryRepository, userStageProgressRepository, bossRepository, rpgProgressionService,
                englishLexiconService, balanceConfig, new RpgCatalogRegistry(),
                null, null, null, null, null,
                new LexRaidCombatEngine(), null, null
        );
    }

    public LexRaidServiceImpl(
            StageRepository stageRepository,
            StageObjectiveRepository stageObjectiveRepository,
            StageCoreWordRepository stageCoreWordRepository,
            VocabularyWordRepository vocabularyWordRepository,
            UserRepository userRepository,
            GameModeRepository gameModeRepository,
            GameSessionRepository gameSessionRepository,
            RaidSessionRepository raidSessionRepository,
            BoardSnapshotRepository boardSnapshotRepository,
            WordSubmitEventRepository wordSubmitEventRepository,
            CoreWordGuessEventRepository coreWordGuessEventRepository,
            UserWordMasteryRepository userWordMasteryRepository,
            UserStageProgressRepository userStageProgressRepository,
            BossRepository bossRepository,
            RpgProgressionService rpgProgressionService,
            EnglishLexiconService englishLexiconService,
            LexRaidBalanceConfig balanceConfig,
            RpgCatalogRegistry catalogRegistry,
            HeroOwnershipRepository heroOwnershipRepository,
            UserSkillUnlockRepository userSkillUnlockRepository,
            UserHeroLoadoutRepository userHeroLoadoutRepository,
            SkillCastEventRepository skillCastEventRepository,
            ProgressionService progressionService
    ) {
        this(
                stageRepository, stageObjectiveRepository, stageCoreWordRepository, vocabularyWordRepository,
                userRepository, gameModeRepository, gameSessionRepository, raidSessionRepository,
                boardSnapshotRepository, wordSubmitEventRepository, coreWordGuessEventRepository,
                userWordMasteryRepository, userStageProgressRepository, bossRepository, rpgProgressionService,
                englishLexiconService, balanceConfig, catalogRegistry,
                heroOwnershipRepository, userSkillUnlockRepository, userHeroLoadoutRepository,
                skillCastEventRepository, progressionService,
                new LexRaidCombatEngine(), null, null
        );
    }

    @Autowired
    public LexRaidServiceImpl(
            StageRepository stageRepository,
            StageObjectiveRepository stageObjectiveRepository,
            StageCoreWordRepository stageCoreWordRepository,
            VocabularyWordRepository vocabularyWordRepository,
            UserRepository userRepository,
            GameModeRepository gameModeRepository,
            GameSessionRepository gameSessionRepository,
            RaidSessionRepository raidSessionRepository,
            BoardSnapshotRepository boardSnapshotRepository,
            WordSubmitEventRepository wordSubmitEventRepository,
            CoreWordGuessEventRepository coreWordGuessEventRepository,
            UserWordMasteryRepository userWordMasteryRepository,
            UserStageProgressRepository userStageProgressRepository,
            BossRepository bossRepository,
            RpgProgressionService rpgProgressionService,
            EnglishLexiconService englishLexiconService,
            LexRaidBalanceConfig balanceConfig,
            RpgCatalogRegistry catalogRegistry,
            HeroOwnershipRepository heroOwnershipRepository,
            UserSkillUnlockRepository userSkillUnlockRepository,
            UserHeroLoadoutRepository userHeroLoadoutRepository,
            SkillCastEventRepository skillCastEventRepository,
            ProgressionService progressionService,
            LexRaidCombatEngine combatEngine,
            BossActionEventRepository bossActionEventRepository,
            RaidRoundRepository raidRoundRepository
    ) {
        this.stageRepository = stageRepository;
        this.stageObjectiveRepository = stageObjectiveRepository;
        this.stageCoreWordRepository = stageCoreWordRepository;
        this.vocabularyWordRepository = vocabularyWordRepository;
        this.userRepository = userRepository;
        this.gameModeRepository = gameModeRepository;
        this.gameSessionRepository = gameSessionRepository;
        this.raidSessionRepository = raidSessionRepository;
        this.boardSnapshotRepository = boardSnapshotRepository;
        this.wordSubmitEventRepository = wordSubmitEventRepository;
        this.coreWordGuessEventRepository = coreWordGuessEventRepository;
        this.userWordMasteryRepository = userWordMasteryRepository;
        this.userStageProgressRepository = userStageProgressRepository;
        this.bossRepository = bossRepository;
        this.rpgProgressionService = rpgProgressionService;
        this.englishLexiconService = englishLexiconService != null ? englishLexiconService : new EnglishLexiconService();
        this.balanceConfig = balanceConfig != null ? balanceConfig : new LexRaidBalanceConfig();
        this.catalogRegistry = catalogRegistry != null ? catalogRegistry : new RpgCatalogRegistry();
        this.heroOwnershipRepository = heroOwnershipRepository;
        this.userSkillUnlockRepository = userSkillUnlockRepository;
        this.userHeroLoadoutRepository = userHeroLoadoutRepository;
        this.skillCastEventRepository = skillCastEventRepository;
        this.progressionService = progressionService;
        this.combatEngine = combatEngine != null ? combatEngine : new LexRaidCombatEngine();
        this.bossActionEventRepository = bossActionEventRepository;
        this.raidRoundRepository = raidRoundRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public List<StageCardDto> getActiveStages() {
        return stageRepository.findByStatusOrderByChapterNoAscStageNoAsc(ACTIVE_STATUS).stream()
                .map(this::toStageCardDto)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public StageCardDto getStageDetail(Long stageId) {
        return toStageCardDto(getStageOrThrow(stageId));
    }

    @Override
    @Transactional(readOnly = true)
    public StageCardDto getRecommendedStage() {
        Stage stage = stageRepository.findFirstByStatusOrderByChapterNoAscStageNoAsc(ACTIVE_STATUS)
                .orElseThrow(() -> new IllegalStateException("Khong co stage active de de xuat"));
        return toStageCardDto(stage);
    }

    @Override
    @Transactional(readOnly = true)
    public LexRaidStageRuntimeDto getStageRuntime(Long stageId) {
        Stage stage = getStageOrThrow(stageId);
        List<StageObjective> objectives = stageObjectiveRepository.findByStageStageIdOrderBySortOrderAsc(stageId);
        List<StageCoreWord> coreWords = stageCoreWordRepository.findByStageStageIdOrderByRevealOrderAsc(stageId);
        Set<Long> solvedIds = combatEngine.parseSolvedCoreWordIds(null);
        StageCoreWord activeCoreWord = resolveActiveCoreWord(coreWords, solvedIds);
        int activeCoreIndex = resolveActiveCoreIndex(coreWords, activeCoreWord);

        long runtimeSeed = (stage.getStageId() != null ? stage.getStageId() : 1L) * 31L
                + LocalDateTime.now().toLocalDate().toEpochDay();
        List<VocabularyWord> rawVocabulary = loadSampledSetVocabulary(
                stage.getVocabularySet() != null ? stage.getVocabularySet().getVocabularySetId() : null,
                null,
                runtimeSeed,
                40
        );
        List<VocabularyWord> vocabulary = rawVocabulary.stream()
                .filter(this::isEnglishLexiconWord)
                .toList();
        List<String> topicWords = vocabulary.stream()
                .filter(w -> isBoardEligible(w.getWordText()))
                .map(VocabularyWord::getWordText)
                .limit(12)
                .toList();

        // D-04A / CF-01: Never expose plaintext unsolved coreWord in public runtime payloads
        String activeRawWord = activeCoreWord != null && activeCoreWord.getWord() != null
                ? activeCoreWord.getWord().getWordText()
                : null;
        int activeWordLen = activeRawWord != null ? normalizeWord(activeRawWord).length() : 0;
        String activeMask = activeRawWord != null ? combatEngine.maskCoreWord(activeRawWord, 0) : null;

        return LexRaidStageRuntimeDto.builder()
                .stage(toStageCardDto(stage))
                .topicCode(stage.getTopic() != null ? stage.getTopic().getCode() : null)
                .topicName(stage.getTopic() != null ? stage.getTopic().getName() : null)
                .vocabularySetTitle(stage.getVocabularySet() != null ? stage.getVocabularySet().getTitle() : null)
                .stageCoreWordId(activeCoreWord != null ? activeCoreWord.getStageCoreWordId() : null)
                .coreWord(null)
                .coreWordLength(activeWordLen > 0 ? activeWordLen : null)
                .coreWordMask(activeMask)
                .clueText(resolveClueText(activeCoreWord))
                .activeCoreIndex(activeCoreIndex)
                .activeStageCoreWordId(activeCoreWord != null ? activeCoreWord.getStageCoreWordId() : null)
                .activeCoreWord(null)
                .activeCoreWordLength(activeWordLen > 0 ? activeWordLen : null)
                .activeCoreWordMask(activeMask)
                .activeClueText(resolveClueText(activeCoreWord))
                .coreWords(toCoreWordDtos(coreWords, solvedIds, 0))
                .objectives(objectives.stream().map(o -> StageObjectiveDto.builder()
                        .objectiveType(o.getObjectiveType())
                        .description(o.getDescription())
                        .targetValue(o.getTargetValue())
                        .sortOrder(o.getSortOrder())
                        .build()).toList())
                .topicWords(topicWords)
                .vocabulary(vocabulary.stream().map(this::toVocabularyWordDto).toList())
                .board(buildBoard(stage, vocabulary, activeCoreWord))
                .build();
    }

    @Override
    @Transactional
    public LexRaidSessionDto startSession(LexRaidSessionStartRequest request) {
        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new IllegalArgumentException("Khong tim thay user voi id = " + request.getUserId()));
        Stage stage = getStageOrThrow(request.getStageId());
        String playMode = "PRACTICE".equalsIgnoreCase(request.getPlayMode()) ? "PRACTICE" : "CAMPAIGN";

        // Server-side Stage Lock check in CAMPAIGN mode against real ordered DB stages
        if ("CAMPAIGN".equals(playMode)) {
            List<Stage> orderedStages = stageRepository.findByStatusOrderByChapterNoAscStageNoAsc(ACTIVE_STATUS);
            int idx = -1;
            for (int i = 0; i < orderedStages.size(); i++) {
                if (Objects.equals(orderedStages.get(i).getStageId(), stage.getStageId())) {
                    idx = i;
                    break;
                }
            }
            if (idx > 0) {
                Stage prevStage = orderedStages.get(idx - 1);
                boolean prevCleared = userStageProgressRepository
                        .findByUserUserIdAndStageStageId(user.getUserId(), prevStage.getStageId())
                        .map(p -> defaultIfNull(p.getClearCount(), 0) > 0)
                        .orElse(false);
                if (!prevCleared) {
                    throw new IllegalArgumentException("Stage " + stage.getName() + " chua duoc mo khoa; can vuot " + prevStage.getName() + " truoc.");
                }
            }
        }

        String requestedHero = blankToNull(request.getHeroCode()) != null
                ? request.getHeroCode().trim().toLowerCase(Locale.ROOT)
                : "warrior";
        RpgCatalogRegistry.HeroSpec heroSpec = catalogRegistry.getHero(requestedHero);
        if (heroSpec == null) {
            throw new IllegalArgumentException("Hero khong hop le: " + requestedHero);
        }
        if (heroOwnershipRepository != null
                && !heroOwnershipRepository.existsByUserUserIdAndHeroCode(user.getUserId(), requestedHero)
                && "arcane_mage".equals(requestedHero)) {
            throw new IllegalArgumentException("Arcane Mage chua duoc mo khoa cho tai khoan nay.");
        }

        GameMode mode = gameModeRepository.findByGame_CodeAndCodeIgnoreCase(stage.getGame().getCode(), CAMPAIGN)
                .orElseGet(() -> gameModeRepository.findAll().stream()
                        .filter(gm -> gm.getGame().getGameId().equals(stage.getGame().getGameId()))
                        .findFirst()
                        .orElseThrow(() -> new IllegalArgumentException("Khong tim thay game mode cho stage nay")));

        // Enforce max 1 open RaidSession per user (D-15 / CF-09): auto-abandon prior ACTIVE sessions
        abandonExistingActiveRaidSessions(user.getUserId());

        Boss selectedBoss = stage.getBoss();
        boolean preservePrototypeBoss = selectedBoss != null
                && "BOSS_COMPILER_WARDEN".equalsIgnoreCase(selectedBoss.getCode());
        if ("PRACTICE".equals(playMode) && !preservePrototypeBoss) {
            List<Boss> allBosses = bossRepository.findAll();
            if (allBosses != null && !allBosses.isEmpty()) {
                selectedBoss = allBosses.get(new Random().nextInt(allBosses.size()));
            }
        }
        List<LexRaidEncounterWaveDto> roster = buildEncounterRoster(stage, selectedBoss);
        LexRaidEncounterWaveDto wave1 = roster.get(0);

        String resolvedSeed = blankToNull(request.getSeed());
        if (resolvedSeed == null) {
            resolvedSeed = "raid-" + user.getUserId() + "-" + stage.getStageId() + "-" + System.currentTimeMillis();
        }

        GameSession gameSession = new GameSession();
        gameSession.setUser(user);
        gameSession.setGame(stage.getGame());
        gameSession.setGameMode(mode);
        gameSession.setContentPackage(stage.getVocabularySet() != null ? stage.getVocabularySet().getContentPackage() : null);
        gameSession.setSessionSeed(resolvedSeed);
        gameSession.setStatus(IN_PROGRESS);
        gameSession.setScoreTotal(0);
        gameSession.setXpEarned(0);
        gameSession.setCoinsEarned(0);
        gameSession.setMetadataJson("{\"source\":\"lex_raid\",\"playMode\":\"" + playMode + "\"}");
        gameSession = gameSessionRepository.save(gameSession);

        RaidSession raidSession = new RaidSession();
        raidSession.setGameSession(gameSession);
        raidSession.setStage(stage);
        raidSession.setStatus(ACTIVE_STATUS);
        raidSession.setSeed(resolvedSeed);
        raidSession.setCurrentRound(1);
        raidSession.setBossPhaseNo(1);
        raidSession.setBossHpRemaining(wave1.getMaxHp());
        raidSession.setBossShieldRemaining(wave1.getShield());
        raidSession.setRageValue(0);
        raidSession.setComboCount(0);
        raidSession.setManaValue(heroSpec.getBaseMp());
        raidSession.setTotalScore(0);
        raidSession.setClueProgressJson("[]");
        raidSession.setWaveIndex(1);
        raidSession.setTotalWaves(roster.size());
        raidSession.setPlayMode(playMode);
        raidSession.setHeroCode(heroSpec.getHeroId());
        raidSession.setPlayerMaxHp(heroSpec.getBaseHp());
        raidSession.setPlayerHp(heroSpec.getBaseHp());
        raidSession.setZeroManaCastsTurn(0);
        raidSession.setTopicWordsSolved(0);
        raidSession.setBossStatusesJson("{}");
        raidSession.setSkillCooldownsJson("{}");
        raidSession.setEncounterRosterJson(combatEngine.encodeRoster(roster));
        raidSession = raidSessionRepository.save(raidSession);

        List<List<String>> initialBoard = saveInitialBoardSnapshot(raidSession, stage);

        return toSessionDto(raidSession, List.of(), initialBoard);
    }

    @Override
    @Transactional(readOnly = true)
    public LexRaidSessionDto getSession(Long raidSessionId) {
        return toSessionDto(findSession(raidSessionId));
    }

    @Override
    @Transactional(readOnly = true)
    public LexRaidSessionDto getSession(Long raidSessionId, Long callerUserId) {
        RaidSession raidSession = findSession(raidSessionId);
        verifySessionOwner(raidSession, callerUserId, true);
        return toSessionDto(raidSession);
    }

    @Override
    @Transactional
    public LexRaidSessionDto syncSession(Long raidSessionId, LexRaidSessionSyncRequest request, String reasonCode) {
        return syncSession(raidSessionId, request, reasonCode, null);
    }

    @Override
    @Transactional
    public LexRaidSessionDto syncSession(Long raidSessionId, LexRaidSessionSyncRequest request, String reasonCode, Long callerUserId) {
        RaidSession raidSession = findSessionForUpdate(raidSessionId);
        if (callerUserId != null) {
            verifySessionOwner(raidSession, callerUserId, true);
        }
        if (closeIfExpired(raidSession) || isSessionClosed(raidSession)) {
            return toSessionDto(raidSession);
        }
        applySync(raidSession, request, false);
        return toSessionDto(raidSessionRepository.save(raidSession));
    }

    @Override
    @Transactional
    public LexRaidSessionDto finishSession(Long raidSessionId, LexRaidSessionSyncRequest request) {
        return finishSession(raidSessionId, request, null);
    }

    @Override
    @Transactional
    public LexRaidSessionDto finishSession(Long raidSessionId, LexRaidSessionSyncRequest request, Long callerUserId) {
        RaidSession raidSession = findSessionForUpdate(raidSessionId);
        if (callerUserId != null) {
            verifySessionOwner(raidSession, callerUserId, true);
        }
        if (isSessionClosed(raidSession)) {
            return toSessionDto(raidSession);
        }
        applySync(raidSession, request, true);
        List<String> granted = finalizeGameSessionAndAward(
                raidSession,
                request != null ? request.getResultCode() : null,
                request != null ? request.getDurationSec() : null
        );
        return toSessionDto(raidSessionRepository.save(raidSession), granted);
    }

    private boolean isSessionClosed(RaidSession raidSession) {
        if (raidSession == null) return true;
        if (WON.equalsIgnoreCase(raidSession.getStatus())
                || LOST.equalsIgnoreCase(raidSession.getStatus())
                || ABANDONED.equalsIgnoreCase(raidSession.getStatus())) {
            return true;
        }
        GameSession gs = raidSession.getGameSession();
        return gs != null && (COMPLETED.equalsIgnoreCase(gs.getStatus())
                || FAILED.equalsIgnoreCase(gs.getStatus())
                || ABANDONED.equalsIgnoreCase(gs.getStatus()));
    }

    private boolean closeIfExpired(RaidSession raidSession) {
        if (raidSession == null || isSessionClosed(raidSession)) {
            return false;
        }
        LocalDateTime now = LocalDateTime.now();
        if (!combatEngine.isSessionExpired(raidSession, now)) {
            return false;
        }
        raidSession.setStatus(ABANDONED);
        raidSession.setEndedAt(now);
        GameSession gs = raidSession.getGameSession();
        if (gs != null && IN_PROGRESS.equalsIgnoreCase(gs.getStatus())) {
            gs.setStatus(ABANDONED);
            gs.setResultCode(null);
            gs.setEndedAt(now);
            gameSessionRepository.save(gs);
        }
        raidSessionRepository.save(raidSession);
        return true;
    }

    private void abandonExistingActiveRaidSessions(Long userId) {
        List<RaidSession> existing = raidSessionRepository.findByGameSessionUserUserIdAndStatus(userId, ACTIVE_STATUS);
        if (existing == null || existing.isEmpty()) {
            return;
        }
        LocalDateTime now = LocalDateTime.now();
        for (RaidSession stale : existing) {
            stale.setStatus(ABANDONED);
            stale.setEndedAt(now);
            GameSession gs = stale.getGameSession();
            if (gs != null && IN_PROGRESS.equalsIgnoreCase(gs.getStatus())) {
                gs.setStatus(ABANDONED);
                gs.setResultCode(null);
                gs.setEndedAt(now);
                gameSessionRepository.save(gs);
            }
            raidSessionRepository.save(stale);
        }
    }

    @Override
    @Transactional
    public LexRaidActionResultDto submitWord(Long raidSessionId, LexRaidSubmitWordRequest request) {
        String actionId = validateOptionalActionId(request != null ? request.getActionId() : null);
        RaidSession raidSession = findSessionForUpdate(raidSessionId);
        verifySessionOwner(raidSession, request != null ? request.getUserId() : null, false);
        ensureCombatFieldsInitialized(raidSession);
        int maxTurns = combatEngine.resolveMaxTurns(raidSession.getStage(), raidSession.getPlayMode());

        // CF-08 / ISSUE-P7-01: Check actionId replay BEFORE isSessionClosed so retrying a terminal
        // winning/defeating submitWord returns the idempotent replay cleanly instead of failing closed.
        if (actionId != null) {
            Optional<WordSubmitEvent> priorOpt = wordSubmitEventRepository
                    .findByRaidSessionRaidSessionIdAndActionId(raidSessionId, actionId);
            if (priorOpt.isPresent()) {
                WordSubmitEvent prev = priorOpt.get();
                boolean closed = isSessionClosed(raidSession);
                LexRaidSessionDto replaySessionDto = toSessionDto(raidSession);
                return LexRaidActionResultDto.builder()
                        .accepted(Boolean.TRUE.equals(prev.getIsValid()))
                        .replayed(true)
                        .actionType("SUBMIT_WORD")
                        .submittedWord(prev.getSubmittedWord())
                        .normalizedWord(normalizeWord(prev.getSubmittedWord()))
                        .vocabularyWordId(prev.getVocabularyWord() != null ? prev.getVocabularyWord().getWordId() : null)
                        .damageDealt(prev.getDamageValue())
                        .manaGain(prev.getManaGain())
                        .scoreGain(prev.getBaseScore())
                        .comboAfter(prev.getComboAfter())
                        .wordCategory(prev.getWordType())
                        .rejectionReason(prev.getRejectionReason())
                        .bossHpRemaining(raidSession.getBossHpRemaining())
                        .bossShieldRemaining(raidSession.getBossShieldRemaining())
                        .rageValue(raidSession.getRageValue())
                        .manaAfter(raidSession.getManaValue())
                        .raidStatus(raidSession.getStatus())
                        .resultCode(raidSession.getGameSession() != null ? raidSession.getGameSession().getResultCode() : null)
                        .playerHp(raidSession.getPlayerHp())
                        .playerMaxHp(raidSession.getPlayerMaxHp())
                        .waveIndex(raidSession.getWaveIndex())
                        .totalWaves(raidSession.getTotalWaves())
                        .currentRound(raidSession.getCurrentRound())
                        .maxTurns(maxTurns)
                        .remainingTurns(combatEngine.computeRemainingTurns(raidSession, maxTurns, closed))
                        .bossMechanicCode(replaySessionDto.getBossMechanicCode())
                        .bossMechanicName(replaySessionDto.getBossMechanicName())
                        .bossMechanicState(replaySessionDto.getBossMechanicState())
                        .bossMechanicHint(replaySessionDto.getBossMechanicHint())
                        .session(replaySessionDto)
                        .build();
            }
        }

        if (closeIfExpired(raidSession)) {
            return closedSessionResult("SUBMIT_WORD", request != null ? request.getSubmittedWord() : null,
                    "Session da het han (qua 60 phut), vui long bat dau tran moi.", raidSession, maxTurns);
        }
        if (isSessionClosed(raidSession)) {
            return closedSessionResult("SUBMIT_WORD", request != null ? request.getSubmittedWord() : null,
                    "Session da ket thuc, khong the thay doi ket qua", raidSession, maxTurns);
        }

        Stage stage = raidSession.getStage();
        int prevWave = defaultIfNull(raidSession.getWaveIndex(), 1);
        int actedRound = defaultIfNull(raidSession.getCurrentRound(), 1);
        LexRaidEncounterWaveDto enemyBeforeAction = resolveCurrentEnemy(raidSession);

        String submittedRaw = request != null ? request.getSubmittedWord() : null;
        String normalizedWord = normalizeWord(submittedRaw);
        int length = normalizedWord.length();
        boolean isTwoLetterWhitelisted = length == LexRaidBalanceConfig.ABSOLUTE_MIN_WHITELIST_LENGTH
                && EnglishLexiconService.TWO_LETTER_COMMON_WHITELIST.contains(normalizedWord);
        boolean lengthValid = (length >= LexRaidBalanceConfig.MIN_WORD_LENGTH
                && length <= LexRaidBalanceConfig.MAX_WORD_LENGTH) || isTwoLetterWhitelisted;

        VocabularySet set = stage.getVocabularySet();
        List<StageCoreWord> coreWords = stageCoreWordRepository.findByStageStageIdOrderByRevealOrderAsc(stage.getStageId());
        Set<Long> solvedIds = combatEngine.parseSolvedCoreWordIds(raidSession.getClueProgressJson());
        StageCoreWord activeCoreWord = resolveActiveCoreWord(coreWords, solvedIds);
        Long userId = raidSession.getGameSession() != null && raidSession.getGameSession().getUser() != null
                ? raidSession.getGameSession().getUser().getUserId()
                : null;
        long boardSeed = computeSessionSeed(raidSession, actedRound);
        List<VocabularyWord> vocabulary = loadSampledSetVocabulary(
                set != null ? set.getVocabularySetId() : null, userId, boardSeed, 40);

        List<List<String>> authoritativeBoard = resolveAuthoritativeBoard(raidSession, stage, vocabulary, activeCoreWord);
        List<WordPathTileDto> submittedPath = request != null ? request.getPath() : null;
        boolean hasPath = submittedPath != null && !submittedPath.isEmpty();
        boolean pathValid = hasPath && pathFormsWord(submittedPath, normalizedWord);
        boolean boardValid = pathValid && pathMatchesBoard(submittedPath, authoritativeBoard);

        Optional<VocabularyWord> matchedWordOpt = (set != null && lengthValid)
                ? vocabularyWordRepository.findByVocabularySetVocabularySetIdAndNormalizedText(set.getVocabularySetId(), normalizedWord)
                : Optional.empty();
        String initialDbPos = matchedWordOpt.map(VocabularyWord::getPartOfSpeech).orElse(null);
        EnglishLexiconService.MorphologyAnalysis morph = lengthValid
                ? englishLexiconService.analyzeMorphology(normalizedWord, initialDbPos)
                : new EnglishLexiconService.MorphologyAnalysis(normalizedWord, null, "UNVERIFIED", null, "", false, false, "UNVERIFIED");
        boolean matchedViaMorphRoot = false;
        if (matchedWordOpt.isEmpty() && set != null && lengthValid && morph.verified() && morph.derived() && morph.rootCandidate() != null) {
            matchedWordOpt = vocabularyWordRepository.findByVocabularySetVocabularySetIdAndNormalizedText(
                    set.getVocabularySetId(), morph.rootCandidate());
            if (matchedWordOpt.isPresent()) {
                matchedViaMorphRoot = true;
            }
        }
        boolean alreadyUsed = lengthValid && wordSubmitEventRepository.findByRaidSessionRaidSessionIdAndIsValidTrue(raidSessionId).stream()
                .anyMatch(event -> Boolean.TRUE.equals(event.getIsValid()) && normalizeWord(event.getSubmittedWord()).equals(normalizedWord));

        boolean isTopicWord = matchedWordOpt.isPresent();
        boolean isGlobalWord = !isTopicWord && lengthValid && englishLexiconService.isValidEnglishWord(normalizedWord);
        boolean lexiconValid = isTopicWord || isGlobalWord;
        boolean valid = lengthValid && pathValid && boardValid && !alreadyUsed && lexiconValid;

        VocabularyWord matchedWord = matchedWordOpt.orElse(null);
        VocabularyWord meaningSourceWord = matchedWord;
        boolean meaningViaMorphRoot = matchedViaMorphRoot;
        if (valid && meaningSourceWord == null) {
            Optional<VocabularyWord> globalExact = vocabularyWordRepository.findFirstByNormalizedTextIgnoreCaseAndIsActiveTrue(normalizedWord);
            if (globalExact != null && globalExact.isPresent()) {
                meaningSourceWord = globalExact.get();
                // Cross-check DB part-of-speech against morphology to eliminate POS contradictions
                morph = englishLexiconService.analyzeMorphology(normalizedWord, meaningSourceWord.getPartOfSpeech());
            } else if (morph.verified() && morph.rootCandidate() != null) {
                Optional<VocabularyWord> globalRoot = vocabularyWordRepository.findFirstByNormalizedTextIgnoreCaseAndIsActiveTrue(morph.rootCandidate());
                if (globalRoot != null && globalRoot.isPresent()) {
                    meaningSourceWord = globalRoot.get();
                    meaningViaMorphRoot = true;
                }
            }
        }
        int oldCombo = defaultIfNull(raidSession.getComboCount(), 0);
        int chapterNo = stage.getChapterNo() != null ? stage.getChapterNo() : 1;
        int invalidComboAfter = chapterNo <= 1 ? Math.max(0, oldCombo / 2) : 0;
        int comboAfter = valid ? oldCombo + 1 : invalidComboAfter;
        boolean solvedCoreCandidate = valid && activeCoreWord != null && !solvedIds.contains(activeCoreWord.getStageCoreWordId())
                && ((matchedWord != null && activeCoreWord.getWord() != null && Objects.equals(activeCoreWord.getWord().getWordId(), matchedWord.getWordId()))
                || (activeCoreWord.getWord() != null && normalizeWord(activeCoreWord.getWord().getWordText()).equals(normalizedWord)));

        int baseScore = valid ? balanceConfig.resolveWordBaseScore(length, isTopicWord) : 0;
        int currentMana = defaultIfNull(raidSession.getManaValue(), 0);
        int rawManaGain = valid ? balanceConfig.computeManaGain(length, isTopicWord, solvedCoreCandidate) : 0;
        int baseDamage = valid ? balanceConfig.computeBaseDamage(length, comboAfter) : 0;
        int totalDamage = valid
                ? (solvedCoreCandidate
                    ? balanceConfig.computeCoreWordDamage(defaultIfNull(activeCoreWord.getBonusDamage(), 0), length)
                    : balanceConfig.computeTotalDamage(length, comboAfter, isTopicWord))
                : 0;

        // V1 Feature A: Authoritative Verified Morphology Combat Effects (server-only, never trusted from client)
        Map<String, Integer> bossStatuses = combatEngine.parseIntMap(raidSession.getBossStatusesJson());
        String morphologyEffectCode = null;
        String morphologyEffectLabel = null;
        int morphologyBonusDamage = 0;
        boolean morphologyExtraCooldownTick = false;
        if (valid && morph.verified()) {
            switch (morph.formCode()) {
                case "NOUN_TION", "NOUN_MENT", "NOUN_NESS" -> {
                    morphologyEffectCode = "AFFIX_FORTIFY";
                    morphologyEffectLabel = "Ấn Danh Từ: +15% Khiên & +3 Phá Giáp";
                    morphologyBonusDamage = 3;
                    int nextGuard = Math.min(75, bossStatuses.getOrDefault("guard_pct", 0) + 15);
                    bossStatuses.put("guard_pct", nextGuard);
                }
                case "VERB_ING" -> {
                    morphologyEffectCode = "AFFIX_MOMENTUM";
                    morphologyEffectLabel = "Đà Động Từ -ing: +1 Mana & +2 DMG";
                    morphologyBonusDamage = 2;
                    rawManaGain += 1;
                }
                case "PAST_ED", "PAST_IRREGULAR" -> {
                    morphologyEffectCode = "AFFIX_ECHO";
                    morphologyEffectLabel = "Dư Âm Quá Khứ: +4 Sát Thương Vang";
                    morphologyBonusDamage = 4;
                }
                case "ADVERB_LY" -> {
                    morphologyEffectCode = "AFFIX_HASTE";
                    morphologyEffectLabel = "Tốc Biến Trạng Từ -ly: -1 Hồi Chiêu & +2 DMG";
                    morphologyBonusDamage = 2;
                    morphologyExtraCooldownTick = true;
                }
                default -> {
                    morphologyEffectCode = "AFFIX_PRECISION";
                    morphologyEffectLabel = "Biến Thể Xác Minh: +2 Sát Thương Chuẩn";
                    morphologyBonusDamage = 2;
                }
            }
            totalDamage += morphologyBonusDamage;
        }

        // V1 Feature C: Original Boss Prototype — BOSS_COMPILER_WARDEN ("Rote Carapace / Giáp Rập Khuôn")
        String bossMechanicEvent = null;
        int carapaceExtraShieldBreak = 0;
        if (valid && isCompilerWardenActive(enemyBeforeAction)) {
            boolean carapaceShatteredBefore = bossStatuses.getOrDefault("carapace_shattered", 0) > 0;
            if (carapaceShatteredBefore) {
                totalDamage = Math.max(totalDamage + 1, (int) Math.round(totalDamage * 1.35));
                bossMechanicEvent = "CARAPACE_EXPOSED_HIT";
            } else if (morph.verified() || isTopicWord || solvedCoreCandidate) {
                totalDamage = Math.max(totalDamage + 2, (int) Math.round(totalDamage * 1.25));
                carapaceExtraShieldBreak = 6;
                // Set to 2 so end-of-turn tick decrements 2 -> 1 (full 1-turn SHATTERED exposure window next turn)
                bossStatuses.put("carapace_shattered", 2);
                bossMechanicEvent = "CARAPACE_SHATTERED";
            } else if (length <= 4) {
                totalDamage = Math.max(2, (int) Math.round(totalDamage * 0.60));
                int maxBossShield = Math.max(enemyBeforeAction.getShield(), 45);
                int reinforcedShield = Math.min(maxBossShield, defaultIfNull(raidSession.getBossShieldRemaining(), 0) + 3);
                raidSession.setBossShieldRemaining(reinforcedShield);
                bossMechanicEvent = "CARAPACE_RESISTED";
            } else {
                bossMechanicEvent = "CARAPACE_HELD";
            }
        }

        // V2: Holy Paladin Ascended Form bonus (+35% damage while ascended_turns > 0) & server-side gauge charge
        if (valid) {
            if (bossStatuses.getOrDefault("ascended_turns", 0) > 0) {
                totalDamage = Math.max(totalDamage + 1, (int) Math.round(totalDamage * 1.35));
            } else {
                int gaugeDelta = 15;
                if (length >= 6) gaugeDelta += 10;
                if (morph.verified()) gaugeDelta += 20;
                if (solvedCoreCandidate) gaugeDelta += 35;
                int nextGauge = Math.min(100, bossStatuses.getOrDefault("ascension_gauge", 0) + gaugeDelta);
                bossStatuses.put("ascension_gauge", nextGauge);
            }
        }

        int manaAfter = valid ? balanceConfig.applyManaGainWithCap(currentMana, rawManaGain) : currentMana;
        int manaGain = Math.max(0, manaAfter - currentMana);
        int cluePoints = valid ? Math.max(1, length / 3) : 0;
        int bonusDamage = Math.max(0, totalDamage - baseDamage);
        int shieldBeforeHit = defaultIfNull(raidSession.getBossShieldRemaining(), 0);
        int shieldDamage = Math.min(shieldBeforeHit, totalDamage);
        int hpDamage = Math.max(0, totalDamage - shieldDamage);
        int shieldAfterHit = Math.max(0, shieldBeforeHit - shieldDamage);
        if (carapaceExtraShieldBreak > 0 && shieldAfterHit > 0) {
            int extraBreak = Math.min(shieldAfterHit, carapaceExtraShieldBreak);
            shieldDamage += extraBreak;
            shieldAfterHit -= extraBreak;
        }
        boolean solvedCoreBySubmit = false;
        boolean bossClearedAllWaves = false;

        if (valid) {
            raidSession.setBossShieldRemaining(shieldAfterHit);
            raidSession.setBossHpRemaining(Math.max(0, defaultIfNull(raidSession.getBossHpRemaining(), 0) - hpDamage));
            raidSession.setComboCount(comboAfter);
            raidSession.setManaValue(manaAfter);
            raidSession.setRageValue(defaultIfNull(raidSession.getRageValue(), 0) + Math.max(1, length));
            raidSession.setTotalScore(defaultIfNull(raidSession.getTotalScore(), 0) + baseScore);
            raidSession.setZeroManaCastsTurn(0);
            raidSession.setBossStatusesJson(combatEngine.encodeIntMap(bossStatuses));
            Map<String, Integer> cooled = tickCooldowns(combatEngine.parseIntMap(raidSession.getSkillCooldownsJson()));
            if (morphologyExtraCooldownTick) {
                cooled = tickCooldowns(cooled);
            }
            raidSession.setSkillCooldownsJson(combatEngine.encodeIntMap(cooled));
            if (isTopicWord) {
                raidSession.setTopicWordsSolved(defaultIfNull(raidSession.getTopicWordsSolved(), 0) + 1);
            }

            if (solvedCoreCandidate) {
                raidSession.setBossShieldRemaining(0);
                solvedIds.add(activeCoreWord.getStageCoreWordId());
                raidSession.setClueProgressJson(combatEngine.encodeSolvedCoreWordIds(solvedIds));
                solvedCoreBySubmit = true;
            }

            if (matchedWord != null) {
                updateWordMastery(raidSession.getGameSession().getUser(), matchedWord, true, solvedCoreBySubmit);
            }
            updateStageWordProgress(raidSession, isTopicWord ? 1 : 0, solvedCoreBySubmit ? 1 : 0);

            bossClearedAllWaves = resolveWaveAdvanceOrWin(raidSession, coreWords, solvedIds, !solvedCoreBySubmit ? activeCoreWord : null);
        } else {
            raidSession.setComboCount(invalidComboAfter);
            raidSession.setRageValue(defaultIfNull(raidSession.getRageValue(), 0) + 1);
        }

        String wordCategory = !valid
                ? "INVALID"
                : (solvedCoreBySubmit ? "CORE" : (isTopicWord ? "TOPIC" : "GLOBAL"));
        String rejectionReason = valid ? null : resolveWordRejectionReason(lengthValid, pathValid, boardValid, alreadyUsed);
        String resolvedMeaningText = valid ? buildWordMeaningWithMorphology(meaningSourceWord, morph, meaningViaMorphRoot) : null;
        boolean hasMeaningCard = valid && meaningSourceWord != null
                && (blankToNull(meaningSourceWord.getMeaningVi()) != null || blankToNull(meaningSourceWord.getMeaningEn()) != null);

        WordSubmitEvent event = new WordSubmitEvent();
        event.setRaidSession(raidSession);
        event.setRoundNo(actedRound);
        event.setSubmittedWord(submittedRaw);
        event.setVocabularyWord(matchedWord);
        event.setWordType(wordCategory);
        event.setPathJson(combatEngine.encodePath(submittedPath));
        event.setLengthValue(Math.max(1, length));
        event.setBaseScore(baseScore);
        event.setDamageValue(totalDamage);
        event.setCluePoints(cluePoints);
        event.setManaGain(manaGain);
        event.setComboAfter(comboAfter);
        event.setIsValid(valid);
        event.setRejectionReason(rejectionReason);
        event.setActionId(actionId);
        // MUST persist event BEFORE finalizeGameSessionAndAward so final killing blow counts in reward totals!
        wordSubmitEventRepository.save(event);

        // D-02A / CF-07: Authoritative wave transition, enemy counterattack, BossActionEvent & RaidRound persistence
        boolean waveAdvanced = valid && !bossClearedAllWaves && defaultIfNull(raidSession.getWaveIndex(), 1) > prevWave;
        String bossActionType = null;
        int bossDamageToPlayer = 0;
        String defeatedBy = null;
        List<String> grantedMilestones = List.of();

        if (bossClearedAllWaves) {
            persistRound(combatEngine.buildNonCounterRound(
                    raidSession, actedRound, "FINISHED", 1, totalDamage, manaGain, "VICTORY_BLOW"));
            grantedMilestones = finalizeGameSessionAndAward(raidSession, WON, null);
        } else if (waveAdvanced) {
            bossActionType = "WAVE_ENTER";
            raidSession.setCurrentRound(actedRound + 1);
            boolean turnExhausted = !"PRACTICE".equalsIgnoreCase(raidSession.getPlayMode())
                    && raidSession.getCurrentRound() > maxTurns;
            persistRound(combatEngine.buildNonCounterRound(
                    raidSession, actedRound, turnExhausted ? "FINISHED" : "RESOLVED",
                    1, totalDamage, manaGain, "WAVE_CLEARED"));
            if (turnExhausted) {
                defeatedBy = "TURN_LIMIT_EXCEEDED";
                raidSession.setStatus(LOST);
                raidSession.setEndedAt(LocalDateTime.now());
                grantedMilestones = finalizeGameSessionAndAward(raidSession, LOST, null);
            }
        } else if (valid) {
            LexRaidCombatEngine.EnemyTurnResult turnRes = combatEngine.resolveEnemyTurn(
                    raidSession, enemyBeforeAction, 1, totalDamage, manaGain, false, "SUBMIT_WORD");
            bossActionType = turnRes.bossActionType();
            bossDamageToPlayer = turnRes.damageToPlayer();
            defeatedBy = turnRes.defeatedBy();
            persistBossAction(turnRes.bossActionEvent());
            persistRound(turnRes.raidRound());
            if (turnRes.playerDefeated()) {
                raidSession.setStatus(LOST);
                raidSession.setEndedAt(LocalDateTime.now());
                grantedMilestones = finalizeGameSessionAndAward(raidSession, LOST, null);
            }
        }

        StageCoreWord nextActiveCoreWord = resolveActiveCoreWord(coreWords, solvedIds);
        int activeCoreIndex = resolveActiveCoreIndex(coreWords, nextActiveCoreWord);
        boolean closedNow = isSessionClosed(raidSession);
        List<List<String>> nextBoard;
        if (valid && !closedNow) {
            if (waveAdvanced || solvedCoreBySubmit) {
                nextBoard = buildBoard(stage, vocabulary, nextActiveCoreWord, actedRound + solvedIds.size() * 7L);
            } else {
                // P9: Replace ONLY the consumed tiles with freshly drawn random English letters, keeping unused tiles stable
                nextBoard = replaceUsedTiles(authoritativeBoard, submittedPath, nextActiveCoreWord);
            }
        } else {
            nextBoard = authoritativeBoard;
        }
        if (valid && !closedNow) {
            LexRaidSessionSyncRequest serverSnapshot = new LexRaidSessionSyncRequest();
            serverSnapshot.setBoardJson(combatEngine.encodeBoard(nextBoard));
            serverSnapshot.setSelectedPathJson(combatEngine.encodePath(submittedPath));
            serverSnapshot.setCurrentRound(raidSession.getCurrentRound());
            saveSnapshotIfPresent(raidSession, serverSnapshot, "POST_SUBMIT");
        }

        raidSessionRepository.save(raidSession);
        LexRaidEncounterWaveDto currentEnemy = resolveCurrentEnemy(raidSession);
        LexRaidSessionDto sessionDto = toSessionDto(raidSession, grantedMilestones);
        int hintRevealCount = computeHintRevealCount(raidSession);
        String nextCoreRaw = nextActiveCoreWord != null && nextActiveCoreWord.getWord() != null
                ? nextActiveCoreWord.getWord().getWordText()
                : null;

        return LexRaidActionResultDto.builder()
                .accepted(valid)
                .actionType("SUBMIT_WORD")
                .submittedWord(submittedRaw)
                .normalizedWord(normalizedWord)
                .vocabularyWordId(matchedWord != null ? matchedWord.getWordId() : null)
                .damageDealt(hpDamage)
                .shieldDamage(shieldDamage)
                .manaGain(manaGain)
                .scoreGain(baseScore)
                .comboAfter(raidSession.getComboCount())
                .bossHpRemaining(raidSession.getBossHpRemaining())
                .bossShieldRemaining(raidSession.getBossShieldRemaining())
                .rageValue(raidSession.getRageValue())
                .raidStatus(raidSession.getStatus())
                .resultCode(raidSession.getGameSession() != null ? raidSession.getGameSession().getResultCode() : null)
                .rejectionReason(rejectionReason)
                .clueProgressJson(raidSession.getClueProgressJson())
                .unlockedClues(valid && resolvedMeaningText != null ? List.of(resolvedMeaningText) : List.of())
                .activeCoreIndex(activeCoreIndex)
                .activeStageCoreWordId(nextActiveCoreWord != null ? nextActiveCoreWord.getStageCoreWordId() : null)
                .activeCoreWord(null)
                .activeCoreWordLength(nextCoreRaw != null ? normalizeWord(nextCoreRaw).length() : null)
                .activeCoreWordMask(nextCoreRaw != null ? combatEngine.maskCoreWord(nextCoreRaw, hintRevealCount) : null)
                .activeClueText(resolveClueText(nextActiveCoreWord))
                .coreSolved(solvedCoreBySubmit)
                .wordCategory(wordCategory)
                .topicBonusApplied(valid && isTopicWord)
                .bonusDamage(bonusDamage)
                .manaAfter(manaAfter)
                .hasMeaningCard(hasMeaningCard)
                .coreWords(toCoreWordDtos(coreWords, solvedIds, hintRevealCount))
                .board(nextBoard)
                .playerHp(raidSession.getPlayerHp())
                .playerMaxHp(raidSession.getPlayerMaxHp())
                .waveIndex(raidSession.getWaveIndex())
                .totalWaves(raidSession.getTotalWaves())
                .previousWaveIndex(prevWave)
                .waveAdvanced(waveAdvanced)
                .currentRound(raidSession.getCurrentRound())
                .maxTurns(maxTurns)
                .remainingTurns(combatEngine.computeRemainingTurns(raidSession, maxTurns, closedNow))
                .bossActionType(bossActionType)
                .bossDamageToPlayer(bossDamageToPlayer)
                .defeatedBy(defeatedBy)
                .skillCooldowns(combatEngine.parseIntMap(raidSession.getSkillCooldownsJson()))
                .currentEnemyCode(currentEnemy != null ? currentEnemy.getEnemyCode() : null)
                .currentEnemyName(currentEnemy != null ? currentEnemy.getEnemyName() : null)
                .morphologyForm(valid ? morph.formCode() : "UNVERIFIED")
                .morphologyVerified(valid && morph.verified())
                .morphologyRoot(valid && morph.verified() ? morph.rootCandidate() : null)
                .morphologyEffectCode(morphologyEffectCode)
                .morphologyEffectLabel(morphologyEffectLabel)
                .morphologyBonusDamage(morphologyBonusDamage)
                .bossMechanicCode(sessionDto.getBossMechanicCode())
                .bossMechanicName(sessionDto.getBossMechanicName())
                .bossMechanicState(sessionDto.getBossMechanicState())
                .bossMechanicHint(sessionDto.getBossMechanicHint())
                .bossMechanicEvent(bossMechanicEvent)
                .session(sessionDto)
                .build();
    }

    @Override
    @Transactional
    public LexRaidActionResultDto castSkill(Long raidSessionId, LexRaidCastSkillRequest request) {
        if (request == null || request.getUserId() == null || blankToNull(request.getSkillCode()) == null) {
            throw new IllegalArgumentException("Thieu userId, skillCode hoac actionId khi thi trien ky nang.");
        }
        String actionId = requireActionId(request.getActionId(), "thi trien ky nang");
        RaidSession raidSession = findSessionForUpdate(raidSessionId);
        verifySessionOwner(raidSession, request.getUserId(), true);
        ensureCombatFieldsInitialized(raidSession);
        int maxTurns = combatEngine.resolveMaxTurns(raidSession.getStage(), raidSession.getPlayMode());

        // ISSUE-P7-01: Check castSkill actionId replay BEFORE isSessionClosed so retrying a terminal cast returns replay
        if (skillCastEventRepository != null) {
            Optional<SkillCastEvent> dupEvent = skillCastEventRepository
                    .findByRaidSessionRaidSessionIdAndActionId(raidSessionId, actionId);
            if (dupEvent.isPresent()) {
                SkillCastEvent ev = dupEvent.get();
                return LexRaidActionResultDto.builder()
                        .accepted(false)
                        .replayed(true)
                        .actionType("CAST_SKILL")
                        .rejectionReason("Duplicate actionId (" + actionId + "); da xu ly truoc do.")
                        .damageDealt(ev.getDamageDealt())
                        .shieldDamage(ev.getShieldDamage())
                        .healHp(ev.getHealValue())
                        .bossHpRemaining(raidSession.getBossHpRemaining())
                        .bossShieldRemaining(raidSession.getBossShieldRemaining())
                        .manaAfter(raidSession.getManaValue())
                        .raidStatus(raidSession.getStatus())
                        .resultCode(raidSession.getGameSession() != null ? raidSession.getGameSession().getResultCode() : null)
                        .playerHp(raidSession.getPlayerHp())
                        .playerMaxHp(raidSession.getPlayerMaxHp())
                        .waveIndex(raidSession.getWaveIndex())
                        .totalWaves(raidSession.getTotalWaves())
                        .currentRound(raidSession.getCurrentRound())
                        .maxTurns(maxTurns)
                        .remainingTurns(combatEngine.computeRemainingTurns(raidSession, maxTurns, isSessionClosed(raidSession)))
                        .skillCooldowns(combatEngine.parseIntMap(raidSession.getSkillCooldownsJson()))
                        .session(toSessionDto(raidSession))
                        .build();
            }
        }

        if (closeIfExpired(raidSession)) {
            return closedSessionResult("CAST_SKILL", request.getSkillCode(),
                    "Session da het han (qua 60 phut), vui long bat dau tran moi.", raidSession, maxTurns);
        }
        if (isSessionClosed(raidSession)) {
            return closedSessionResult("CAST_SKILL", request.getSkillCode(),
                    "Session da ket thuc, khong the thi trien ky nang.", raidSession, maxTurns);
        }

        GameSession gameSession = raidSession.getGameSession();
        User user = gameSession != null ? gameSession.getUser() : null;
        String heroCode = blankToNull(raidSession.getHeroCode()) != null ? raidSession.getHeroCode() : "warrior";
        String skillCode = request.getSkillCode().trim().toLowerCase(Locale.ROOT);
        Map<String, Integer> cooldowns = combatEngine.parseIntMap(raidSession.getSkillCooldownsJson());
        Map<String, Integer> bossStatuses = combatEngine.parseIntMap(raidSession.getBossStatusesJson());

        RpgCatalogRegistry.SkillSpec skill = catalogRegistry.getSkill(skillCode);
        if (skill == null) {
            return rejectCast(raidSession, user, actionId, heroCode, skillCode, 1, 0, "Ky nang khong ton tai: " + skillCode);
        }
        if (heroOwnershipRepository != null && !heroOwnershipRepository.existsByUserUserIdAndHeroCode(request.getUserId(), heroCode)) {
            return rejectCast(raidSession, user, actionId, heroCode, skillCode, 1, 0, "Hero '" + heroCode + "' chua duoc mo khoa.");
        }
        if (!skill.getAllowedHeroes().contains(heroCode)) {
            return rejectCast(raidSession, user, actionId, heroCode, skillCode, 1, 0, skill.getName() + " khong phu hop lop Hero " + heroCode);
        }

        int learnedLevel = 1;
        if (userSkillUnlockRepository != null) {
            Optional<UserSkillUnlock> unlockOpt = userSkillUnlockRepository.findByUserUserIdAndSkillCode(request.getUserId(), skillCode);
            if (unlockOpt.isEmpty() || defaultIfNull(unlockOpt.get().getSkillLevel(), 0) < 1) {
                return rejectCast(raidSession, user, actionId, heroCode, skillCode, 1, 0, skill.getName() + " chua duoc hoc trong Skill Tree.");
            }
            learnedLevel = unlockOpt.get().getSkillLevel();
            for (String pre : skill.getPrerequisites()) {
                Optional<UserSkillUnlock> preOpt = userSkillUnlockRepository.findByUserUserIdAndSkillCode(request.getUserId(), pre);
                if (preOpt.isEmpty() || defaultIfNull(preOpt.get().getSkillLevel(), 0) < 1) {
                    return rejectCast(raidSession, user, actionId, heroCode, skillCode, learnedLevel, 0, skill.getName() + " thieu ky nang tien quyet: " + pre);
                }
            }
        }

        if (userHeroLoadoutRepository != null && !RpgCatalogRegistry.SHARED_ELEMENTAL_SPELL_IDS.contains(skillCode)) {
            Optional<UserHeroLoadout> loadoutOpt = userHeroLoadoutRepository.findByUserIdAndHeroCode(request.getUserId(), heroCode);
            boolean equipped = loadoutOpt.map(hl ->
                    combatEngine.parseStringList(hl.getActiveSlotsJson()).contains(skillCode)
                    || skillCode.equals(hl.getUltimateSlotCode())
            ).orElse(false);
            if (!equipped) {
                return rejectCast(raidSession, user, actionId, heroCode, skillCode, learnedLevel, 0, skill.getName() + " chua duoc trang bi trong Loadout.");
            }
        }

        RpgCatalogRegistry.SkillLevelSpec lvSpec = skill.levelSpec(learnedLevel);
        int cdLeft = cooldowns.getOrDefault(skillCode, 0);
        if (cdLeft > 0) {
            return rejectCast(raidSession, user, actionId, heroCode, skillCode, learnedLevel, lvSpec.getManaCost(),
                    skill.getName() + " dang hoi chieu (" + cdLeft + " luot).");
        }
        int curMana = defaultIfNull(raidSession.getManaValue(), 0);
        if (curMana < lvSpec.getManaCost()) {
            return rejectCast(raidSession, user, actionId, heroCode, skillCode, learnedLevel, lvSpec.getManaCost(),
                    "Khong du Mana (" + curMana + "/" + lvSpec.getManaCost() + ").");
        }
        if (lvSpec.getManaCost() == 0 && defaultIfNull(raidSession.getZeroManaCastsTurn(), 0) >= LexRaidBalanceConfig.MAX_ZERO_MANA_CASTS_PER_TURN) {
            return rejectCast(raidSession, user, actionId, heroCode, skillCode, learnedLevel, 0,
                    "Gioi han toi da " + LexRaidBalanceConfig.MAX_ZERO_MANA_CASTS_PER_TURN + " don 0 MP moi luot; hay ghep tu de tiep tuc.");
        }
        if (skill.getMinCombo() > 0 && defaultIfNull(raidSession.getComboCount(), 0) < skill.getMinCombo()) {
            return rejectCast(raidSession, user, actionId, heroCode, skillCode, learnedLevel, lvSpec.getManaCost(),
                    skill.getName() + " yeu cau Combo >= " + skill.getMinCombo());
        }
        if (skill.isRequiresCoreClue() && combatEngine.parseSolvedCoreWordIds(raidSession.getClueProgressJson()).isEmpty()) {
            return rejectCast(raidSession, user, actionId, heroCode, skillCode, learnedLevel, lvSpec.getManaCost(),
                    skill.getName() + " yeu cau giai it nhat 1 Core Word / manh moi.");
        }

        int prevWave = defaultIfNull(raidSession.getWaveIndex(), 1);
        int actedRound = defaultIfNull(raidSession.getCurrentRound(), 1);

        int manaAfter = Math.max(0, curMana - lvSpec.getManaCost());
        raidSession.setManaValue(manaAfter);
        if (lvSpec.getCooldown() > 0) {
            cooldowns.put(skillCode, lvSpec.getCooldown());
            raidSession.setSkillCooldownsJson(combatEngine.encodeIntMap(cooldowns));
        }
        if (lvSpec.getManaCost() == 0) {
            raidSession.setZeroManaCastsTurn(defaultIfNull(raidSession.getZeroManaCastsTurn(), 0) + 1);
        }

        int healApplied = 0;
        if (lvSpec.getHealHp() > 0) {
            int beforeHp = defaultIfNull(raidSession.getPlayerHp(), 112);
            int maxHp = defaultIfNull(raidSession.getPlayerMaxHp(), 112);
            int nextHp = Math.min(maxHp, beforeHp + lvSpec.getHealHp());
            raidSession.setPlayerHp(nextHp);
            healApplied = nextHp - beforeHp;
        }
        if (lvSpec.getMitigationPct() > 0) {
            bossStatuses.put("guard_pct", lvSpec.getMitigationPct());
        }

        int totalHpDmg = 0;
        int totalShieldDmg = 0;
        List<Integer> hitDamages = List.of();
        LexRaidEncounterWaveDto enemyBeforeSkill = resolveCurrentEnemy(raidSession);
        String skillBossMechanicEvent = null;
        if (!skill.isSelfTarget() && lvSpec.getDmg() > 0) {
            int effectiveSkillDmg = lvSpec.getDmg();
            if (isCompilerWardenActive(enemyBeforeSkill) && bossStatuses.getOrDefault("carapace_shattered", 0) > 0) {
                effectiveSkillDmg = Math.max(effectiveSkillDmg + 1, (int) Math.round(effectiveSkillDmg * 1.35));
                skillBossMechanicEvent = "CARAPACE_EXPOSED_HIT";
            }
            hitDamages = catalogRegistry.splitMultiHitDamages(effectiveSkillDmg, lvSpec.getHitCount());
            double shieldMult = Math.max(1.0, lvSpec.getShieldMultiplier());
            for (int chunk : hitDamages) {
                int curShield = defaultIfNull(raidSession.getBossShieldRemaining(), 0);
                if (curShield > 0) {
                    int vsShield = (int) Math.round(chunk * shieldMult);
                    int absorbed = Math.min(curShield, vsShield);
                    int overflow = Math.max(0, chunk - (int) Math.ceil(absorbed / shieldMult));
                    raidSession.setBossShieldRemaining(Math.max(0, curShield - vsShield));
                    raidSession.setBossHpRemaining(Math.max(0, defaultIfNull(raidSession.getBossHpRemaining(), 0) - overflow));
                    totalShieldDmg += absorbed;
                    totalHpDmg += overflow;
                } else {
                    int hpBefore = defaultIfNull(raidSession.getBossHpRemaining(), 0);
                    int hpNext = Math.max(0, hpBefore - chunk);
                    raidSession.setBossHpRemaining(hpNext);
                    totalHpDmg += (hpBefore - hpNext);
                }
            }
            if (lvSpec.getApplyStatus() != null) {
                bossStatuses.put(lvSpec.getApplyStatus(), Math.max(1, lvSpec.getStatusTurns()));
            }
            LexRaidEncounterWaveDto waveInfo = resolveCurrentEnemy(raidSession);
            int waveMaxHp = waveInfo != null ? waveInfo.getMaxHp() : 100;
            if (defaultIfNull(raidSession.getBossHpRemaining(), 0) > 0
                    && defaultIfNull(raidSession.getBossHpRemaining(), 0) * 2 <= waveMaxHp
                    && defaultIfNull(raidSession.getBossPhaseNo(), 1) < 2) {
                raidSession.setBossPhaseNo(2);
                raidSession.setBossShieldRemaining(defaultIfNull(raidSession.getBossShieldRemaining(), 0) + 12);
            }
        }
        raidSession.setBossStatusesJson(combatEngine.encodeIntMap(bossStatuses));

        List<StageCoreWord> coreWords = raidSession.getStage() != null
                ? stageCoreWordRepository.findByStageStageIdOrderByRevealOrderAsc(raidSession.getStage().getStageId())
                : List.of();
        Set<Long> solvedIds = combatEngine.parseSolvedCoreWordIds(raidSession.getClueProgressJson());
        boolean bossClearedAllWaves = resolveWaveAdvanceOrWin(raidSession, coreWords, solvedIds, null);
        boolean waveAdvanced = !bossClearedAllWaves && defaultIfNull(raidSession.getWaveIndex(), 1) > prevWave;

        if (skillCastEventRepository != null && user != null) {
            SkillCastEvent ev = new SkillCastEvent();
            ev.setRaidSession(raidSession);
            ev.setUser(user);
            ev.setActionId(actionId);
            ev.setRoundNo(Math.max(1, actedRound));
            ev.setWaveIndex(defaultIfNull(raidSession.getWaveIndex(), 1));
            ev.setHeroCode(heroCode);
            ev.setSkillCode(skillCode);
            ev.setSkillLevel(learnedLevel);
            ev.setManaCost(lvSpec.getManaCost());
            ev.setDamageDealt(totalHpDmg);
            ev.setShieldDamage(totalShieldDmg);
            ev.setHealValue(healApplied);
            ev.setStatusApplied(lvSpec.getApplyStatus());
            ev.setIsValid(true);
            skillCastEventRepository.save(ev);
        }

        List<String> grantedMilestones = List.of();
        if (bossClearedAllWaves) {
            persistRound(combatEngine.buildNonCounterRound(
                    raidSession, actedRound, "FINISHED", 0, totalHpDmg + totalShieldDmg, -lvSpec.getManaCost(), "SKILL_VICTORY"));
            grantedMilestones = finalizeGameSessionAndAward(raidSession, WON, null);
        } else if (waveAdvanced) {
            raidSession.setZeroManaCastsTurn(0);
            persistRound(combatEngine.buildNonCounterRound(
                    raidSession, actedRound, "RESOLVED", 0, totalHpDmg + totalShieldDmg, -lvSpec.getManaCost(), "SKILL_WAVE_CLEARED"));
        }

        raidSessionRepository.save(raidSession);
        LexRaidEncounterWaveDto currentEnemy = resolveCurrentEnemy(raidSession);
        boolean closedNow = isSessionClosed(raidSession);

        LexRaidSessionDto skillSessionDto = toSessionDto(raidSession, grantedMilestones);
        return LexRaidActionResultDto.builder()
                .accepted(true)
                .actionType("CAST_SKILL")
                .submittedWord(skill.getName())
                .normalizedWord(skillCode)
                .damageDealt(totalHpDmg)
                .shieldDamage(totalShieldDmg)
                .manaGain(-lvSpec.getManaCost())
                .manaAfter(manaAfter)
                .comboAfter(raidSession.getComboCount())
                .bossHpRemaining(raidSession.getBossHpRemaining())
                .bossShieldRemaining(raidSession.getBossShieldRemaining())
                .rageValue(raidSession.getRageValue())
                .raidStatus(raidSession.getStatus())
                .resultCode(gameSession != null ? gameSession.getResultCode() : null)
                .playerHp(raidSession.getPlayerHp())
                .playerMaxHp(raidSession.getPlayerMaxHp())
                .waveIndex(raidSession.getWaveIndex())
                .totalWaves(raidSession.getTotalWaves())
                .previousWaveIndex(prevWave)
                .waveAdvanced(waveAdvanced)
                .currentRound(raidSession.getCurrentRound())
                .maxTurns(maxTurns)
                .remainingTurns(combatEngine.computeRemainingTurns(raidSession, maxTurns, closedNow))
                .bossActionType(waveAdvanced ? "WAVE_ENTER" : null)
                .bossDamageToPlayer(0)
                .hitDamages(hitDamages)
                .statusApplied(lvSpec.getApplyStatus())
                .skillCooldowns(combatEngine.parseIntMap(raidSession.getSkillCooldownsJson()))
                .animationProfile(skill.getAnimationProfile())
                .skillLevel(learnedLevel)
                .healHp(healApplied)
                .currentEnemyCode(currentEnemy != null ? currentEnemy.getEnemyCode() : null)
                .currentEnemyName(currentEnemy != null ? currentEnemy.getEnemyName() : null)
                .bossMechanicCode(skillSessionDto.getBossMechanicCode())
                .bossMechanicName(skillSessionDto.getBossMechanicName())
                .bossMechanicState(skillSessionDto.getBossMechanicState())
                .bossMechanicHint(skillSessionDto.getBossMechanicHint())
                .bossMechanicEvent(skillBossMechanicEvent)
                .session(skillSessionDto)
                .build();
    }

    @Override
    @Transactional
    public LexRaidAscendUltimateResultDto ascendUltimate(Long raidSessionId, LexRaidAscendUltimateRequest request) {
        if (request == null || request.getUserId() == null) {
            throw new IllegalArgumentException("Thieu userId hoac actionId khi kich hoat Thanh Ky Si.");
        }
        String actionId = requireActionId(request.getActionId(), "kich hoat Thanh Ky Si");
        if (actionId.length() > 64) {
            throw new IllegalArgumentException("actionId toi da 64 ky tu.");
        }
        RaidSession raidSession = findSessionForUpdate(raidSessionId);
        verifySessionOwner(raidSession, request.getUserId(), true);
        ensureCombatFieldsInitialized(raidSession);

        // DB-backed idempotency check BEFORE isSessionClosed so retrying a terminal ultimate replays safely
        if (skillCastEventRepository != null) {
            Optional<SkillCastEvent> dupEvent = skillCastEventRepository
                    .findByRaidSessionRaidSessionIdAndActionId(raidSessionId, actionId);
            if (dupEvent.isPresent()) {
                SkillCastEvent ev = dupEvent.get();
                Map<String, Integer> stNow = combatEngine.parseIntMap(raidSession.getBossStatusesJson());
                return LexRaidAscendUltimateResultDto.builder()
                        .accepted(Boolean.TRUE.equals(ev.getIsValid()))
                        .replayed(true)
                        .actionId(actionId)
                        .heroCode(ev.getHeroCode())
                        .skillCode(ev.getSkillCode())
                        .damageDealt(defaultIfNull(ev.getDamageDealt(), 0))
                        .shieldDamage(defaultIfNull(ev.getShieldDamage(), 0))
                        .ascendedTurnsLeft(stNow.getOrDefault("ascended_turns", 0))
                        .ascensionGaugeAfter(stNow.getOrDefault("ascension_gauge", 0))
                        .bossHpRemaining(raidSession.getBossHpRemaining())
                        .bossShieldRemaining(raidSession.getBossShieldRemaining())
                        .raidStatus(raidSession.getStatus())
                        .waveAdvanced(false)
                        .waveIndex(raidSession.getWaveIndex())
                        .rejectionReason(ev.getRejectionReason())
                        .session(toSessionDto(raidSession))
                        .build();
            }
        }

        if (closeIfExpired(raidSession) || isSessionClosed(raidSession)) {
            return LexRaidAscendUltimateResultDto.builder()
                    .accepted(false)
                    .replayed(false)
                    .actionId(actionId)
                    .heroCode(blankToNull(raidSession.getHeroCode()) != null ? raidSession.getHeroCode() : "warrior")
                    .skillCode("holy_paladin_ascension")
                    .damageDealt(0)
                    .shieldDamage(0)
                    .ascendedTurnsLeft(0)
                    .ascensionGaugeAfter(0)
                    .bossHpRemaining(raidSession.getBossHpRemaining())
                    .bossShieldRemaining(raidSession.getBossShieldRemaining())
                    .raidStatus(raidSession.getStatus())
                    .waveAdvanced(false)
                    .waveIndex(raidSession.getWaveIndex())
                    .rejectionReason("Session da ket thuc, khong the kich hoat Thanh Ky Si.")
                    .session(toSessionDto(raidSession))
                    .build();
        }

        Map<String, Integer> bossStatuses = combatEngine.parseIntMap(raidSession.getBossStatusesJson());
        int sessionGauge = bossStatuses.getOrDefault("ascension_gauge", 0);
        int towerFloorBonus = 0;
        int ascendedTurns = 3;
        AscensionTowerRun linkedTowerRun = null;

        if (request.getTowerRunId() != null && ascensionTowerRunRepository != null) {
            Optional<AscensionTowerRun> runOpt = ascensionTowerRunRepository.findByIdForUpdate(request.getTowerRunId());
            if (runOpt.isPresent()) {
                AscensionTowerRun run = runOpt.get();
                Long runOwnerId = run.getUser() != null ? run.getUser().getUserId() : null;
                if (!Objects.equals(runOwnerId, request.getUserId())) {
                    throw new SecurityException("Ban khong so huu luot Thap Vo Tan nay.");
                }
                linkedTowerRun = run;
                sessionGauge = Math.max(sessionGauge, defaultIfNull(run.getAscensionGauge(), 0));
                towerFloorBonus = Math.max(1, defaultIfNull(run.getCurrentFloor(), 1)) * 4;
                List<String> blessings = AscensionTowerServiceImpl.parseBlessings(run.getActiveBlessingsJson());
                if (blessings.contains("PALADIN_BLESSING")) {
                    ascendedTurns = 4;
                }
            }
        }

        // Authoritative gauge check: requires 100% gauge OR combo >= 3 OR >= 2 topic words solved
        boolean gaugeReady = sessionGauge >= 100
                || defaultIfNull(raidSession.getComboCount(), 0) >= 3
                || defaultIfNull(raidSession.getTopicWordsSolved(), 0) >= 2;

        String heroCode = blankToNull(raidSession.getHeroCode()) != null ? raidSession.getHeroCode() : "warrior";
        if (!gaugeReady) {
            return LexRaidAscendUltimateResultDto.builder()
                    .accepted(false)
                    .replayed(false)
                    .actionId(actionId)
                    .heroCode(heroCode)
                    .skillCode("holy_paladin_ascension")
                    .damageDealt(0)
                    .shieldDamage(0)
                    .ascendedTurnsLeft(bossStatuses.getOrDefault("ascended_turns", 0))
                    .ascensionGaugeAfter(sessionGauge)
                    .bossHpRemaining(raidSession.getBossHpRemaining())
                    .bossShieldRemaining(raidSession.getBossShieldRemaining())
                    .raidStatus(raidSession.getStatus())
                    .waveAdvanced(false)
                    .waveIndex(raidSession.getWaveIndex())
                    .rejectionReason("Can sac du 100% Thanh Thang Hoa (hien tai " + sessionGauge + "%) hoac dat Combo x3.")
                    .session(toSessionDto(raidSession))
                    .build();
        }

        int prevWave = defaultIfNull(raidSession.getWaveIndex(), 1);
        int actedRound = defaultIfNull(raidSession.getCurrentRound(), 1);
        int shieldBefore = defaultIfNull(raidSession.getBossShieldRemaining(), 0);
        int hpBefore = defaultIfNull(raidSession.getBossHpRemaining(), 0);

        int rawUltimateDamage = 95 + defaultIfNull(raidSession.getComboCount(), 0) * 6 + towerFloorBonus;
        // Holy Paladin's Judgment of Lexicon shatters all Boss Shield first, then strikes HP cleanly
        raidSession.setBossShieldRemaining(0);
        int hpAfter = Math.max(0, hpBefore - rawUltimateDamage);
        int hpDealt = hpBefore - hpAfter;
        raidSession.setBossHpRemaining(hpAfter);
        raidSession.setTotalScore(defaultIfNull(raidSession.getTotalScore(), 0) + rawUltimateDamage * 3);

        bossStatuses.put("ascension_gauge", 0);
        bossStatuses.put("ascended_turns", ascendedTurns);
        raidSession.setBossStatusesJson(combatEngine.encodeIntMap(bossStatuses));

        if (linkedTowerRun != null) {
            linkedTowerRun.setAscensionGauge(0);
            linkedTowerRun.setAscendedTurnsLeft(ascendedTurns);
            linkedTowerRun.setUpdatedAt(LocalDateTime.now());
            ascensionTowerRunRepository.save(linkedTowerRun);
        }

        List<StageCoreWord> coreWords = raidSession.getStage() != null
                ? stageCoreWordRepository.findByStageStageIdOrderByRevealOrderAsc(raidSession.getStage().getStageId())
                : List.of();
        Set<Long> solvedIds = combatEngine.parseSolvedCoreWordIds(raidSession.getClueProgressJson());
        boolean bossClearedAllWaves = resolveWaveAdvanceOrWin(raidSession, coreWords, solvedIds, null);
        boolean waveAdvanced = !bossClearedAllWaves && defaultIfNull(raidSession.getWaveIndex(), 1) > prevWave;

        User user = raidSession.getGameSession() != null ? raidSession.getGameSession().getUser() : null;
        if (skillCastEventRepository != null && user != null) {
            SkillCastEvent ev = new SkillCastEvent();
            ev.setRaidSession(raidSession);
            ev.setUser(user);
            ev.setActionId(actionId);
            ev.setRoundNo(Math.max(1, actedRound));
            ev.setWaveIndex(defaultIfNull(raidSession.getWaveIndex(), 1));
            ev.setHeroCode(heroCode);
            ev.setSkillCode("holy_paladin_ascension");
            ev.setSkillLevel(1);
            ev.setManaCost(0);
            ev.setDamageDealt(hpDealt);
            ev.setShieldDamage(shieldBefore);
            ev.setHealValue(0);
            ev.setStatusApplied("ascended_turns");
            ev.setIsValid(true);
            skillCastEventRepository.save(ev);
        }

        List<String> grantedMilestones = List.of();
        if (bossClearedAllWaves) {
            persistRound(combatEngine.buildNonCounterRound(
                    raidSession, actedRound, "FINISHED", 0, hpDealt + shieldBefore, 0, "ASCEND_ULTIMATE_VICTORY"));
            grantedMilestones = finalizeGameSessionAndAward(raidSession, WON, null);
        } else if (waveAdvanced) {
            raidSession.setZeroManaCastsTurn(0);
            persistRound(combatEngine.buildNonCounterRound(
                    raidSession, actedRound, "RESOLVED", 0, hpDealt + shieldBefore, 0, "ASCEND_ULTIMATE_WAVE_CLEARED"));
        }

        raidSessionRepository.save(raidSession);
        return LexRaidAscendUltimateResultDto.builder()
                .accepted(true)
                .replayed(false)
                .actionId(actionId)
                .heroCode(heroCode)
                .skillCode("holy_paladin_ascension")
                .damageDealt(hpDealt)
                .shieldDamage(shieldBefore)
                .ascendedTurnsLeft(ascendedTurns)
                .ascensionGaugeAfter(0)
                .bossHpRemaining(raidSession.getBossHpRemaining())
                .bossShieldRemaining(raidSession.getBossShieldRemaining())
                .raidStatus(raidSession.getStatus())
                .waveAdvanced(waveAdvanced)
                .waveIndex(raidSession.getWaveIndex())
                .session(toSessionDto(raidSession, grantedMilestones))
                .build();
    }

    @Override
    @Transactional
    public LexRaidActionResultDto guessCoreWord(Long raidSessionId, LexRaidGuessCoreWordRequest request) {
        String actionId = requireActionId(request != null ? request.getActionId() : null, "doan Core Word");
        RaidSession raidSession = findSessionForUpdate(raidSessionId);
        verifySessionOwner(raidSession, request.getUserId(), false);
        ensureCombatFieldsInitialized(raidSession);
        int maxTurns = combatEngine.resolveMaxTurns(raidSession.getStage(), raidSession.getPlayMode());

        // P7.2: DB-backed, lock-serialized idempotency for guessCoreWord via core_word_guess_events(raid_session_id, action_id).
        // Checked BEFORE closeIfExpired, isSessionClosed, and active core word lookup so retries never incur
        // duplicate shield penalties, counterattacks, damage, mastery updates, or next-core-word mismatches.
        Optional<CoreWordGuessEvent> priorGuessOpt = coreWordGuessEventRepository
                .findByRaidSessionRaidSessionIdAndActionId(raidSessionId, actionId);
        if (priorGuessOpt != null && priorGuessOpt.isPresent()) {
            return buildReplayedGuessCoreWordResult(raidSession, priorGuessOpt.get(), maxTurns);
        }

        if (closeIfExpired(raidSession)) {
            return closedSessionResult("GUESS_CORE_WORD", request.getGuessedWord(),
                    "Session da het han (qua 60 phut), vui long bat dau tran moi.", raidSession, maxTurns);
        }
        if (isSessionClosed(raidSession)) {
            return closedSessionResult("GUESS_CORE_WORD", request.getGuessedWord(),
                    "Session da ket thuc, khong the doan them", raidSession, maxTurns);
        }

        Stage stage = raidSession.getStage();
        int prevWave = defaultIfNull(raidSession.getWaveIndex(), 1);
        int actedRound = defaultIfNull(raidSession.getCurrentRound(), 1);
        LexRaidEncounterWaveDto enemyBeforeAction = resolveCurrentEnemy(raidSession);

        List<StageCoreWord> coreWords = stageCoreWordRepository.findByStageStageIdOrderByRevealOrderAsc(stage.getStageId());
        Set<Long> solvedIds = combatEngine.parseSolvedCoreWordIds(raidSession.getClueProgressJson());
        StageCoreWord stageCoreWord = resolveActiveCoreWord(coreWords, solvedIds);
        int hintRevealCount = computeHintRevealCount(raidSession);

        if (stageCoreWord == null) {
            return LexRaidActionResultDto.builder()
                    .accepted(false)
                    .actionType("GUESS_CORE_WORD")
                    .submittedWord(request.getGuessedWord())
                    .normalizedWord(normalizeWord(request.getGuessedWord()))
                    .rejectionReason("Khong con core word nao chua giai trong stage nay")
                    .clueProgressJson(raidSession.getClueProgressJson())
                    .coreWords(toCoreWordDtos(coreWords, solvedIds, hintRevealCount))
                    .currentRound(actedRound)
                    .maxTurns(maxTurns)
                    .remainingTurns(combatEngine.computeRemainingTurns(raidSession, maxTurns, false))
                    .session(toSessionDto(raidSession))
                    .build();
        }

        String expected = normalizeWord(stageCoreWord.getWord().getWordText());
        String guessed = normalizeWord(request.getGuessedWord());
        boolean correct = expected.equals(guessed);
        int rewardDamage = correct
                ? balanceConfig.computeCoreWordDamage(defaultIfNull(stageCoreWord.getBonusDamage(), 0), expected.length())
                : 0;
        int penalty = correct ? 0 : 5;
        boolean finalizeWonNow = false;

        if (correct) {
            raidSession.setBossShieldRemaining(0);
            if (isCompilerWardenActive(enemyBeforeAction)) {
                Map<String, Integer> cwStatuses = combatEngine.parseIntMap(raidSession.getBossStatusesJson());
                cwStatuses.put("carapace_shattered", 2);
                raidSession.setBossStatusesJson(combatEngine.encodeIntMap(cwStatuses));
            }
            int nextHp = Math.max(0, defaultIfNull(raidSession.getBossHpRemaining(), 0) - rewardDamage);
            raidSession.setBossHpRemaining(nextHp);
            raidSession.setTotalScore(defaultIfNull(raidSession.getTotalScore(), 0) + rewardDamage + defaultIfNull(stageCoreWord.getBonusXp(), 0));
            solvedIds.add(stageCoreWord.getStageCoreWordId());
            raidSession.setClueProgressJson(combatEngine.encodeSolvedCoreWordIds(solvedIds));
            updateWordMastery(raidSession.getGameSession().getUser(), stageCoreWord.getWord(), true, true);
            updateStageWordProgress(raidSession, 0, 1);

            finalizeWonNow = resolveWaveAdvanceOrWin(raidSession, coreWords, solvedIds, null);
        } else {
            raidSession.setBossShieldRemaining(Math.max(0, defaultIfNull(raidSession.getBossShieldRemaining(), 0) + penalty));
            raidSession.setComboCount(0);
        }

        CoreWordGuessEvent event = new CoreWordGuessEvent();
        event.setRaidSession(raidSession);
        event.setRoundNo(actedRound);
        event.setStageCoreWord(stageCoreWord);
        event.setGuessedWord(request.getGuessedWord());
        event.setIsCorrect(correct);
        event.setPenaltyValue(penalty);
        event.setRewardDamage(rewardDamage);
        event.setActionId(actionId);

        boolean waveAdvanced = correct && !finalizeWonNow && defaultIfNull(raidSession.getWaveIndex(), 1) > prevWave;
        String bossActionType = null;
        int bossDamageToPlayer = 0;
        String defeatedBy = null;
        List<String> grantedMilestones = List.of();
        boolean eventSavedBeforeFinalize = false;
        CoreWordGuessEvent savedEvent = null;

        if (finalizeWonNow) {
            // Save CoreWordGuessEvent BEFORE finalizeGameSessionAndAward so killing Core Word score counts in rewards!
            savedEvent = coreWordGuessEventRepository.save(event);
            eventSavedBeforeFinalize = true;
            persistRound(combatEngine.buildNonCounterRound(
                    raidSession, actedRound, "FINISHED", 0, rewardDamage, 0, "CORE_WORD_VICTORY"));
            grantedMilestones = finalizeGameSessionAndAward(raidSession, WON, null);
        } else if (waveAdvanced) {
            bossActionType = "WAVE_ENTER";
            raidSession.setCurrentRound(actedRound + 1);
            boolean turnExhausted = !"PRACTICE".equalsIgnoreCase(raidSession.getPlayMode())
                    && raidSession.getCurrentRound() > maxTurns;
            if (turnExhausted) {
                savedEvent = coreWordGuessEventRepository.save(event);
                eventSavedBeforeFinalize = true;
                defeatedBy = "TURN_LIMIT_EXCEEDED";
                raidSession.setStatus(LOST);
                raidSession.setEndedAt(LocalDateTime.now());
                persistRound(combatEngine.buildNonCounterRound(
                        raidSession, actedRound, "FINISHED",
                        0, rewardDamage, 0, "CORE_WAVE_CLEARED_TURN_LIMIT_EXCEEDED"));
                grantedMilestones = finalizeGameSessionAndAward(raidSession, LOST, null);
            } else {
                persistRound(combatEngine.buildNonCounterRound(
                        raidSession, actedRound, "RESOLVED",
                        0, rewardDamage, 0, "CORE_WAVE_CLEARED"));
            }
        } else {
            LexRaidCombatEngine.EnemyTurnResult turnRes = combatEngine.resolveEnemyTurn(
                    raidSession, enemyBeforeAction, 0, rewardDamage, 0, false,
                    correct ? "GUESS_CORE_HIT" : "GUESS_CORE_MISS");
            bossActionType = turnRes.bossActionType();
            bossDamageToPlayer = turnRes.damageToPlayer();
            defeatedBy = turnRes.defeatedBy();
            persistBossAction(turnRes.bossActionEvent());
            persistRound(turnRes.raidRound());
            if (turnRes.playerDefeated()) {
                savedEvent = coreWordGuessEventRepository.save(event);
                eventSavedBeforeFinalize = true;
                raidSession.setStatus(LOST);
                raidSession.setEndedAt(LocalDateTime.now());
                grantedMilestones = finalizeGameSessionAndAward(raidSession, LOST, null);
            }
        }

        // Compute authoritative next board & active core word BEFORE persisting GuessReplayMeta so
        // delayed replays can reproduce the exact historical post-action board, core word, clue, and combat snapshot.
        LexRaidEncounterWaveDto currentEnemy = resolveCurrentEnemy(raidSession);
        boolean closedNow = isSessionClosed(raidSession);
        int remainingTurnsAfter = combatEngine.computeRemainingTurns(raidSession, maxTurns, closedNow);
        StageCoreWord nextActiveCoreWord = resolveActiveCoreWord(coreWords, solvedIds);
        int activeCoreIndex = resolveActiveCoreIndex(coreWords, nextActiveCoreWord);
        VocabularySet set = stage.getVocabularySet();
        Long userId = raidSession.getGameSession() != null && raidSession.getGameSession().getUser() != null
                ? raidSession.getGameSession().getUser().getUserId()
                : null;
        long boardSeed = computeSessionSeed(raidSession, actedRound + solvedIds.size());
        List<VocabularyWord> vocabulary = loadSampledSetVocabulary(
                set != null ? set.getVocabularySetId() : null, userId, boardSeed, 40);
        List<List<String>> currentAuthoritativeBoard = resolveAuthoritativeBoard(raidSession, stage, vocabulary, stageCoreWord);
        long nextSeedSalt = solvedIds.size() * 31L + defaultIfNull(raidSession.getCurrentRound(), 1);
        List<List<String>> nextBoard = (correct && !closedNow)
                ? buildBoard(stage, vocabulary, nextActiveCoreWord, nextSeedSalt)
                : currentAuthoritativeBoard;
        if (correct && !closedNow) {
            LexRaidSessionSyncRequest serverSnapshot = new LexRaidSessionSyncRequest();
            serverSnapshot.setBoardJson(combatEngine.encodeBoard(nextBoard));
            serverSnapshot.setCurrentRound(raidSession.getCurrentRound());
            saveSnapshotIfPresent(raidSession, serverSnapshot, "POST_SUBMIT");
        }

        // P7.2.1 / P8.1: Persist complete authoritative post-action outcome snapshot (combat + clue + reveal + board)
        // inside the same transaction so immediate AND delayed retries are 100% self-consistent without repeating effects.
        String outcomeMetaJson = combatEngine.encodeGuessReplayMeta(new LexRaidCombatEngine.GuessReplayMeta(
                prevWave,
                raidSession.getWaveIndex(),
                waveAdvanced,
                raidSession.getStatus(),
                raidSession.getGameSession() != null ? raidSession.getGameSession().getResultCode() : null,
                bossActionType,
                bossDamageToPlayer,
                defeatedBy,
                grantedMilestones,
                raidSession.getPlayerHp(),
                raidSession.getBossHpRemaining(),
                raidSession.getBossShieldRemaining(),
                raidSession.getComboCount(),
                raidSession.getRageValue(),
                raidSession.getCurrentRound(),
                remainingTurnsAfter,
                currentEnemy != null ? currentEnemy.getEnemyCode() : null,
                currentEnemy != null ? currentEnemy.getEnemyName() : null,
                raidSession.getClueProgressJson(),
                hintRevealCount,
                combatEngine.encodeCompactBoard(nextBoard)
        ));
        if (eventSavedBeforeFinalize) {
            // Managed JPA entity (and same object ref in unit tests): dirty-flushed atomically before TX commit
            event.setOutcomeMetaJson(outcomeMetaJson);
            if (savedEvent != null && savedEvent != event) {
                savedEvent.setOutcomeMetaJson(outcomeMetaJson);
            }
        } else {
            event.setOutcomeMetaJson(outcomeMetaJson);
            coreWordGuessEventRepository.save(event);
        }

        raidSessionRepository.save(raidSession);

        String nextCoreRaw = nextActiveCoreWord != null && nextActiveCoreWord.getWord() != null
                ? nextActiveCoreWord.getWord().getWordText()
                : null;

        LexRaidSessionDto guessSessionDto = toSessionDto(raidSession, grantedMilestones);
        return LexRaidActionResultDto.builder()
                .accepted(correct)
                .actionType("GUESS_CORE_WORD")
                .submittedWord(request.getGuessedWord())
                .normalizedWord(guessed)
                .vocabularyWordId(stageCoreWord.getWord().getWordId())
                .damageDealt(correct ? rewardDamage : 0)
                .shieldDamage(correct ? 0 : penalty)
                .manaGain(0)
                .scoreGain(correct ? rewardDamage + defaultIfNull(stageCoreWord.getBonusXp(), 0) : 0)
                .comboAfter(raidSession.getComboCount())
                .bossHpRemaining(raidSession.getBossHpRemaining())
                .bossShieldRemaining(raidSession.getBossShieldRemaining())
                .rageValue(raidSession.getRageValue())
                .raidStatus(raidSession.getStatus())
                .resultCode(raidSession.getGameSession().getResultCode())
                .rejectionReason(correct ? null : "Core word chua dung")
                .clueProgressJson(raidSession.getClueProgressJson())
                .unlockedClues(correct ? List.of(buildWordMeaning(stageCoreWord.getWord())) : List.of())
                .activeCoreIndex(activeCoreIndex)
                .activeStageCoreWordId(nextActiveCoreWord != null ? nextActiveCoreWord.getStageCoreWordId() : null)
                .activeCoreWord(null)
                .activeCoreWordLength(nextCoreRaw != null ? normalizeWord(nextCoreRaw).length() : null)
                .activeCoreWordMask(nextCoreRaw != null ? combatEngine.maskCoreWord(nextCoreRaw, hintRevealCount) : null)
                .activeClueText(resolveClueText(nextActiveCoreWord))
                .coreSolved(correct)
                .coreWords(toCoreWordDtos(coreWords, solvedIds, hintRevealCount))
                .board(nextBoard)
                .playerHp(raidSession.getPlayerHp())
                .playerMaxHp(raidSession.getPlayerMaxHp())
                .waveIndex(raidSession.getWaveIndex())
                .totalWaves(raidSession.getTotalWaves())
                .previousWaveIndex(prevWave)
                .waveAdvanced(waveAdvanced)
                .currentRound(raidSession.getCurrentRound())
                .maxTurns(maxTurns)
                .remainingTurns(combatEngine.computeRemainingTurns(raidSession, maxTurns, closedNow))
                .bossActionType(bossActionType)
                .bossDamageToPlayer(bossDamageToPlayer)
                .defeatedBy(defeatedBy)
                .currentEnemyCode(currentEnemy != null ? currentEnemy.getEnemyCode() : null)
                .currentEnemyName(currentEnemy != null ? currentEnemy.getEnemyName() : null)
                .bossMechanicCode(guessSessionDto.getBossMechanicCode())
                .bossMechanicName(guessSessionDto.getBossMechanicName())
                .bossMechanicState(guessSessionDto.getBossMechanicState())
                .bossMechanicHint(guessSessionDto.getBossMechanicHint())
                .bossMechanicEvent(correct && isCompilerWardenActive(enemyBeforeAction) ? "CARAPACE_SHATTERED" : null)
                .session(guessSessionDto)
                .build();
    }

    private LexRaidActionResultDto buildReplayedGuessCoreWordResult(
            RaidSession raidSession,
            CoreWordGuessEvent priorEvent,
            int maxTurns
    ) {
        boolean correct = Boolean.TRUE.equals(priorEvent.getIsCorrect());
        int rewardDamage = defaultIfNull(priorEvent.getRewardDamage(), 0);
        int penalty = defaultIfNull(priorEvent.getPenaltyValue(), 0);
        StageCoreWord guessedCore = priorEvent.getStageCoreWord();
        int bonusXp = guessedCore != null ? defaultIfNull(guessedCore.getBonusXp(), 0) : 0;

        Stage stage = raidSession.getStage();
        List<StageCoreWord> coreWords = stage != null
                ? stageCoreWordRepository.findByStageStageIdOrderByRevealOrderAsc(stage.getStageId())
                : List.of();
        LexRaidEncounterWaveDto currentEnemy = resolveCurrentEnemy(raidSession);
        boolean closedNow = isSessionClosed(raidSession);

        // P7.2.1 / P8.1 Complete Delayed-Replay Consistency Contract:
        // Every top-level action-result field (combat state, wave, round, clueProgressJson, activeCoreWord metadata,
        // coreWords list, and board) represents the ORIGINAL action's immutable post-action snapshot from
        // outcome_meta_json (falling back to current session only for legacy pre-P8.1 rows lacking those keys).
        // The nested `session` (LexRaidSessionDto) always reflects the current live persisted session state.
        LexRaidCombatEngine.GuessReplayMeta meta = combatEngine.parseGuessReplayMeta(priorEvent.getOutcomeMetaJson());

        String replayClueProgressJson = (meta != null && meta.clueProgressJson() != null)
                ? meta.clueProgressJson()
                : raidSession.getClueProgressJson();
        Set<Long> replaySolvedIds = combatEngine.parseSolvedCoreWordIds(replayClueProgressJson);
        StageCoreWord replayNextActiveCoreWord = resolveActiveCoreWord(coreWords, replaySolvedIds);
        int replayActiveCoreIndex = resolveActiveCoreIndex(coreWords, replayNextActiveCoreWord);
        int replayHintRevealCount = (meta != null && meta.hintRevealCount() != null)
                ? meta.hintRevealCount()
                : computeHintRevealCount(raidSession);

        Integer previousWaveIndex;
        Integer waveIndex;
        boolean waveAdvanced;
        String raidStatus;
        String resultCode;
        String bossActionType = null;
        int bossDamageToPlayer = 0;
        String defeatedBy = null;
        List<String> grantedMilestones = List.of();
        Integer replayPlayerHp = raidSession.getPlayerHp();
        Integer replayBossHp = raidSession.getBossHpRemaining();
        Integer replayBossShield = raidSession.getBossShieldRemaining();
        Integer replayCombo = raidSession.getComboCount();
        Integer replayRage = raidSession.getRageValue();
        Integer replayRound = raidSession.getCurrentRound();
        Integer replayRemainingTurns = combatEngine.computeRemainingTurns(raidSession, maxTurns, closedNow);
        String replayEnemyCode = currentEnemy != null ? currentEnemy.getEnemyCode() : null;
        String replayEnemyName = currentEnemy != null ? currentEnemy.getEnemyName() : null;

        if (meta != null) {
            previousWaveIndex = meta.previousWaveIndex() != null ? meta.previousWaveIndex() : raidSession.getWaveIndex();
            waveIndex = meta.waveIndex() != null ? meta.waveIndex() : raidSession.getWaveIndex();
            waveAdvanced = meta.waveAdvanced();
            raidStatus = meta.raidStatus() != null ? meta.raidStatus() : raidSession.getStatus();
            resultCode = meta.resultCode();
            bossActionType = meta.bossActionType();
            bossDamageToPlayer = meta.bossDamageToPlayer() != null ? meta.bossDamageToPlayer() : 0;
            defeatedBy = meta.defeatedBy();
            grantedMilestones = meta.grantedMilestones() != null ? meta.grantedMilestones() : List.of();
            if (meta.playerHp() != null) replayPlayerHp = meta.playerHp();
            if (meta.bossHpRemaining() != null) replayBossHp = meta.bossHpRemaining();
            if (meta.bossShieldRemaining() != null) replayBossShield = meta.bossShieldRemaining();
            if (meta.comboAfter() != null) replayCombo = meta.comboAfter();
            if (meta.rageValue() != null) replayRage = meta.rageValue();
            if (meta.currentRound() != null) replayRound = meta.currentRound();
            if (meta.remainingTurns() != null) replayRemainingTurns = meta.remainingTurns();
            if (meta.currentEnemyCode() != null) replayEnemyCode = meta.currentEnemyCode();
            if (meta.currentEnemyName() != null) replayEnemyName = meta.currentEnemyName();
        } else {
            previousWaveIndex = raidSession.getWaveIndex();
            waveIndex = raidSession.getWaveIndex();
            waveAdvanced = false;
            raidStatus = raidSession.getStatus();
            resultCode = raidSession.getGameSession() != null ? raidSession.getGameSession().getResultCode() : null;
            if (bossActionEventRepository != null && priorEvent.getRoundNo() != null) {
                List<BossActionEvent> sessionBossEvents = bossActionEventRepository
                        .findByRaidSessionRaidSessionIdOrderByRoundNoAscBossActionEventIdAsc(raidSession.getRaidSessionId());
                if (sessionBossEvents != null) {
                    for (int i = sessionBossEvents.size() - 1; i >= 0; i--) {
                        BossActionEvent bae = sessionBossEvents.get(i);
                        if (Objects.equals(bae.getRoundNo(), priorEvent.getRoundNo())) {
                            String trigger = combatEngine.parseStringField(bae.getPayloadJson(), "trigger");
                            if (trigger != null && trigger.startsWith("GUESS_CORE_")) {
                                bossActionType = bae.getActionType();
                                bossDamageToPlayer = defaultIfNull(bae.getEffectValue(), 0);
                                defeatedBy = combatEngine.parseStringField(bae.getPayloadJson(), "defeatedBy");
                                break;
                            }
                        }
                    }
                }
            }
        }

        List<List<String>> replayBoard = (meta != null && meta.boardCompact() != null)
                ? combatEngine.decodeCompactBoard(meta.boardCompact())
                : List.of();
        if (replayBoard.isEmpty() && stage != null) {
            VocabularySet set = stage.getVocabularySet();
            Long userId = raidSession.getGameSession() != null && raidSession.getGameSession().getUser() != null
                    ? raidSession.getGameSession().getUser().getUserId()
                    : null;
            List<VocabularyWord> vocabulary = loadSampledSetVocabulary(
                    set != null ? set.getVocabularySetId() : null, userId, computeSessionSeed(raidSession, replaySolvedIds.size()), 40);
            replayBoard = resolveAuthoritativeBoard(raidSession, stage, vocabulary, replayNextActiveCoreWord);
        }

        String nextCoreRaw = replayNextActiveCoreWord != null && replayNextActiveCoreWord.getWord() != null
                ? replayNextActiveCoreWord.getWord().getWordText()
                : null;

        return LexRaidActionResultDto.builder()
                .accepted(correct)
                .replayed(true)
                .actionType("GUESS_CORE_WORD")
                .submittedWord(priorEvent.getGuessedWord())
                .normalizedWord(normalizeWord(priorEvent.getGuessedWord()))
                .vocabularyWordId(guessedCore != null && guessedCore.getWord() != null ? guessedCore.getWord().getWordId() : null)
                .damageDealt(correct ? rewardDamage : 0)
                .shieldDamage(correct ? 0 : penalty)
                .manaGain(0)
                .scoreGain(correct ? rewardDamage + bonusXp : 0)
                .comboAfter(replayCombo)
                .bossHpRemaining(replayBossHp)
                .bossShieldRemaining(replayBossShield)
                .rageValue(replayRage)
                .raidStatus(raidStatus)
                .resultCode(resultCode)
                .rejectionReason(correct ? null : "Core word chua dung")
                .clueProgressJson(replayClueProgressJson)
                .unlockedClues(correct && guessedCore != null && guessedCore.getWord() != null
                        ? List.of(buildWordMeaning(guessedCore.getWord()))
                        : List.of())
                .activeCoreIndex(replayActiveCoreIndex)
                .activeStageCoreWordId(replayNextActiveCoreWord != null ? replayNextActiveCoreWord.getStageCoreWordId() : null)
                .activeCoreWord(null)
                .activeCoreWordLength(nextCoreRaw != null ? normalizeWord(nextCoreRaw).length() : null)
                .activeCoreWordMask(nextCoreRaw != null ? combatEngine.maskCoreWord(nextCoreRaw, replayHintRevealCount) : null)
                .activeClueText(resolveClueText(replayNextActiveCoreWord))
                .coreSolved(correct)
                .coreWords(toCoreWordDtos(coreWords, replaySolvedIds, replayHintRevealCount))
                .board(replayBoard)
                .playerHp(replayPlayerHp)
                .playerMaxHp(raidSession.getPlayerMaxHp())
                .waveIndex(waveIndex)
                .totalWaves(raidSession.getTotalWaves())
                .previousWaveIndex(previousWaveIndex)
                .waveAdvanced(waveAdvanced)
                .currentRound(replayRound)
                .maxTurns(maxTurns)
                .remainingTurns(replayRemainingTurns)
                .bossActionType(bossActionType)
                .bossDamageToPlayer(bossDamageToPlayer)
                .defeatedBy(defeatedBy)
                .currentEnemyCode(replayEnemyCode)
                .currentEnemyName(replayEnemyName)
                .session(toSessionDto(raidSession, grantedMilestones))
                .build();
    }

    @Override
    @Transactional
    public LexRaidActionResultDto endTurn(Long raidSessionId, LexRaidEndTurnRequest request) {
        String actionId = requireActionId(request != null ? request.getActionId() : null, "ket thuc luot");
        RaidSession raidSession = findSessionForUpdate(raidSessionId);
        verifySessionOwner(raidSession, request.getUserId(), true);
        ensureCombatFieldsInitialized(raidSession);
        int maxTurns = combatEngine.resolveMaxTurns(raidSession.getStage(), raidSession.getPlayMode());

        // ISSUE-P7-01: DB-backed, lock-serialized idempotency for endTurn via boss_action_events(raid_session_id, action_id).
        // Checked BEFORE isSessionClosed so retrying a terminal defeat endTurn replays cleanly without double damage/round/events.
        if (bossActionEventRepository != null) {
            Optional<BossActionEvent> priorOpt = bossActionEventRepository
                    .findByRaidSessionRaidSessionIdAndActionId(raidSessionId, actionId);
            if (priorOpt != null && priorOpt.isPresent()) {
                return buildReplayedEndTurnResult(raidSession, priorOpt.get(), maxTurns);
            }
        }

        if (closeIfExpired(raidSession)) {
            return closedSessionResult("END_TURN", null,
                    "Session da het han (qua 60 phut), vui long bat dau tran moi.", raidSession, maxTurns);
        }
        if (isSessionClosed(raidSession)) {
            return closedSessionResult("END_TURN", null,
                    "Session da ket thuc, khong the ket thuc luot.", raidSession, maxTurns);
        }

        String reason = request != null && blankToNull(request.getReason()) != null
                ? request.getReason().trim().toUpperCase(Locale.ROOT)
                : "PASS";
        boolean isTimeout = "TIMEOUT".equals(reason);
        raidSession.setComboCount(0);
        Map<String, Integer> cooled = tickCooldowns(combatEngine.parseIntMap(raidSession.getSkillCooldownsJson()));
        raidSession.setSkillCooldownsJson(combatEngine.encodeIntMap(cooled));

        LexRaidEncounterWaveDto currentEnemy = resolveCurrentEnemy(raidSession);
        LexRaidCombatEngine.EnemyTurnResult turnRes = combatEngine.resolveEnemyTurn(
                raidSession, currentEnemy, 0, 0, 0, isTimeout, "END_TURN_" + reason);
        if (turnRes.bossActionEvent() != null) {
            turnRes.bossActionEvent().setActionId(actionId);
        }
        persistBossAction(turnRes.bossActionEvent());
        persistRound(turnRes.raidRound());

        List<String> grantedMilestones = List.of();
        if (turnRes.playerDefeated()) {
            raidSession.setStatus(LOST);
            raidSession.setEndedAt(LocalDateTime.now());
            grantedMilestones = finalizeGameSessionAndAward(raidSession, LOST, null);
        }

        raidSessionRepository.save(raidSession);
        boolean closedNow = isSessionClosed(raidSession);

        LexRaidSessionDto endTurnSessionDto = toSessionDto(raidSession, grantedMilestones);
        return LexRaidActionResultDto.builder()
                .accepted(true)
                .replayed(false)
                .actionType("END_TURN")
                .comboAfter(raidSession.getComboCount())
                .bossHpRemaining(raidSession.getBossHpRemaining())
                .bossShieldRemaining(raidSession.getBossShieldRemaining())
                .rageValue(raidSession.getRageValue())
                .manaAfter(raidSession.getManaValue())
                .raidStatus(raidSession.getStatus())
                .resultCode(raidSession.getGameSession() != null ? raidSession.getGameSession().getResultCode() : null)
                .playerHp(raidSession.getPlayerHp())
                .playerMaxHp(raidSession.getPlayerMaxHp())
                .waveIndex(raidSession.getWaveIndex())
                .totalWaves(raidSession.getTotalWaves())
                .previousWaveIndex(raidSession.getWaveIndex())
                .waveAdvanced(false)
                .currentRound(raidSession.getCurrentRound())
                .maxTurns(maxTurns)
                .remainingTurns(combatEngine.computeRemainingTurns(raidSession, maxTurns, closedNow))
                .bossActionType(turnRes.bossActionType())
                .bossDamageToPlayer(turnRes.damageToPlayer())
                .defeatedBy(turnRes.defeatedBy())
                .skillCooldowns(combatEngine.parseIntMap(raidSession.getSkillCooldownsJson()))
                .currentEnemyCode(currentEnemy != null ? currentEnemy.getEnemyCode() : null)
                .currentEnemyName(currentEnemy != null ? currentEnemy.getEnemyName() : null)
                .bossMechanicCode(endTurnSessionDto.getBossMechanicCode())
                .bossMechanicName(endTurnSessionDto.getBossMechanicName())
                .bossMechanicState(endTurnSessionDto.getBossMechanicState())
                .bossMechanicHint(endTurnSessionDto.getBossMechanicHint())
                .session(endTurnSessionDto)
                .build();
    }

    private LexRaidActionResultDto buildReplayedEndTurnResult(
            RaidSession raidSession,
            BossActionEvent priorEvent,
            int maxTurns
    ) {
        LexRaidEncounterWaveDto currentEnemy = resolveCurrentEnemy(raidSession);
        boolean closedNow = isSessionClosed(raidSession);
        String priorDefeatedBy = combatEngine.parseStringField(priorEvent.getPayloadJson(), "defeatedBy");
        LexRaidSessionDto replayEndSessionDto = toSessionDto(raidSession);
        return LexRaidActionResultDto.builder()
                .accepted(true)
                .replayed(true)
                .actionType("END_TURN")
                .comboAfter(raidSession.getComboCount())
                .bossHpRemaining(raidSession.getBossHpRemaining())
                .bossShieldRemaining(raidSession.getBossShieldRemaining())
                .rageValue(raidSession.getRageValue())
                .manaAfter(raidSession.getManaValue())
                .raidStatus(raidSession.getStatus())
                .resultCode(raidSession.getGameSession() != null ? raidSession.getGameSession().getResultCode() : null)
                .playerHp(raidSession.getPlayerHp())
                .playerMaxHp(raidSession.getPlayerMaxHp())
                .waveIndex(raidSession.getWaveIndex())
                .totalWaves(raidSession.getTotalWaves())
                .previousWaveIndex(raidSession.getWaveIndex())
                .waveAdvanced(false)
                .currentRound(raidSession.getCurrentRound())
                .maxTurns(maxTurns)
                .remainingTurns(combatEngine.computeRemainingTurns(raidSession, maxTurns, closedNow))
                .bossActionType(priorEvent.getActionType())
                .bossDamageToPlayer(priorEvent.getEffectValue())
                .defeatedBy(priorDefeatedBy)
                .skillCooldowns(combatEngine.parseIntMap(raidSession.getSkillCooldownsJson()))
                .currentEnemyCode(currentEnemy != null ? currentEnemy.getEnemyCode() : null)
                .currentEnemyName(currentEnemy != null ? currentEnemy.getEnemyName() : null)
                .bossMechanicCode(replayEndSessionDto.getBossMechanicCode())
                .bossMechanicName(replayEndSessionDto.getBossMechanicName())
                .bossMechanicState(replayEndSessionDto.getBossMechanicState())
                .bossMechanicHint(replayEndSessionDto.getBossMechanicHint())
                .session(replayEndSessionDto)
                .build();
    }

    private LexRaidActionResultDto closedSessionResult(
            String actionType,
            String submittedWord,
            String reason,
            RaidSession raidSession,
            int maxTurns
    ) {
        return LexRaidActionResultDto.builder()
                .accepted(false)
                .actionType(actionType)
                .submittedWord(submittedWord)
                .rejectionReason(reason)
                .wordCategory("SUBMIT_WORD".equals(actionType) ? "INVALID" : null)
                .raidStatus(raidSession.getStatus())
                .resultCode(raidSession.getGameSession() != null ? raidSession.getGameSession().getResultCode() : null)
                .playerHp(raidSession.getPlayerHp())
                .playerMaxHp(raidSession.getPlayerMaxHp())
                .waveIndex(raidSession.getWaveIndex())
                .totalWaves(raidSession.getTotalWaves())
                .currentRound(raidSession.getCurrentRound())
                .maxTurns(maxTurns)
                .remainingTurns(0)
                .session(toSessionDto(raidSession))
                .build();
    }

    private void persistBossAction(BossActionEvent event) {
        if (bossActionEventRepository != null && event != null) {
            bossActionEventRepository.save(event);
        }
    }

    private void persistRound(RaidRound round) {
        if (raidRoundRepository == null || round == null) {
            return;
        }
        Long sessionId = round.getRaidSession() != null ? round.getRaidSession().getRaidSessionId() : null;
        Integer roundNo = round.getRoundNo();
        if (sessionId != null && roundNo != null) {
            // ISSUE-P7-02: Upsert/accumulate per (raid_session_id, round_no) to satisfy
            // UQ_raid_rounds_raid_session_id_round_no when skill wave clears share a round with word/endTurn actions.
            Optional<RaidRound> existingOpt = raidRoundRepository
                    .findByRaidSessionRaidSessionIdAndRoundNo(sessionId, roundNo);
            if (existingOpt != null && existingOpt.isPresent()) {
                RaidRound existing = existingOpt.get();
                existing.setRoundStatus(round.getRoundStatus());
                existing.setWordsSubmittedCount(defaultIfNull(existing.getWordsSubmittedCount(), 0)
                        + defaultIfNull(round.getWordsSubmittedCount(), 0));
                existing.setDamageDealt(defaultIfNull(existing.getDamageDealt(), 0)
                        + defaultIfNull(round.getDamageDealt(), 0));
                existing.setDamageTaken(defaultIfNull(existing.getDamageTaken(), 0)
                        + defaultIfNull(round.getDamageTaken(), 0));
                existing.setManaDelta(defaultIfNull(existing.getManaDelta(), 0)
                        + defaultIfNull(round.getManaDelta(), 0));
                existing.setComboEndValue(round.getComboEndValue());
                existing.setNotesJson(combatEngine.mergeRoundNotes(existing.getNotesJson(), round.getNotesJson()));
                raidRoundRepository.save(existing);
                return;
            }
        }
        raidRoundRepository.save(round);
    }

    private LexRaidActionResultDto rejectCast(
            RaidSession raidSession, User user, String actionId, String heroCode,
            String skillCode, int lv, int manaCost, String reason
    ) {
        if (skillCastEventRepository != null && user != null) {
            SkillCastEvent ev = new SkillCastEvent();
            ev.setRaidSession(raidSession);
            ev.setUser(user);
            ev.setActionId(actionId);
            ev.setRoundNo(Math.max(1, defaultIfNull(raidSession.getCurrentRound(), 1)));
            ev.setWaveIndex(defaultIfNull(raidSession.getWaveIndex(), 1));
            ev.setHeroCode(heroCode);
            ev.setSkillCode(skillCode);
            ev.setSkillLevel(lv);
            ev.setManaCost(manaCost);
            ev.setIsValid(false);
            ev.setRejectionReason(reason);
            skillCastEventRepository.save(ev);
        }
        return LexRaidActionResultDto.builder()
                .accepted(false)
                .actionType("CAST_SKILL")
                .rejectionReason(reason)
                .manaAfter(raidSession.getManaValue())
                .bossHpRemaining(raidSession.getBossHpRemaining())
                .bossShieldRemaining(raidSession.getBossShieldRemaining())
                .raidStatus(raidSession.getStatus())
                .playerHp(raidSession.getPlayerHp())
                .playerMaxHp(raidSession.getPlayerMaxHp())
                .waveIndex(raidSession.getWaveIndex())
                .totalWaves(raidSession.getTotalWaves())
                .currentRound(raidSession.getCurrentRound())
                .session(toSessionDto(raidSession))
                .build();
    }

    private void verifySessionOwner(RaidSession raidSession, Long callerUserId, boolean requireNonNullCaller) {
        if (raidSession == null || raidSession.getGameSession() == null || raidSession.getGameSession().getUser() == null) {
            return;
        }
        Long ownerId = raidSession.getGameSession().getUser().getUserId();
        if (callerUserId == null) {
            if (requireNonNullCaller) {
                throw new SecurityException("Thieu xac thuc user so huu raidSession.");
            }
            return;
        }
        if (ownerId != null && !Objects.equals(ownerId, callerUserId)) {
            throw new SecurityException("Khong co quyen thao tac tren raidSession thuoc user khac.");
        }
    }

    private List<String> finalizeGameSessionAndAward(RaidSession raidSession, String incomingResultCode, Integer incomingDurationSec) {
        GameSession gameSession = raidSession.getGameSession();
        if (gameSession == null) {
            return List.of();
        }

        // PESSIMISTIC LOCK: Lock game session row to serialize concurrent completion calls
        GameSession lockedGameSession = gameSession;
        if (gameSession.getGameSessionId() != null) {
            lockedGameSession = gameSessionRepository.findByIdForUpdate(gameSession.getGameSessionId())
                    .orElse(gameSession);
        }

        // STRICT IDEMPOTENCY: If session is already COMPLETED/FAILED/ABANDONED, skip duplicate
        if (COMPLETED.equalsIgnoreCase(lockedGameSession.getStatus())
                || FAILED.equalsIgnoreCase(lockedGameSession.getStatus())
                || ABANDONED.equalsIgnoreCase(lockedGameSession.getStatus())) {
            return List.of();
        }

        // Calculate verified score from saved backend events
        int wordScore = wordSubmitEventRepository.findByRaidSessionRaidSessionIdAndIsValidTrue(raidSession.getRaidSessionId())
                .stream()
                .mapToInt(e -> defaultIfNull(e.getBaseScore(), 0))
                .sum();

        int guessScore = coreWordGuessEventRepository.findByRaidSessionRaidSessionIdAndIsCorrectTrue(raidSession.getRaidSessionId())
                .stream()
                .mapToInt(e -> defaultIfNull(e.getRewardDamage(), 0) + (e.getStageCoreWord() != null ? defaultIfNull(e.getStageCoreWord().getBonusXp(), 0) : 0))
                .sum();

        int verifiedScore = wordScore + guessScore;
        raidSession.setTotalScore(verifiedScore);

        boolean verifiedWon = WON.equalsIgnoreCase(raidSession.getStatus())
                || (defaultIfNull(raidSession.getBossHpRemaining(), 1) <= 0
                && defaultIfNull(raidSession.getWaveIndex(), 1) >= defaultIfNull(raidSession.getTotalWaves(), 1)
                && defaultIfNull(raidSession.getPlayerHp(), 1) > 0);

        String resultCode = verifiedWon ? WON : LOST;
        boolean isPractice = "PRACTICE".equalsIgnoreCase(raidSession.getPlayMode());

        lockedGameSession.setStatus(COMPLETED);
        lockedGameSession.setResultCode(resultCode);
        lockedGameSession.setEndedAt(LocalDateTime.now());
        lockedGameSession.setDurationSec(resolveDurationSec(lockedGameSession.getStartedAt(), incomingDurationSec));
        lockedGameSession.setScoreTotal(verifiedScore);

        // D-01A / CF-12: Practice Mode strictly awards 0 XP and 0 Coins
        int xpReward = 0;
        int coinReward = 0;
        if (!isPractice && (verifiedScore > 0 || verifiedWon)) {
            xpReward = rpgProgressionService.calculateLexRaidXp(verifiedWon, verifiedScore);
            coinReward = rpgProgressionService.calculateLexRaidCoins(verifiedWon, verifiedScore);
        }

        lockedGameSession.setXpEarned(xpReward);
        lockedGameSession.setCoinsEarned(coinReward);
        gameSessionRepository.save(lockedGameSession);

        if (gameSession != lockedGameSession) {
            gameSession.setStatus(COMPLETED);
            gameSession.setResultCode(resultCode);
            gameSession.setScoreTotal(verifiedScore);
            gameSession.setXpEarned(xpReward);
            gameSession.setCoinsEarned(coinReward);
        }

        User user = lockedGameSession.getUser();
        if (!isPractice && user != null && (xpReward > 0 || coinReward > 0)) {
            rpgProgressionService.applyReward(user, xpReward, coinReward);
            if (rewardTransactionRepository != null
                    && !rewardTransactionRepository.existsBySourceTypeAndSourceId("LEX_RAID_FINISH", raidSession.getRaidSessionId())) {
                RewardTransaction tx = new RewardTransaction();
                tx.setUser(user);
                tx.setSourceType("LEX_RAID_FINISH");
                tx.setSourceId(raidSession.getRaidSessionId());
                tx.setXpDelta(xpReward);
                tx.setCoinDelta(coinReward);
                String stageCode = raidSession.getStage() != null ? raidSession.getStage().getCode() : "LEX_RAID";
                tx.setDescription("Lex Raid " + stageCode + " (CAMPAIGN · " + resultCode + ")");
                try {
                    rewardTransactionRepository.save(tx);
                } catch (DataIntegrityViolationException ignoredDuplicate) {
                    // DB unique constraint UQ_reward_transactions_source protects idempotency under contention
                }
            }
        }

        updateStageProgressOnCompletion(raidSession, verifiedWon);

        List<String> granted = List.of();
        if (!isPractice && progressionService != null && verifiedWon && raidSession.getStage() != null && user != null) {
            granted = progressionService.recordCampaignVictoryMilestones(
                    user,
                    raidSession.getStage(),
                    true,
                    false,
                    defaultIfNull(raidSession.getTopicWordsSolved(), 0));
        }
        return granted;
    }

    private void applySync(RaidSession raidSession, LexRaidSessionSyncRequest request, boolean markFinished) {
        // ISSUE-P7-03: Authoritative backend NEVER permits client /sync to overwrite server board_snapshots,
        // increment currentRound, or forge combat/HP counters. Board snapshots are strictly server-authored.
        if (markFinished) {
            boolean verifiedWon = WON.equalsIgnoreCase(raidSession.getStatus())
                    || (defaultIfNull(raidSession.getBossHpRemaining(), 1) <= 0
                    && defaultIfNull(raidSession.getWaveIndex(), 1) >= defaultIfNull(raidSession.getTotalWaves(), 1)
                    && defaultIfNull(raidSession.getPlayerHp(), 1) > 0);
            raidSession.setStatus(verifiedWon ? WON : LOST);
            raidSession.setEndedAt(LocalDateTime.now());
        }
    }

    private void saveSnapshotIfPresent(RaidSession raidSession, LexRaidSessionSyncRequest request, String reasonCode) {
        if (blankToNull(request.getBoardJson()) == null) {
            return;
        }
        String safeReason = switch (reasonCode != null ? reasonCode : "") {
            case "INITIAL", "POST_SUBMIT", "POST_REFILL", "POST_BOSS_ACTION", "MANUAL_SAVE" -> reasonCode;
            default -> DEFAULT_BOARD_REASON;
        };
        BoardSnapshot snapshot = new BoardSnapshot();
        snapshot.setRaidSession(raidSession);
        snapshot.setRoundNo(Math.max(1, defaultIfNull(raidSession.getCurrentRound(), 1)));
        snapshot.setSnapshotNo((int) boardSnapshotRepository.countByRaidSessionRaidSessionId(raidSession.getRaidSessionId()) + 1);
        snapshot.setBoardJson(request.getBoardJson());
        snapshot.setSelectedPathJson(blankToNull(request.getSelectedPathJson()));
        snapshot.setReasonCode(safeReason);
        boardSnapshotRepository.save(snapshot);
    }

    /**
     * D-03 / CF-15: Discovery/Guessing in Raid records exposure and raises mastery score up to
     * DISCOVERY_MASTERY_SCORE_CAP (40), NEVER promoting directly to MASTERED without Recall verification.
     */
    private void updateWordMastery(User user, VocabularyWord word, boolean found, boolean guessed) {
        if (user == null || word == null) return;
        LocalDateTime now = LocalDateTime.now();
        UserWordMastery mastery = userWordMasteryRepository.findByUserUserIdAndWordWordId(user.getUserId(), word.getWordId())
                .orElseGet(() -> {
                    UserWordMastery created = new UserWordMastery();
                    created.setUser(user);
                    created.setWord(word);
                    created.setTimesSeen(0);
                    created.setTimesFound(0);
                    created.setTimesGuessed(0);
                    created.setTimesReviewed(0);
                    created.setTimesAnsweredCorrect(0);
                    created.setMasteryScore(BigDecimal.ZERO);
                    created.setWeaknessScore(BigDecimal.ZERO);
                    created.setMasteryState("UNSEEN");
                    created.setIntervalDays(0);
                    created.setEaseFactor(new BigDecimal("2.50"));
                    created.setLapses(0);
                    created.setRecallStreak(0);
                    return created;
                });
        mastery.setTimesSeen(defaultIfNull(mastery.getTimesSeen(), 0) + 1);
        if (found) {
            mastery.setTimesFound(defaultIfNull(mastery.getTimesFound(), 0) + 1);
            mastery.setLastFoundAt(now);
        }
        if (guessed) {
            mastery.setTimesGuessed(defaultIfNull(mastery.getTimesGuessed(), 0) + 1);
        }
        mastery.setLastSeenAt(now);

        int existingScore = mastery.getMasteryScore() != null ? mastery.getMasteryScore().intValue() : 0;
        String currentState = mastery.getMasteryState() != null ? mastery.getMasteryState().toUpperCase(Locale.ROOT) : "UNSEEN";
        boolean alreadyRecallVerified = "MASTERED".equals(currentState) || "REVIEWED_CORRECT".equals(currentState);

        if (!alreadyRecallVerified) {
            int delta = (found ? 8 : 0) + (guessed ? 12 : 0);
            int cappedScore = Math.min(DISCOVERY_MASTERY_SCORE_CAP, existingScore + delta);
            mastery.setMasteryScore(BigDecimal.valueOf(Math.max(existingScore, cappedScore)));
            mastery.setMasteryState(guessed ? "GUESSED" : (found ? "FOUND" : "SEEN"));
            if (mastery.getNextReviewAt() == null) {
                mastery.setNextReviewAt(now);
            }
        }
        userWordMasteryRepository.save(mastery);
    }

    private UserStageProgress getOrCreateStageProgress(User user, Stage stage) {
        return userStageProgressRepository.findByUserUserIdAndStageStageId(user.getUserId(), stage.getStageId())
                .orElseGet(() -> {
                    UserStageProgress created = new UserStageProgress();
                    created.setUser(user);
                    created.setStage(stage);
                    created.setBestScore(0);
                    created.setClearCount(0);
                    created.setFailCount(0);
                    created.setStarsEarned(0);
                    created.setHighestCombo(0);
                    created.setTotalWordsFound(0);
                    created.setTotalCoreWordsGuessed(0);
                    return created;
                });
    }

    private void updateStageWordProgress(RaidSession raidSession, int wordsFoundDelta, int coreWordsGuessedDelta) {
        User user = raidSession.getGameSession().getUser();
        Stage stage = raidSession.getStage();
        UserStageProgress progress = getOrCreateStageProgress(user, stage);
        progress.setBestScore(Math.max(defaultIfNull(progress.getBestScore(), 0), defaultIfNull(raidSession.getTotalScore(), 0)));
        progress.setHighestCombo(Math.max(defaultIfNull(progress.getHighestCombo(), 0), defaultIfNull(raidSession.getComboCount(), 0)));
        progress.setTotalWordsFound(defaultIfNull(progress.getTotalWordsFound(), 0) + wordsFoundDelta);
        progress.setTotalCoreWordsGuessed(defaultIfNull(progress.getTotalCoreWordsGuessed(), 0) + coreWordsGuessedDelta);
        progress.setLastPlayedAt(LocalDateTime.now());
        userStageProgressRepository.save(progress);
    }

    private void updateStageProgressOnCompletion(RaidSession raidSession, boolean won) {
        User user = raidSession.getGameSession().getUser();
        Stage stage = raidSession.getStage();
        UserStageProgress progress = getOrCreateStageProgress(user, stage);
        progress.setBestScore(Math.max(defaultIfNull(progress.getBestScore(), 0), defaultIfNull(raidSession.getTotalScore(), 0)));
        progress.setHighestCombo(Math.max(defaultIfNull(progress.getHighestCombo(), 0), defaultIfNull(raidSession.getComboCount(), 0)));
        progress.setLastPlayedAt(LocalDateTime.now());

        // PRACTICE runs must NEVER increment Campaign clearCount or unlock Campaign stars/stages!
        if ("PRACTICE".equalsIgnoreCase(raidSession.getPlayMode())) {
            userStageProgressRepository.save(progress);
            return;
        }

        if (won) {
            progress.setClearCount(defaultIfNull(progress.getClearCount(), 0) + 1);
            progress.setLastResult(WON);
            int newStars = resolveStars(raidSession);
            progress.setStarsEarned(Math.max(defaultIfNull(progress.getStarsEarned(), 0), newStars));
            if (progress.getFirstClearedAt() == null) {
                progress.setFirstClearedAt(LocalDateTime.now());
            }
        } else {
            progress.setFailCount(defaultIfNull(progress.getFailCount(), 0) + 1);
            progress.setLastResult(LOST);
        }
        userStageProgressRepository.save(progress);
    }

    private int resolveStars(RaidSession raidSession) {
        int score = defaultIfNull(raidSession.getTotalScore(), 0);
        if (score >= 300) return 3;
        if (score >= 180) return 2;
        return 1;
    }

    private boolean pathFormsWord(List<WordPathTileDto> path, String normalizedWord) {
        if (path == null || path.isEmpty()) return false;
        StringBuilder sb = new StringBuilder();
        Set<String> seen = new HashSet<>();
        for (WordPathTileDto tile : path) {
            if (tile == null || tile.getRow() == null || tile.getCol() == null || blankToNull(tile.getValue()) == null) {
                return false;
            }
            if (tile.getRow() < 0 || tile.getCol() < 0) {
                return false;
            }
            String key = tile.getRow() + ":" + tile.getCol();
            if (!seen.add(key)) return false;
            sb.append(normalizeWord(tile.getValue()));
        }
        return sb.toString().equals(normalizedWord);
    }

    private boolean pathMatchesBoard(List<WordPathTileDto> path, List<List<String>> board) {
        if (path == null || path.isEmpty() || board == null || board.isEmpty()) {
            return false;
        }
        for (WordPathTileDto tile : path) {
            int r = tile.getRow();
            int c = tile.getCol();
            if (r < 0 || r >= board.size()) {
                return false;
            }
            List<String> row = board.get(r);
            if (row == null || c < 0 || c >= row.size()) {
                return false;
            }
            String cellLetter = normalizeWord(row.get(c));
            String tileLetter = normalizeWord(tile.getValue());
            if (cellLetter.isEmpty() || !cellLetter.equals(tileLetter)) {
                return false;
            }
        }
        return true;
    }

    private String resolveWordRejectionReason(boolean lengthValid, boolean pathValid, boolean boardValid, boolean alreadyUsed) {
        if (!lengthValid) return "Tu phai co do dai tu 3 den " + LexRaidBalanceConfig.MAX_WORD_LENGTH + " ky tu";
        if (!pathValid) return "Duong chon o chu khong hop le hoac bi trung o";
        if (!boardValid) return "O chu khong khop voi bang hien tai";
        if (alreadyUsed) return "Word da duoc dung trong tran nay";
        return "Tu khong co trong tu dien tieng Anh";
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> lookupWordMeaning(String rawWord) {
        String normalized = normalizeWord(rawWord);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("normalizedWord", normalized);
        if (normalized.isEmpty()) {
            out.put("valid", false);
            return out;
        }
        boolean valid = englishLexiconService.isValidEnglishWord(normalized);
        VocabularyWord found = null;
        boolean viaMorph = false;
        Optional<VocabularyWord> exact = vocabularyWordRepository.findFirstByNormalizedTextIgnoreCaseAndIsActiveTrue(normalized);
        if (exact != null && exact.isPresent()) {
            found = exact.get();
            valid = true;
        }
        EnglishLexiconService.MorphologyAnalysis morph = englishLexiconService.analyzeMorphology(
                normalized, found != null ? found.getPartOfSpeech() : null);
        if (found == null && morph.verified() && morph.rootCandidate() != null) {
            Optional<VocabularyWord> rootHit = vocabularyWordRepository.findFirstByNormalizedTextIgnoreCaseAndIsActiveTrue(morph.rootCandidate());
            if (rootHit != null && rootHit.isPresent()) {
                found = rootHit.get();
                viaMorph = true;
            }
        }
        out.put("valid", valid);
        out.put("formCode", morph.formCode());
        out.put("morphTag", morph.vietnameseTag());
        out.put("rootWord", morph.verified() ? morph.rootCandidate() : null);
        out.put("derived", morph.derived());
        out.put("verified", morph.verified());
        out.put("confidence", morph.confidence());
        if (found != null) {
            out.put("partOfSpeech", found.getPartOfSpeech());
            out.put("meaningVi", found.getMeaningVi());
            out.put("meaningEn", found.getMeaningEn());
            out.put("levelCefr", found.getLevelCefr());
            out.put("formattedMeaning", buildWordMeaningWithMorphology(found, morph, viaMorph));
        } else if (valid && morph.derived() && morph.vietnameseTag() != null && morph.rootCandidate() != null) {
            out.put("formattedMeaning", morph.vietnameseTag() + " của \"" + morph.rootCandidate().toLowerCase(Locale.ROOT) + "\"");
        }
        return out;
    }

    private String buildWordMeaningWithMorphology(
            VocabularyWord word,
            EnglishLexiconService.MorphologyAnalysis morph,
            boolean viaMorphRoot
    ) {
        if (word != null) {
            String baseMeaning = buildWordMeaning(word);
            if (viaMorphRoot && morph != null && morph.vietnameseTag() != null && morph.rootCandidate() != null) {
                return morph.vietnameseTag() + " của \"" + morph.rootCandidate().toLowerCase(Locale.ROOT) + "\" · " + baseMeaning;
            }
            if (morph != null && morph.vietnameseTag() != null && morph.derived() && !baseMeaning.contains(morph.vietnameseTag())) {
                return baseMeaning + " · " + morph.vietnameseTag();
            }
            return baseMeaning;
        }
        if (morph != null && morph.derived() && morph.vietnameseTag() != null && morph.rootCandidate() != null) {
            return morph.vietnameseTag() + " của \"" + morph.rootCandidate().toLowerCase(Locale.ROOT) + "\"";
        }
        return null;
    }

    private List<VocabularyWord> loadSampledSetVocabulary(Long vocabularySetId, Long userId, long seed, int maxCount) {
        if (vocabularySetId == null) {
            return List.of();
        }
        List<VocabularyWord> allActive = vocabularyWordRepository.findAllActiveByVocabularySetId(vocabularySetId);
        if (allActive == null || allActive.isEmpty()) {
            // Backward compatibility for mocked repositories in legacy unit tests
            allActive = vocabularyWordRepository.findTop40ByVocabularySetVocabularySetIdOrderByWordTextAsc(vocabularySetId);
        }
        if (allActive == null || allActive.isEmpty()) {
            return List.of();
        }
        Map<Long, UserWordMastery> masteryMap = new HashMap<>();
        if (userId != null && userWordMasteryRepository != null) {
            List<UserWordMastery> rows = userWordMasteryRepository.findByUserUserIdOrderByLastSeenAtDesc(userId);
            if (rows != null) {
                for (UserWordMastery m : rows) {
                    if (m.getWord() != null && m.getWord().getWordId() != null) {
                        masteryMap.put(m.getWord().getWordId(), m);
                    }
                }
            }
        }
        return combatEngine.sampleVocabulary(allActive, masteryMap, seed, maxCount);
    }

    private long computeSessionSeed(RaidSession raidSession, long salt) {
        long base = raidSession != null && raidSession.getSeed() != null
                ? raidSession.getSeed().hashCode()
                : (raidSession != null && raidSession.getRaidSessionId() != null ? raidSession.getRaidSessionId() : 1L);
        return base * 31L + salt;
    }

    private List<List<String>> saveInitialBoardSnapshot(RaidSession raidSession, Stage stage) {
        if (raidSession == null || raidSession.getRaidSessionId() == null || stage == null) {
            return List.of();
        }
        List<StageCoreWord> coreWords = stageCoreWordRepository.findByStageStageIdOrderByRevealOrderAsc(stage.getStageId());
        StageCoreWord activeCoreWord = resolveActiveCoreWord(coreWords, Set.of());
        VocabularySet set = stage.getVocabularySet();
        Long userId = raidSession.getGameSession() != null && raidSession.getGameSession().getUser() != null
                ? raidSession.getGameSession().getUser().getUserId()
                : null;
        List<VocabularyWord> vocab = loadSampledSetVocabulary(
                set != null ? set.getVocabularySetId() : null, userId, computeSessionSeed(raidSession, 0L), 40);
        List<List<String>> initialBoard = buildBoard(stage, vocab, activeCoreWord, computeSessionSeed(raidSession, 0L));

        LexRaidSessionSyncRequest initSync = new LexRaidSessionSyncRequest();
        initSync.setBoardJson(combatEngine.encodeBoard(initialBoard));
        initSync.setCurrentRound(1);
        saveSnapshotIfPresent(raidSession, initSync, "INITIAL");
        return initialBoard;
    }

    private List<List<String>> resolveAuthoritativeBoard(
            RaidSession raidSession,
            Stage stage,
            List<VocabularyWord> vocabulary,
            StageCoreWord activeCoreWord
    ) {
        if (raidSession != null && raidSession.getRaidSessionId() != null) {
            Optional<BoardSnapshot> latestSnapshot = boardSnapshotRepository
                    .findTopByRaidSessionRaidSessionIdOrderBySnapshotNoDesc(raidSession.getRaidSessionId());
            if (latestSnapshot.isPresent()) {
                List<List<String>> parsed = combatEngine.parseBoard(latestSnapshot.get().getBoardJson());
                if (!parsed.isEmpty()) {
                    return parsed;
                }
            }
        }
        return buildBoard(stage, vocabulary, activeCoreWord);
    }

    private StageCoreWord resolveActiveCoreWord(List<StageCoreWord> coreWords, Set<Long> solvedIds) {
        if (coreWords == null || coreWords.isEmpty()) {
            return null;
        }
        for (StageCoreWord coreWord : coreWords) {
            if (coreWord != null && coreWord.getStageCoreWordId() != null && !solvedIds.contains(coreWord.getStageCoreWordId())) {
                return coreWord;
            }
        }
        return null;
    }

    private int resolveActiveCoreIndex(List<StageCoreWord> coreWords, StageCoreWord activeCoreWord) {
        if (coreWords == null || coreWords.isEmpty()) {
            return 0;
        }
        if (activeCoreWord == null || activeCoreWord.getStageCoreWordId() == null) {
            return Math.max(0, coreWords.size() - 1);
        }
        for (int i = 0; i < coreWords.size(); i++) {
            StageCoreWord entry = coreWords.get(i);
            if (entry != null && Objects.equals(entry.getStageCoreWordId(), activeCoreWord.getStageCoreWordId())) {
                return i;
            }
        }
        return 0;
    }

    private int computeHintRevealCount(RaidSession raidSession) {
        int topicSolved = raidSession != null ? defaultIfNull(raidSession.getTopicWordsSolved(), 0) : 0;
        return topicSolved / 3; // Reveal 1 progressive letter every 3 solved topic words (capped at len - 2)
    }

    private List<LexRaidCoreWordDto> toCoreWordDtos(List<StageCoreWord> coreWords, Set<Long> solvedIds, int hintRevealCount) {
        if (coreWords == null || coreWords.isEmpty()) {
            return List.of();
        }
        return coreWords.stream().map(entry -> {
            boolean solved = entry.getStageCoreWordId() != null && solvedIds.contains(entry.getStageCoreWordId());
            String rawWord = entry.getWord() != null ? entry.getWord().getWordText() : null;
            int len = rawWord != null ? normalizeWord(rawWord).length() : 0;
            String masked = solved
                    ? (rawWord != null ? normalizeWord(rawWord) : null)
                    : (rawWord != null ? combatEngine.maskCoreWord(rawWord, hintRevealCount) : null);
            return LexRaidCoreWordDto.builder()
                    .stageCoreWordId(entry.getStageCoreWordId())
                    .revealOrder(entry.getRevealOrder())
                    // D-04A / CF-01: Plaintext coreWord only populated once solved
                    .coreWord(solved ? rawWord : null)
                    .wordLength(len > 0 ? len : null)
                    .maskedPattern(masked)
                    .clueText(resolveClueText(entry))
                    .solved(solved)
                    .build();
        }).toList();
    }

    private String resolveClueText(StageCoreWord coreWord) {
        return coreWord != null && blankToNull(coreWord.getClueTextOverride()) != null
                ? coreWord.getClueTextOverride()
                : buildFallbackClue(coreWord);
    }

    private RaidSession findSession(Long raidSessionId) {
        return raidSessionRepository.findById(raidSessionId)
                .orElseThrow(() -> new IllegalArgumentException("Khong tim thay raid session voi id = " + raidSessionId));
    }

    private int resolveDurationSec(LocalDateTime startedAt, Integer incomingDuration) {
        if (incomingDuration != null && incomingDuration >= 0) return incomingDuration;
        if (startedAt == null) return 0;
        return (int) Math.max(0, Duration.between(startedAt, LocalDateTime.now()).getSeconds());
    }

    private Stage getStageOrThrow(Long stageId) {
        return stageRepository.findById(stageId)
                .orElseThrow(() -> new IllegalArgumentException("Khong tim thay stage voi id = " + stageId));
    }

    private StageCardDto toStageCardDto(Stage stage) {
        Boss boss = stage.getBoss();
        if (boss == null) {
            List<Boss> allBosses = bossRepository.findAll();
            if (allBosses != null && !allBosses.isEmpty()) {
                boss = allBosses.get(0);
            }
        }
        return StageCardDto.builder()
                .stageId(stage.getStageId())
                .code(stage.getCode())
                .chapterNo(stage.getChapterNo())
                .stageNo(stage.getStageNo())
                .name(stage.getName())
                .difficulty(stage.getDifficulty())
                .boardRows(stage.getBoardRows())
                .boardCols(stage.getBoardCols())
                .turnLimit(stage.getTurnLimit())
                .timePerRoundSec(stage.getTimePerRoundSec())
                .description(stage.getDescription())
                .boss(boss == null ? null : BossSummaryDto.builder()
                        .bossId(boss.getBossId())
                        .code(boss.getCode())
                        .name(boss.getName())
                        .avatarUrl(boss.getAvatarUrl())
                        .baseHp(boss.getBaseHp())
                        .baseShield(boss.getBaseShield())
                        .rageThreshold(boss.getRageThreshold())
                        .elementType(boss.getElementType())
                        .build())
                .build();
    }

    private VocabularyWordDto toVocabularyWordDto(VocabularyWord word) {
        String pos = standardizePos(word.getPartOfSpeech());
        boolean eligible = isBoardEligible(word.getWordText());
        String topicCode = (word.getVocabularySet() != null && word.getVocabularySet().getTopic() != null)
                ? word.getVocabularySet().getTopic().getCode()
                : "GENERAL";
        String tier = mapTier(word.getVocabularySet() != null ? word.getVocabularySet().getDifficulty() : null);

        return VocabularyWordDto.builder()
                .wordId(word.getWordId())
                .wordText(word.getWordText())
                .normalizedText(word.getNormalizedText())
                .partOfSpeech(pos)
                .meaningVi(word.getMeaningVi())
                .meaningEn(word.getMeaningEn() != null && !word.getMeaningEn().isBlank() ? word.getMeaningEn() : null)
                .levelCefr(word.getLevelCefr())
                .itDomain(topicCode)
                .itTier(tier)
                .boardEligible(eligible)
                .build();
    }

    private boolean isEnglishLexiconWord(VocabularyWord word) {
        if (word == null || word.getWordText() == null) return false;
        String text = word.getWordText().trim();
        return text.matches("^[A-Za-z\\s\\-]+$");
    }

    private boolean isBoardEligible(String wordText) {
        if (wordText == null) return false;
        String trimmed = wordText.trim();
        if (trimmed.length() < 3 || trimmed.length() > 10) return false;
        return trimmed.matches("^[A-Za-z]+$");
    }

    private char getRandomEnglishLetter(Random random) {
        return ENGLISH_LETTER_POOL.charAt(random.nextInt(ENGLISH_LETTER_POOL.length()));
    }

    private String standardizePos(String rawPos) {
        if (rawPos == null || rawPos.isBlank()) return "noun";
        String cleaned = rawPos.trim().toLowerCase(Locale.ROOT);
        return switch (cleaned) {
            case "n.", "n", "noun" -> "noun";
            case "v.", "v", "verb" -> "verb";
            case "adj.", "adj", "adjective" -> "adjective";
            case "adv.", "adv", "adverb" -> "adverb";
            case "prep.", "prep", "preposition" -> "preposition";
            case "conj.", "conj", "conjunction" -> "conjunction";
            case "phr.", "phrase", "idiom" -> "phrase";
            default -> cleaned;
        };
    }

    private String mapTier(String difficulty) {
        if (difficulty == null) return "Foundation";
        return switch (difficulty.trim().toUpperCase(Locale.ROOT)) {
            case "EXPERT", "SPECIALIST" -> "Specialist";
            case "HARD", "ADVANCED" -> "Advanced";
            case "MEDIUM", "INTERMEDIATE", "PRACTITIONER" -> "Practitioner";
            default -> "Foundation";
        };
    }

    private String buildFallbackClue(StageCoreWord coreWord) {
        if (coreWord == null || coreWord.getWord() == null) {
            return "Hay tao topic words de lo dan core word cua man choi.";
        }
        VocabularyWord word = coreWord.getWord();
        String pos = word.getPartOfSpeech() != null ? word.getPartOfSpeech() : "Word";
        String meaning = word.getMeaningVi() != null ? word.getMeaningVi() : word.getMeaningEn();
        return pos + " - " + (meaning != null ? meaning : "Mo them clue bang cach tao tu dung chu de.");
    }

    private List<List<String>> buildBoard(Stage stage, List<VocabularyWord> vocabulary, StageCoreWord coreWord) {
        return buildBoard(stage, vocabulary, coreWord, 0L);
    }

    private List<List<String>> buildBoard(Stage stage, List<VocabularyWord> vocabulary, StageCoreWord coreWord, long seedSalt) {
        int rows = stage.getBoardRows() != null ? stage.getBoardRows() : 5;
        int cols = stage.getBoardCols() != null ? stage.getBoardCols() : 7;
        int totalCells = rows * cols;

        // Genuine random letter generation (duplicates freely allowed) with high English connectability
        Random random = ThreadLocalRandom.current();

        List<List<String>> board = new ArrayList<>();
        for (int r = 0; r < rows; r++) {
            List<String> row = new ArrayList<>();
            for (int c = 0; c < cols; c++) {
                row.add(String.valueOf(getRandomEnglishLetter(random)));
            }
            board.add(row);
        }

        List<String> guaranteedLetters = new ArrayList<>();
        String normalizedCore = "";
        if (coreWord != null && coreWord.getWord() != null) {
            normalizedCore = normalizeWord(coreWord.getWord().getWordText());
        }

        if (!normalizedCore.isBlank()) {
            for (char ch : normalizedCore.toCharArray()) {
                guaranteedLetters.add(String.valueOf(ch));
            }
        }

        // D-06 / CF-20: vocabulary is already randomly/weakness-sampled across the entire active set
        if (vocabulary != null && !vocabulary.isEmpty()) {
            int bonusAdded = 0;
            for (VocabularyWord vWord : vocabulary) {
                if (bonusAdded >= 3) break;
                if (vWord == null || vWord.getWordText() == null) continue;
                String normV = normalizeWord(vWord.getWordText());
                if (normV.length() >= 3 && normV.length() <= 9 && !normV.equals(normalizedCore)) {
                    if (guaranteedLetters.size() + normV.length() <= totalCells - 6) {
                        for (char ch : normV.toCharArray()) {
                            guaranteedLetters.add(String.valueOf(ch));
                        }
                        bonusAdded++;
                    }
                }
            }
        }

        if (guaranteedLetters.isEmpty()) {
            return board;
        }

        List<int[]> allCells = new ArrayList<>(totalCells);
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                allCells.add(new int[]{r, c});
            }
        }
        Collections.shuffle(allCells, random);

        int placeCount = Math.min(guaranteedLetters.size(), allCells.size());
        for (int i = 0; i < placeCount; i++) {
            int[] cell = allCells.get(i);
            board.get(cell[0]).set(cell[1], guaranteedLetters.get(i));
        }

        return board;
    }

    /**
     * Replaces ONLY the consumed tile coordinates with brand-new random English letters
     * while preserving all untouched tiles in place (allowing duplicate letters freely).
     */
    private List<List<String>> replaceUsedTiles(
            List<List<String>> currentBoard,
            List<WordPathTileDto> usedPath,
            StageCoreWord activeCoreWord
    ) {
        if (currentBoard == null || currentBoard.isEmpty() || usedPath == null || usedPath.isEmpty()) {
            return currentBoard;
        }
        Random random = ThreadLocalRandom.current();
        List<List<String>> next = new ArrayList<>(currentBoard.size());
        for (List<String> row : currentBoard) {
            next.add(new ArrayList<>(row));
        }

        List<int[]> replacedSlots = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        for (WordPathTileDto tile : usedPath) {
            if (tile == null || tile.getRow() == null || tile.getCol() == null) continue;
            int r = tile.getRow();
            int c = tile.getCol();
            if (r < 0 || r >= next.size() || c < 0 || c >= next.get(r).size()) continue;
            String key = r + ":" + c;
            if (!seen.add(key)) continue;

            String prev = next.get(r).get(c);
            String candidate = String.valueOf(getRandomEnglishLetter(random));
            for (int tries = 0; tries < 4 && candidate.equalsIgnoreCase(prev); tries++) {
                candidate = String.valueOf(getRandomEnglishLetter(random));
            }
            next.get(r).set(c, candidate);
            replacedSlots.add(new int[]{r, c});
        }

        // Gently keep active Core Word formable by injecting missing letters into replaced slots if needed
        if (activeCoreWord != null && activeCoreWord.getWord() != null && !replacedSlots.isEmpty()) {
            String core = normalizeWord(activeCoreWord.getWord().getWordText());
            if (!core.isBlank()) {
                Map<Character, Integer> freq = new HashMap<>();
                for (List<String> row : next) {
                    for (String cell : row) {
                        String norm = normalizeWord(cell);
                        if (!norm.isEmpty()) {
                            char ch = norm.charAt(0);
                            freq.put(ch, freq.getOrDefault(ch, 0) + 1);
                        }
                    }
                }
                List<Character> missing = new ArrayList<>();
                Map<Character, Integer> need = new HashMap<>();
                for (char ch : core.toCharArray()) {
                    need.put(ch, need.getOrDefault(ch, 0) + 1);
                }
                for (Map.Entry<Character, Integer> e : need.entrySet()) {
                    int diff = e.getValue() - freq.getOrDefault(e.getKey(), 0);
                    for (int i = 0; i < diff; i++) {
                        missing.add(e.getKey());
                    }
                }
                if (!missing.isEmpty()) {
                    Collections.shuffle(replacedSlots, random);
                    int fill = Math.min(missing.size(), replacedSlots.size());
                    for (int i = 0; i < fill; i++) {
                        int[] pos = replacedSlots.get(i);
                        next.get(pos[0]).set(pos[1], String.valueOf(missing.get(i)));
                    }
                }
            }
        }
        return next;
    }

    private LexRaidSessionDto toSessionDto(RaidSession raidSession) {
        return toSessionDto(raidSession, List.of());
    }

    private LexRaidSessionDto toSessionDto(RaidSession raidSession, List<String> grantedMilestones) {
        return toSessionDto(raidSession, grantedMilestones, null);
    }

    private LexRaidSessionDto toSessionDto(RaidSession raidSession, List<String> grantedMilestones, List<List<String>> explicitBoard) {
        if (raidSession == null) {
            return null;
        }
        GameSession gameSession = raidSession.getGameSession();
        User user = gameSession != null ? gameSession.getUser() : null;
        Integer stars = null;
        if (user != null && raidSession.getStage() != null) {
            stars = userStageProgressRepository.findByUserUserIdAndStageStageId(user.getUserId(), raidSession.getStage().getStageId())
                    .map(UserStageProgress::getStarsEarned)
                    .orElse(null);
        }

        Boolean levelUpOccurred = null;
        Integer levelsGained = null;
        if (user != null && gameSession != null && gameSession.getXpEarned() != null && gameSession.getXpEarned() > 0) {
            int prevXp = Math.max(0, defaultIfNull(user.getXpTotal(), 0) - gameSession.getXpEarned());
            int prevLevel = rpgProgressionService.calculateLevel(prevXp);
            int curLevel = defaultIfNull(user.getLevelCurrent(), 1);
            levelUpOccurred = curLevel > prevLevel;
            levelsGained = Math.max(0, curLevel - prevLevel);
        }

        List<LexRaidEncounterWaveDto> roster = combatEngine.parseRoster(raidSession.getEncounterRosterJson());
        LexRaidEncounterWaveDto currentEnemy = resolveCurrentEnemy(raidSession);
        int maxTurns = combatEngine.resolveMaxTurns(raidSession.getStage(), raidSession.getPlayMode());
        boolean closed = isSessionClosed(raidSession);

        List<List<String>> resolvedBoard = (explicitBoard != null && !explicitBoard.isEmpty()) ? explicitBoard : null;
        if (resolvedBoard == null && raidSession.getRaidSessionId() != null && boardSnapshotRepository != null) {
            Optional<BoardSnapshot> latestSnapshot = boardSnapshotRepository
                    .findTopByRaidSessionRaidSessionIdOrderBySnapshotNoDesc(raidSession.getRaidSessionId());
            if (latestSnapshot != null && latestSnapshot.isPresent()) {
                List<List<String>> parsed = combatEngine.parseBoard(latestSnapshot.get().getBoardJson());
                if (!parsed.isEmpty()) {
                    resolvedBoard = parsed;
                }
            }
        }

        boolean wardenActive = isCompilerWardenActive(currentEnemy);
        String mechanicCode = null;
        String mechanicName = null;
        String mechanicState = null;
        String mechanicHint = null;
        if (wardenActive) {
            Map<String, Integer> statusMap = combatEngine.parseIntMap(raidSession.getBossStatusesJson());
            boolean shattered = statusMap.getOrDefault("carapace_shattered", 0) > 0;
            mechanicCode = "ROTE_CARAPACE";
            mechanicName = "Rote Carapace (Giáp Rập Khuôn)";
            mechanicState = shattered ? "SHATTERED" : "ARMORED";
            mechanicHint = shattered
                    ? "GIÁP ĐÃ VỠ! Boss chịu +35% sát thương trong lượt này!"
                    : "Kháng 40% từ ngắn <=4 chữ · Dùng từ biến thể đã xác minh hoặc từ Chủ đề để PHÁ GIÁP!";
        }

        return LexRaidSessionDto.builder()
                .raidSessionId(raidSession.getRaidSessionId())
                .gameSessionId(gameSession != null ? gameSession.getGameSessionId() : null)
                .stageId(raidSession.getStage() != null ? raidSession.getStage().getStageId() : null)
                .userId(user != null ? user.getUserId() : null)
                .status(raidSession.getStatus())
                .resultCode(gameSession != null ? gameSession.getResultCode() : null)
                .currentRound(raidSession.getCurrentRound())
                .maxTurns(maxTurns)
                .remainingTurns(combatEngine.computeRemainingTurns(raidSession, maxTurns, closed))
                .bossHpRemaining(raidSession.getBossHpRemaining())
                .bossShieldRemaining(raidSession.getBossShieldRemaining())
                .rageValue(raidSession.getRageValue())
                .comboCount(raidSession.getComboCount())
                .manaValue(raidSession.getManaValue())
                .totalScore(raidSession.getTotalScore())
                .clueProgressJson(raidSession.getClueProgressJson())
                .xpEarned(gameSession != null ? gameSession.getXpEarned() : null)
                .coinsEarned(gameSession != null ? gameSession.getCoinsEarned() : null)
                .userLevelCurrent(user != null ? user.getLevelCurrent() : null)
                .userXpTotal(user != null ? user.getXpTotal() : null)
                .userCoins(user != null ? user.getCoins() : null)
                .levelUpOccurred(levelUpOccurred)
                .levelsGained(levelsGained)
                .starsEarned(stars)
                .playerHp(defaultIfNull(raidSession.getPlayerHp(), 112))
                .playerMaxHp(defaultIfNull(raidSession.getPlayerMaxHp(), 112))
                .waveIndex(defaultIfNull(raidSession.getWaveIndex(), 1))
                .totalWaves(defaultIfNull(raidSession.getTotalWaves(), 1))
                .playMode(blankToNull(raidSession.getPlayMode()) != null ? raidSession.getPlayMode() : "CAMPAIGN")
                .heroCode(blankToNull(raidSession.getHeroCode()) != null ? raidSession.getHeroCode() : "warrior")
                .currentEnemyCode(currentEnemy != null ? currentEnemy.getEnemyCode() : null)
                .currentEnemyName(currentEnemy != null ? currentEnemy.getEnemyName() : null)
                .encounterRoster(roster)
                .grantedMilestones(grantedMilestones != null ? grantedMilestones : List.of())
                .board(resolvedBoard)
                .bossMechanicCode(mechanicCode)
                .bossMechanicName(mechanicName)
                .bossMechanicState(mechanicState)
                .bossMechanicHint(mechanicHint)
                .build();
    }

    private boolean isCompilerWardenActive(LexRaidEncounterWaveDto enemy) {
        return enemy != null && "BOSS_COMPILER_WARDEN".equalsIgnoreCase(enemy.getEnemyCode());
    }

    private RaidSession findSessionForUpdate(Long raidSessionId) {
        return raidSessionRepository.findByIdForUpdate(raidSessionId)
                .or(() -> raidSessionRepository.findById(raidSessionId))
                .orElseThrow(() -> new IllegalArgumentException("Khong tim thay raid session voi id = " + raidSessionId));
    }

    private void ensureCombatFieldsInitialized(RaidSession raidSession) {
        if (raidSession == null) return;
        if (raidSession.getWaveIndex() == null) raidSession.setWaveIndex(1);
        if (raidSession.getTotalWaves() == null) raidSession.setTotalWaves(1);
        if (blankToNull(raidSession.getPlayMode()) == null) raidSession.setPlayMode("CAMPAIGN");
        if (blankToNull(raidSession.getHeroCode()) == null) raidSession.setHeroCode("warrior");
        if (raidSession.getPlayerMaxHp() == null) raidSession.setPlayerMaxHp(112);
        if (raidSession.getPlayerHp() == null) raidSession.setPlayerHp(raidSession.getPlayerMaxHp());
        if (raidSession.getZeroManaCastsTurn() == null) raidSession.setZeroManaCastsTurn(0);
        if (raidSession.getTopicWordsSolved() == null) raidSession.setTopicWordsSolved(0);
    }

    private boolean resolveWaveAdvanceOrWin(
            RaidSession raidSession,
            List<StageCoreWord> coreWords,
            Set<Long> solvedIds,
            StageCoreWord fallbackUnSolvedCore
    ) {
        if (defaultIfNull(raidSession.getBossHpRemaining(), 0) > 0) {
            return false;
        }
        int waveIdx = defaultIfNull(raidSession.getWaveIndex(), 1);
        int totalWaves = defaultIfNull(raidSession.getTotalWaves(), 1);
        List<LexRaidEncounterWaveDto> roster = combatEngine.parseRoster(raidSession.getEncounterRosterJson());

        if (waveIdx < totalWaves) {
            int nextIdx = waveIdx + 1;
            raidSession.setWaveIndex(nextIdx);
            raidSession.setBossPhaseNo(1);
            raidSession.setBossStatusesJson("{}");
            LexRaidEncounterWaveDto nextEnemy = nextIdx - 1 < roster.size() ? roster.get(nextIdx - 1) : null;
            if (nextEnemy != null) {
                raidSession.setBossHpRemaining(nextEnemy.getMaxHp());
                raidSession.setBossShieldRemaining(nextEnemy.getShield());
            } else if (raidSession.getStage() != null && raidSession.getStage().getBoss() != null) {
                raidSession.setBossHpRemaining(raidSession.getStage().getBoss().getBaseHp());
                raidSession.setBossShieldRemaining(raidSession.getStage().getBoss().getBaseShield());
            }
            return false;
        }

        // Legacy 1-wave CoreWord sequence compatibility when encounterRosterJson is absent
        if (roster.isEmpty() && !coreWords.isEmpty()) {
            StageCoreWord nextWordCheck = resolveActiveCoreWord(coreWords, solvedIds);
            if (nextWordCheck != null && raidSession.getStage() != null && raidSession.getStage().getBoss() != null) {
                raidSession.setBossHpRemaining(raidSession.getStage().getBoss().getBaseHp());
                raidSession.setBossShieldRemaining(raidSession.getStage().getBoss().getBaseShield());
                if (fallbackUnSolvedCore != null) {
                    solvedIds.add(fallbackUnSolvedCore.getStageCoreWordId());
                    raidSession.setClueProgressJson(combatEngine.encodeSolvedCoreWordIds(solvedIds));
                }
                return false;
            }
        }

        raidSession.setStatus(WON);
        raidSession.setEndedAt(LocalDateTime.now());
        return true;
    }

    private List<LexRaidEncounterWaveDto> buildEncounterRoster(Stage stage, Boss boss) {
        int baseHp = boss != null && boss.getBaseHp() != null ? Math.max(40, boss.getBaseHp()) : 100;
        int baseShield = boss != null && boss.getBaseShield() != null ? Math.max(0, boss.getBaseShield()) : 20;
        String bossCode = boss != null && blankToNull(boss.getCode()) != null ? boss.getCode() : "BOSS_GUARDIAN";
        String bossName = boss != null && blankToNull(boss.getName()) != null ? boss.getName() : "Stage Guardian";
        return List.of(
                LexRaidEncounterWaveDto.builder().waveIndex(1).enemyCode("WAVE_SCOUT").enemyName("Vanguard Scout").boss(false)
                        .maxHp(Math.max(24, (int) Math.round(baseHp * 0.28))).shield(0).build(),
                LexRaidEncounterWaveDto.builder().waveIndex(2).enemyCode("WAVE_ACOLYTE").enemyName("Rune Acolyte").boss(false)
                        .maxHp(Math.max(32, (int) Math.round(baseHp * 0.36))).shield((int) Math.round(baseShield * 0.25)).build(),
                LexRaidEncounterWaveDto.builder().waveIndex(3).enemyCode("WAVE_WARDEN").enemyName("Iron Warden").boss(false)
                        .maxHp(Math.max(42, (int) Math.round(baseHp * 0.45))).shield((int) Math.round(baseShield * 0.45)).build(),
                LexRaidEncounterWaveDto.builder().waveIndex(4).enemyCode("WAVE_ELITE").enemyName("Shadow Captain").boss(false)
                        .maxHp(Math.max(52, (int) Math.round(baseHp * 0.56))).shield((int) Math.round(baseShield * 0.65)).build(),
                LexRaidEncounterWaveDto.builder().waveIndex(5).enemyCode(bossCode).enemyName(bossName).boss(true)
                        .maxHp(baseHp).shield(baseShield).build()
        );
    }

    private LexRaidEncounterWaveDto resolveCurrentEnemy(RaidSession raidSession) {
        List<LexRaidEncounterWaveDto> roster = combatEngine.parseRoster(raidSession.getEncounterRosterJson());
        int idx = Math.max(1, defaultIfNull(raidSession.getWaveIndex(), 1)) - 1;
        if (idx < roster.size()) {
            return roster.get(idx);
        }
        Stage st = raidSession.getStage();
        if (st != null && st.getBoss() != null) {
            return LexRaidEncounterWaveDto.builder()
                    .waveIndex(defaultIfNull(raidSession.getWaveIndex(), 1))
                    .enemyCode(st.getBoss().getCode())
                    .enemyName(st.getBoss().getName())
                    .boss(true)
                    .maxHp(defaultIfNull(st.getBoss().getBaseHp(), 100))
                    .shield(defaultIfNull(st.getBoss().getBaseShield(), 0))
                    .build();
        }
        return null;
    }

    private static Map<String, Integer> tickCooldowns(Map<String, Integer> map) {
        map.entrySet().removeIf(e -> {
            int next = e.getValue() - 1;
            if (next <= 0) return true;
            e.setValue(next);
            return false;
        });
        return map;
    }

    private Integer defaultIfNull(Integer incoming, Integer fallback) {
        return incoming != null ? incoming : fallback;
    }

    private String requireActionId(String rawActionId, String actionLabel) {
        String trimmed = blankToNull(rawActionId);
        if (trimmed == null) {
            throw new IllegalArgumentException("Thieu actionId hop le khi " + actionLabel + ".");
        }
        if (trimmed.length() > 80) {
            throw new IllegalArgumentException("actionId toi da 80 ky tu.");
        }
        return trimmed;
    }

    private String validateOptionalActionId(String rawActionId) {
        if (rawActionId == null) {
            return null;
        }
        String trimmed = rawActionId.trim();
        if (trimmed.isEmpty()) {
            throw new IllegalArgumentException("actionId khong duoc de trong khi duoc truyen len.");
        }
        if (trimmed.length() > 80) {
            throw new IllegalArgumentException("actionId toi da 80 ky tu.");
        }
        return trimmed;
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private String normalizeWord(String value) {
        return LexRaidCombatEngine.normalizeWord(value);
    }

    private String buildWordMeaning(VocabularyWord word) {
        if (word == null) return "";
        String meaning = blankToNull(word.getMeaningVi()) != null ? word.getMeaningVi() : word.getMeaningEn();
        return word.getWordText() + (meaning != null ? " = " + meaning : "");
    }
}
