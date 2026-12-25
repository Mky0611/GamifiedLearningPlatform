package org.example.service;

import lombok.RequiredArgsConstructor;
import org.example.dto.AscensionTowerBlessingRequest;
import org.example.dto.AscensionTowerStateDto;
import org.example.entity.AscensionFloorLog;
import org.example.entity.AscensionTowerRun;
import org.example.entity.User;
import org.example.repository.AscensionFloorLogRepository;
import org.example.repository.AscensionTowerRunRepository;
import org.example.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
public class AscensionTowerServiceImpl implements AscensionTowerService {

    public static final int MAX_FLOORS = 50;
    public static final String STATUS_ACTIVE = "ACTIVE";
    public static final String STATUS_COMPLETED = "COMPLETED";

    public static final List<String> ALLOWED_BLESSINGS = List.of(
            "MORPHOLOGY_SURGE",
            "LONG_WORD_AEGIS",
            "SM2_RECALL_EDGE",
            "TEMPO_HOURGLASS",
            "PALADIN_BLESSING",
            "SHIELD_BREAKER",
            "VOWEL_RESONANCE",
            "SACRED_COMBO",
            "GOLDEN_HARVEST"
    );

    private static final Set<String> ALLOWED_HEROES = Set.of("warrior", "archer", "lancer", "arcane_mage");

    private final AscensionTowerRunRepository towerRunRepository;
    private final AscensionFloorLogRepository floorLogRepository;
    private final UserRepository userRepository;

    @Override
    @Transactional(readOnly = true)
    public AscensionTowerStateDto getTowerState(Long userId) {
        if (userId == null) {
            throw new IllegalArgumentException("Thieu userId hop le");
        }
        Optional<AscensionTowerRun> activeOpt = towerRunRepository
                .findFirstByUserUserIdAndStatusOrderByTowerRunIdDesc(userId, STATUS_ACTIVE);
        int bestFloor = towerRunRepository.findMaxHighestFloorByUserId(userId).orElse(1);

        if (activeOpt.isPresent()) {
            AscensionTowerRun run = activeOpt.get();
            return toDto(run, Math.max(bestFloor, safeInt(run.getHighestFloor(), 1)));
        }

        return AscensionTowerStateDto.builder()
                .runId(null)
                .heroCode("warrior")
                .currentFloor(1)
                .highestFloor(Math.max(1, bestFloor))
                .maxFloors(MAX_FLOORS)
                .ascensionGauge(0)
                .ascendedTurnsLeft(0)
                .cefrTier(resolveCefrTier(1))
                .tierLabel(resolveTierLabel(1))
                .status("IDLE")
                .activeBlessings(List.of())
                .offeredBlessings(buildOfferedBlessings(List.of(), 1))
                .build();
    }

    @Override
    @Transactional
    public AscensionTowerStateDto startOrResumeRun(Long userId, String heroCode) {
        if (userId == null) {
            throw new IllegalArgumentException("Thieu userId hop le");
        }
        String normalizedHero = normalizeHeroCode(heroCode);
        Optional<AscensionTowerRun> activeOpt = towerRunRepository
                .findFirstByUserUserIdAndStatusOrderByTowerRunIdDesc(userId, STATUS_ACTIVE);
        int bestFloor = towerRunRepository.findMaxHighestFloorByUserId(userId).orElse(1);

        if (activeOpt.isPresent()) {
            AscensionTowerRun existing = activeOpt.get();
            return toDto(existing, Math.max(bestFloor, safeInt(existing.getHighestFloor(), 1)));
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("Khong tim thay nguoi dung: " + userId));

        AscensionTowerRun run = new AscensionTowerRun();
        run.setUser(user);
        run.setHeroCode(normalizedHero);
        run.setCurrentFloor(1);
        run.setHighestFloor(Math.max(1, bestFloor));
        run.setAscensionGauge(0);
        run.setAscendedTurnsLeft(0);
        run.setActiveBlessingsJson("[]");
        run.setStatus(STATUS_ACTIVE);
        run.setUpdatedAt(LocalDateTime.now());
        AscensionTowerRun saved = towerRunRepository.save(run);
        return toDto(saved, Math.max(bestFloor, safeInt(saved.getHighestFloor(), 1)));
    }

