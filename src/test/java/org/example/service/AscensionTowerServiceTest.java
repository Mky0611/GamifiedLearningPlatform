package org.example.service;

import org.example.config.LexRaidBalanceConfig;
import org.example.config.RpgCatalogRegistry;
import org.example.dto.*;
import org.example.entity.*;
import org.example.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AscensionTowerServiceTest {

    @Mock private AscensionTowerRunRepository towerRunRepository;
    @Mock private AscensionFloorLogRepository floorLogRepository;
    @Mock private UserRepository userRepository;

    // LexRaid mocks for ascendUltimate verification
    @Mock private StageRepository stageRepository;
    @Mock private StageObjectiveRepository stageObjectiveRepository;
    @Mock private StageCoreWordRepository stageCoreWordRepository;
    @Mock private VocabularyWordRepository vocabularyWordRepository;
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
    @Mock private SkillCastEventRepository skillCastEventRepository;

    private AscensionTowerServiceImpl towerService;
    private LexRaidServiceImpl raidService;

    @BeforeEach
    void setUp() {
        towerService = new AscensionTowerServiceImpl(towerRunRepository, floorLogRepository, userRepository);
        raidService = new LexRaidServiceImpl(
                stageRepository, stageObjectiveRepository, stageCoreWordRepository, vocabularyWordRepository,
                userRepository, gameModeRepository, gameSessionRepository, raidSessionRepository,
                boardSnapshotRepository, wordSubmitEventRepository, coreWordGuessEventRepository,
                userWordMasteryRepository, userStageProgressRepository, bossRepository,
                rpgProgressionService, new EnglishLexiconService(), new LexRaidBalanceConfig(),
                new RpgCatalogRegistry(), null, null, null, skillCastEventRepository, null
        );
        raidService.setAscensionTowerRunRepository(towerRunRepository);
    }

    @Test
    void startRunCreatesFloor1WithA2B1TierAndOfferedBlessings() {
        User user = new User();
        user.setUserId(42L);
        when(towerRunRepository.findFirstByUserUserIdAndStatusOrderByTowerRunIdDesc(42L, "ACTIVE"))
                .thenReturn(Optional.empty());
        when(towerRunRepository.findMaxHighestFloorByUserId(42L)).thenReturn(Optional.empty());
        when(userRepository.findById(42L)).thenReturn(Optional.of(user));
        when(towerRunRepository.save(any(AscensionTowerRun.class))).thenAnswer(inv -> {
            AscensionTowerRun r = inv.getArgument(0);
            r.setTowerRunId(100L);
            return r;
        });

        AscensionTowerStateDto dto = towerService.startOrResumeRun(42L, "warrior");
        assertEquals(100L, dto.getRunId());
        assertEquals(1, dto.getCurrentFloor());
        assertEquals(50, dto.getMaxFloors());
        assertEquals("A2-B1", dto.getCefrTier());
        assertEquals("ACTIVE", dto.getStatus());
        assertEquals(3, dto.getOfferedBlessings().size());
    }

    @Test
    void chooseBlessingRejectsForgedCodeAndEnforcesOwnership() {
        AscensionTowerBlessingRequest badCode = new AscensionTowerBlessingRequest();
        badCode.setRunId(100L);
        badCode.setBlessingCode("HACK_INFINITE_DMG");
        assertThrows(IllegalArgumentException.class, () -> towerService.chooseBlessingAndAdvance(42L, badCode));

        User owner = new User();
        owner.setUserId(42L);
        AscensionTowerRun run = new AscensionTowerRun();
        run.setTowerRunId(100L);
        run.setUser(owner);
        run.setCurrentFloor(1);
        run.setStatus("ACTIVE");
        when(towerRunRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(run));

        AscensionTowerBlessingRequest stolenReq = new AscensionTowerBlessingRequest();
        stolenReq.setRunId(100L);
        stolenReq.setBlessingCode("MORPHOLOGY_SURGE");
        assertThrows(SecurityException.class, () -> towerService.chooseBlessingAndAdvance(99L, stolenReq));
    }

    @Test
    void chooseBlessingAdvancesFloorIdempotentlyAndCompletesAtFloor50() {
        User owner = new User();
        owner.setUserId(42L);
        AscensionTowerRun run = new AscensionTowerRun();
        run.setTowerRunId(100L);
        run.setUser(owner);
        run.setCurrentFloor(1);
        run.setHighestFloor(1);
        run.setAscensionGauge(40);
        run.setActiveBlessingsJson("[]");
        run.setStatus("ACTIVE");

        when(towerRunRepository.findByIdForUpdate(100L)).thenReturn(Optional.of(run));
        when(towerRunRepository.findMaxHighestFloorByUserId(42L)).thenReturn(Optional.of(1));
        when(floorLogRepository.findByTowerRunTowerRunIdAndFloorNo(100L, 1)).thenReturn(Optional.empty());
        when(towerRunRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        AscensionTowerBlessingRequest req = new AscensionTowerBlessingRequest();
        req.setRunId(100L);
        req.setBlessingCode("PALADIN_BLESSING");
        AscensionTowerStateDto after1 = towerService.chooseBlessingAndAdvance(42L, req);

        assertEquals(2, after1.getCurrentFloor());
        assertEquals(2, after1.getHighestFloor());
        assertEquals(65, after1.getAscensionGauge());
        assertTrue(after1.getActiveBlessings().contains("PALADIN_BLESSING"));
        verify(floorLogRepository, times(1)).save(any(AscensionFloorLog.class));

        // Simulate Floor 50 clearance
        run.setCurrentFloor(50);
        run.setHighestFloor(50);
        when(floorLogRepository.findByTowerRunTowerRunIdAndFloorNo(100L, 50)).thenReturn(Optional.empty());
        AscensionTowerBlessingRequest req50 = new AscensionTowerBlessingRequest();
        req50.setRunId(100L);
        req50.setBlessingCode("GOLDEN_HARVEST");
        AscensionTowerStateDto after50 = towerService.chooseBlessingAndAdvance(42L, req50);
        assertEquals("COMPLETED", after50.getStatus());
        assertEquals("C1-C2", after50.getCefrTier());
    }

    @Test
    void ascendUltimateShattersShieldGrantsAscendedTurnsAndReplaysIdempotently() {
        User user = new User();
        user.setUserId(42L);
        GameSession gs = new GameSession();
        gs.setUser(user);
        gs.setStatus("IN_PROGRESS");

        Stage stage = new Stage();
        stage.setStageId(1L);
        stage.setBoardRows(5);
        stage.setBoardCols(7);
        stage.setTurnLimit(10);

        RaidSession rs = new RaidSession();
        rs.setRaidSessionId(555L);
        rs.setGameSession(gs);
        rs.setStage(stage);
        rs.setStatus("IN_PROGRESS");
        rs.setHeroCode("warrior");
        rs.setWaveIndex(1);
        rs.setTotalWaves(3);
        rs.setCurrentRound(2);
        rs.setComboCount(3);
        rs.setBossHpRemaining(250);
        rs.setBossShieldRemaining(35);
        rs.setPlayerHp(112);
        rs.setPlayerMaxHp(112);
        rs.setTotalScore(100);
        rs.setBossStatusesJson("{\"ascension_gauge\":100}");

        when(raidSessionRepository.findByIdForUpdate(555L)).thenReturn(Optional.of(rs));
        when(stageCoreWordRepository.findByStageStageIdOrderByRevealOrderAsc(1L)).thenReturn(List.of());
        when(raidSessionRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        // First execution: not yet in SkillCastEventRepository
        List<SkillCastEvent> savedEvents = new ArrayList<>();
        when(skillCastEventRepository.findByRaidSessionRaidSessionIdAndActionId(555L, "ascend_act_01"))
                .thenAnswer(inv -> savedEvents.stream().findFirst());
        when(skillCastEventRepository.save(any(SkillCastEvent.class))).thenAnswer(inv -> {
            SkillCastEvent ev = inv.getArgument(0);
            savedEvents.add(ev);
            return ev;
        });

        LexRaidAscendUltimateRequest req = new LexRaidAscendUltimateRequest();
        req.setUserId(42L);
        req.setActionId("ascend_act_01");
        req.setHeroCode("warrior");

        LexRaidAscendUltimateResultDto first = raidService.ascendUltimate(555L, req);
        assertTrue(first.isAccepted());
        assertFalse(first.isReplayed());
        assertEquals(35, first.getShieldDamage());
        assertEquals(113, first.getDamageDealt()); // 95 + 3*6 = 113
        assertEquals(0, first.getBossShieldRemaining());
        assertEquals(137, first.getBossHpRemaining());
        assertEquals(3, first.getAscendedTurnsLeft());
        assertEquals(0, first.getAscensionGaugeAfter());

        // Second execution with SAME actionId: deterministic replay, ZERO extra damage!
        LexRaidAscendUltimateResultDto replay = raidService.ascendUltimate(555L, req);
        assertTrue(replay.isAccepted());
        assertTrue(replay.isReplayed());
        assertEquals(113, replay.getDamageDealt());
        assertEquals(137, rs.getBossHpRemaining());
        verify(skillCastEventRepository, times(1)).save(any(SkillCastEvent.class));
    }

    @Test
    void ascendUltimateRejectsWhenGaugeInsufficientAndComboBelowThree() {
        User user = new User();
        user.setUserId(42L);
        GameSession gs = new GameSession();
        gs.setUser(user);
        RaidSession rs = new RaidSession();
        rs.setRaidSessionId(556L);
        rs.setGameSession(gs);
        rs.setStatus("IN_PROGRESS");
        rs.setComboCount(1);
        rs.setTopicWordsSolved(0);
        rs.setBossHpRemaining(200);
        rs.setBossShieldRemaining(30);
        rs.setBossStatusesJson("{\"ascension_gauge\":40}");

        when(raidSessionRepository.findByIdForUpdate(556L)).thenReturn(Optional.of(rs));
        when(skillCastEventRepository.findByRaidSessionRaidSessionIdAndActionId(556L, "ascend_low"))
                .thenReturn(Optional.empty());

        LexRaidAscendUltimateRequest req = new LexRaidAscendUltimateRequest();
        req.setUserId(42L);
        req.setActionId("ascend_low");

        LexRaidAscendUltimateResultDto res = raidService.ascendUltimate(556L, req);
        assertFalse(res.isAccepted());
        assertFalse(res.isReplayed());
        assertEquals(200, rs.getBossHpRemaining());
        assertEquals(30, rs.getBossShieldRemaining());
        verify(skillCastEventRepository, never()).save(any());
    }
}