    @Override
    @Transactional
    public AscensionTowerStateDto chooseBlessingAndAdvance(Long userId, AscensionTowerBlessingRequest request) {
        if (userId == null || request == null) {
            throw new IllegalArgumentException("Thieu thong tin chon Phuoc Lanh");
        }
        String code = request.getBlessingCode() != null
                ? request.getBlessingCode().trim().toUpperCase(Locale.ROOT)
                : "";
        if (!ALLOWED_BLESSINGS.contains(code)) {
            throw new IllegalArgumentException("Ma Phuoc Lanh khong hop le: " + code);
        }

        AscensionTowerRun run;
        if (request.getRunId() != null) {
            run = towerRunRepository.findByIdForUpdate(request.getRunId())
                    .orElseThrow(() -> new IllegalArgumentException("Khong tim thay luot Thap Vo Tan: " + request.getRunId()));
        } else {
            run = towerRunRepository.findFirstByUserUserIdAndStatusOrderByTowerRunIdDesc(userId, STATUS_ACTIVE)
                    .orElseThrow(() -> new IllegalStateException("Chua co luot Thap Vo Tan dang hoat dong"));
        }

        Long ownerId = run.getUser() != null ? run.getUser().getUserId() : null;
        if (!Objects.equals(ownerId, userId)) {
            throw new SecurityException("Ban khong co quyen thao tac tren luot Thap Vo Tan cua nguoi khac.");
        }
        if (!STATUS_ACTIVE.equalsIgnoreCase(run.getStatus())) {
            throw new IllegalStateException("Luot Thap Vo Tan da ket thuc (" + run.getStatus() + ").");
        }

        int currentFloor = Math.max(1, Math.min(MAX_FLOORS, safeInt(run.getCurrentFloor(), 1)));
        int bestFloor = towerRunRepository.findMaxHighestFloorByUserId(userId).orElse(currentFloor);

        // Idempotency guard: if this floor was already logged for this run, return current state cleanly
        if (run.getTowerRunId() != null) {
            Optional<AscensionFloorLog> existingLog = floorLogRepository
                    .findByTowerRunTowerRunIdAndFloorNo(run.getTowerRunId(), currentFloor);
            if (existingLog.isPresent()) {
                return toDto(run, Math.max(bestFloor, safeInt(run.getHighestFloor(), currentFloor)));
            }
        }

        List<String> blessings = new ArrayList<>(parseBlessings(run.getActiveBlessingsJson()));
        if (!blessings.contains(code)) {
            blessings.add(code);
        }

        AscensionFloorLog log = new AscensionFloorLog();
        log.setTowerRun(run);
        log.setFloorNo(currentFloor);
        log.setBlessingChosen(code);
        log.setBossCode(resolveBossCodeForFloor(currentFloor));
        log.setScoreEarned(currentFloor * 50);
        floorLogRepository.save(log);

        int nextFloor = Math.min(MAX_FLOORS, currentFloor + 1);
        run.setActiveBlessingsJson(encodeBlessings(blessings));
        run.setAscensionGauge(Math.min(100, safeInt(run.getAscensionGauge(), 0) + 25));
        if (currentFloor >= MAX_FLOORS) {
            run.setStatus(STATUS_COMPLETED);
            run.setCurrentFloor(MAX_FLOORS);
            run.setHighestFloor(MAX_FLOORS);
        } else {
            run.setCurrentFloor(nextFloor);
            run.setHighestFloor(Math.max(safeInt(run.getHighestFloor(), 1), nextFloor));
        }
        run.setUpdatedAt(LocalDateTime.now());

        AscensionTowerRun saved = towerRunRepository.save(run);
        return toDto(saved, Math.max(bestFloor, safeInt(saved.getHighestFloor(), 1)));
    }

    public static String resolveCefrTier(int floor) {
        int f = Math.max(1, Math.min(MAX_FLOORS, floor));
        if (f <= 10) return "A2-B1";
        if (f <= 25) return "B1-B2";
        if (f <= 40) return "B2-C1";
        return "C1-C2";
    }

    public static String resolveTierLabel(int floor) {
        int f = Math.max(1, Math.min(MAX_FLOORS, floor));
        if (f <= 10) return "Tang Nhap Mon";
        if (f <= 25) return "Thu Thach Hinh Thai";
        if (f <= 40) return "Dau Truong SM-2 & IT";
        return "Dinh Thap Thanh Quang";
    }

    public static String resolveBossCodeForFloor(int floor) {
        int f = Math.max(1, Math.min(MAX_FLOORS, floor));
        if (f <= 10) return f % 2 == 0 ? "FIERCE_TOOTH" : "CRABBY";
        if (f <= 25) return "BOSS_COMPILER_WARDEN";
        if (f <= 40) return "SYNTAX_PYROMANCER";
        return "FROST_LEXICON_WYRM";
    }

    public static List<String> parseBlessings(String json) {
        if (json == null || json.isBlank()) return List.of();
        String trimmed = json.trim();
        if (trimmed.startsWith("[")) trimmed = trimmed.substring(1);
        if (trimmed.endsWith("]")) trimmed = trimmed.substring(0, trimmed.length() - 1);
        if (trimmed.isBlank()) return List.of();
        List<String> out = new ArrayList<>();
        for (String part : trimmed.split(",")) {
            String clean = part.trim().replace("\"", "").trim().toUpperCase(Locale.ROOT);
            if (!clean.isEmpty() && ALLOWED_BLESSINGS.contains(clean) && !out.contains(clean)) {
                out.add(clean);
            }
        }
        return out;
    }

    public static String encodeBlessings(List<String> blessings) {
        if (blessings == null || blessings.isEmpty()) return "[]";
        StringBuilder sb = new StringBuilder("[");
        boolean first = true;
        for (String b : blessings) {
            if (b == null || b.isBlank()) continue;
            if (!first) sb.append(',');
            first = false;
            sb.append('"').append(b.trim().toUpperCase(Locale.ROOT)).append('"');
        }
        sb.append(']');
        return sb.toString();
    }

    private List<String> buildOfferedBlessings(List<String> active, int floor) {
        List<String> candidates = new ArrayList<>();
        for (String code : ALLOWED_BLESSINGS) {
            if (!active.contains(code)) candidates.add(code);
        }
        if (candidates.isEmpty()) candidates.addAll(ALLOWED_BLESSINGS);
        int start = Math.floorMod(floor * 3, candidates.size());
        List<String> picked = new ArrayList<>(3);
        for (int i = 0; i < Math.min(3, candidates.size()); i++) {
            picked.add(candidates.get((start + i) % candidates.size()));
        }
        return picked;
    }

    private AscensionTowerStateDto toDto(AscensionTowerRun run, int highestFloor) {
        int floor = Math.max(1, Math.min(MAX_FLOORS, safeInt(run.getCurrentFloor(), 1)));
        List<String> active = parseBlessings(run.getActiveBlessingsJson());
        return AscensionTowerStateDto.builder()
                .runId(run.getTowerRunId())
                .heroCode(run.getHeroCode() != null ? run.getHeroCode() : "warrior")
                .currentFloor(floor)
                .highestFloor(Math.max(floor, Math.min(MAX_FLOORS, highestFloor)))
                .maxFloors(MAX_FLOORS)
                .ascensionGauge(Math.max(0, Math.min(100, safeInt(run.getAscensionGauge(), 0))))
                .ascendedTurnsLeft(Math.max(0, safeInt(run.getAscendedTurnsLeft(), 0)))
                .cefrTier(resolveCefrTier(floor))
                .tierLabel(resolveTierLabel(floor))
                .status(run.getStatus() != null ? run.getStatus() : STATUS_ACTIVE)
                .activeBlessings(active)
                .offeredBlessings(buildOfferedBlessings(active, floor))
                .build();
    }

    private String normalizeHeroCode(String raw) {
        if (raw == null || raw.isBlank()) return "warrior";
        String clean = raw.trim().toLowerCase(Locale.ROOT);
        return ALLOWED_HEROES.contains(clean) ? clean : "warrior";
    }

    private int safeInt(Integer v, int fallback) {
        return v != null ? v : fallback;
    }
}
