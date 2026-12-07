package org.example.service;

import org.example.dto.LexRaidEncounterWaveDto;
import org.example.dto.WordPathTileDto;
import org.example.entity.*;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.time.LocalDateTime;
import java.util.*;

/**
 * Authoritative Lex Raid combat turn engine, core-word masker, vocabulary sampler, and Jackson JSON codec.
 */
@Component
public class LexRaidCombatEngine {

    public static final int DEFAULT_CAMPAIGN_MAX_TURNS = 10;
    public static final int PRACTICE_MAX_TURNS = 99;
    public static final long SESSION_TTL_MINUTES = 60L;

    private static final ObjectMapper OBJECT_MAPPER = JsonMapper.builder().build();
    private static final Set<String> CC_STATUS_KEYS = Set.of("stun", "freeze", "root", "frost_seal", "rune_prison");

    public record EnemyTurnResult(
            String bossActionType,
            int damageToPlayer,
            boolean playerDefeated,
            String defeatedBy,
            BossActionEvent bossActionEvent,
            RaidRound raidRound
    ) {
    }

    public int resolveMaxTurns(Stage stage, String playMode) {
        if ("PRACTICE".equalsIgnoreCase(playMode)) {
            return PRACTICE_MAX_TURNS;
        }
        if (stage != null && stage.getTurnLimit() != null && stage.getTurnLimit() > 0) {
            return stage.getTurnLimit();
        }
        return DEFAULT_CAMPAIGN_MAX_TURNS;
    }

    public int computeRemainingTurns(RaidSession raidSession, int maxTurns, boolean closed) {
        if (closed || raidSession == null) {
            return 0;
        }
        int round = raidSession.getCurrentRound() != null ? Math.max(1, raidSession.getCurrentRound()) : 1;
        return Math.max(0, maxTurns - round + 1);
    }

    public boolean isSessionExpired(RaidSession raidSession, LocalDateTime now) {
        if (raidSession == null || raidSession.getStartedAt() == null || now == null) {
            return false;
        }
        return raidSession.getStartedAt().plusMinutes(SESSION_TTL_MINUTES).isBefore(now);
    }

    /**
     * Masks an unsolved Core Word so plaintext answers are never leaked to clients (D-04A / CF-01).
     */
    public String maskCoreWord(String rawWord, int revealedHintCount) {
        String norm = normalizeWord(rawWord);
        if (norm.isEmpty()) {
            return "";
        }
        int len = norm.length();
        int maxReveal = Math.max(0, len - 2);
        int reveal = Math.max(0, Math.min(revealedHintCount, maxReveal));

        Set<Integer> revealedIndices = new HashSet<>();
        if (reveal > 0) {
            // Deterministic edge-first hint order: first letter, last letter, middle...
            List<Integer> order = new ArrayList<>();
            order.add(0);
            if (len > 1) {
                order.add(len - 1);
            }
            for (int i = 1; i < len - 1; i++) {
                order.add(i);
            }
            for (int i = 0; i < reveal && i < order.size(); i++) {
                revealedIndices.add(order.get(i));
            }
        }

        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < len; i++) {
            if (i > 0) sb.append(' ');
            sb.append(revealedIndices.contains(i) ? norm.charAt(i) : '_');
        }
        return sb.toString();
    }

    /**
     * Executes an authoritative enemy counterattack, persists turn telemetry entities,
     * advances the round counter, and evaluates server-side defeat (D-02A / CF-07).
     */
    public EnemyTurnResult resolveEnemyTurn(
            RaidSession raidSession,
            LexRaidEncounterWaveDto currentEnemy,
            int wordsSubmittedThisRound,
            int playerDamageDealtThisRound,
            int manaDeltaThisRound,
            boolean isTimeout,
            String triggerAction
    ) {
        int actedRound = raidSession.getCurrentRound() != null ? Math.max(1, raidSession.getCurrentRound()) : 1;
        int maxTurns = resolveMaxTurns(raidSession.getStage(), raidSession.getPlayMode());
        boolean isPractice = "PRACTICE".equalsIgnoreCase(raidSession.getPlayMode());

        Map<String, Integer> freshStatuses = parseIntMap(raidSession.getBossStatusesJson());
        Integer rawGuard = freshStatuses.remove("guard_pct");
        int guardPct = rawGuard != null ? Math.max(0, Math.min(75, rawGuard)) : 0;

        boolean enemyIncapacitated = false;
        String ccSource = null;
        for (String ccKey : CC_STATUS_KEYS) {
            Integer turns = freshStatuses.get(ccKey);
            if (turns != null && turns > 0) {
                enemyIncapacitated = true;
                ccSource = ccKey;
                break;
            }
        }

        String bossActionType;
        int damageToPlayer;
        if (enemyIncapacitated) {
            bossActionType = "STUNNED";
            damageToPlayer = 0;
        } else {
            int waveIdx = raidSession.getWaveIndex() != null ? Math.max(1, raidSession.getWaveIndex()) : 1;
            int phaseNo = raidSession.getBossPhaseNo() != null ? Math.max(1, raidSession.getBossPhaseNo()) : 1;
            boolean isBossWave = currentEnemy == null || currentEnemy.isBoss();
            int rawDmg = isBossWave
                    ? (14 + Math.max(0, phaseNo - 1) * 4)
                    : (8 + waveIdx * 2);

            int rageThreshold = (raidSession.getStage() != null && raidSession.getStage().getBoss() != null
                    && raidSession.getStage().getBoss().getRageThreshold() != null)
                    ? raidSession.getStage().getBoss().getRageThreshold()
                    : 50;
            int curRage = raidSession.getRageValue() != null ? raidSession.getRageValue() : 0;
            if (rageThreshold > 0 && curRage >= rageThreshold) {
                rawDmg += 4;
                bossActionType = "ENRAGED_STRIKE";
                raidSession.setRageValue(Math.max(0, curRage - 20));
            } else {
                bossActionType = isTimeout ? "TIMEOUT_STRIKE" : "BASIC_ATTACK";
            }

            damageToPlayer = guardPct > 0
                    ? Math.max(1, (int) Math.round(rawDmg * (100.0 - guardPct) / 100.0))
                    : rawDmg;
        }

        // Tick down remaining status durations on boss
        freshStatuses.entrySet().removeIf(entry -> {
            int next = (entry.getValue() != null ? entry.getValue() : 0) - 1;
            if (next <= 0) {
                return true;
            }
            entry.setValue(next);
            return false;
        });
        raidSession.setBossStatusesJson(encodeIntMap(freshStatuses));

        int prevHp = raidSession.getPlayerHp() != null ? raidSession.getPlayerHp() : 112;
        int nextHp = Math.max(0, prevHp - damageToPlayer);
        raidSession.setPlayerHp(nextHp);
        raidSession.setZeroManaCastsTurn(0);

        int nextRound = actedRound + 1;
        raidSession.setCurrentRound(nextRound);

        boolean defeated = false;
        String defeatedBy = null;
        if (nextHp <= 0) {
            defeated = true;
            defeatedBy = "PLAYER_HP_ZERO";
        } else if (!isPractice && nextRound > maxTurns) {
            defeated = true;
            defeatedBy = "TURN_LIMIT_EXCEEDED";
        }

        Map<String, Object> bossPayload = new LinkedHashMap<>();
        bossPayload.put("trigger", triggerAction);
        bossPayload.put("waveIndex", raidSession.getWaveIndex());
        bossPayload.put("enemyCode", currentEnemy != null ? currentEnemy.getEnemyCode() : "BOSS");
        bossPayload.put("guardPct", guardPct);
        if (ccSource != null) {
            bossPayload.put("ccSource", ccSource);
        }
        bossPayload.put("playerHpBefore", prevHp);
        bossPayload.put("playerHpAfter", nextHp);

        BossActionEvent bossEvent = new BossActionEvent();
        bossEvent.setRaidSession(raidSession);
        bossEvent.setRoundNo(actedRound);
        bossEvent.setActionType(bossActionType);
        bossEvent.setTargetScope("PLAYER");
        bossEvent.setEffectValue(Math.max(0, damageToPlayer));
        bossEvent.setPayloadJson(encodeJsonObject(bossPayload));

        Map<String, Object> roundNotes = new LinkedHashMap<>();
        roundNotes.put("trigger", triggerAction);
        roundNotes.put("bossActionType", bossActionType);
        if (defeatedBy != null) {
            roundNotes.put("defeatedBy", defeatedBy);
        }

        RaidRound roundRecord = new RaidRound();
        roundRecord.setRaidSession(raidSession);
        roundRecord.setRoundNo(actedRound);
        roundRecord.setRoundStatus(defeated ? "FINISHED" : (isTimeout ? "TIMEOUT" : "BOSS_ACTION"));
        roundRecord.setWordsSubmittedCount(Math.max(0, wordsSubmittedThisRound));
        roundRecord.setDamageDealt(Math.max(0, playerDamageDealtThisRound));
        roundRecord.setDamageTaken(Math.max(0, damageToPlayer));
        roundRecord.setManaDelta(manaDeltaThisRound);
        roundRecord.setComboEndValue(raidSession.getComboCount() != null ? Math.max(0, raidSession.getComboCount()) : 0);
        roundRecord.setNotesJson(encodeJsonObject(roundNotes));

        return new EnemyTurnResult(bossActionType, damageToPlayer, defeated, defeatedBy, bossEvent, roundRecord);
    }

    public RaidRound buildNonCounterRound(
            RaidSession raidSession,
            int actedRound,
            String roundStatus,
            int wordsSubmitted,
            int damageDealt,
            int manaDelta,
            String noteEvent
    ) {
        Map<String, Object> notes = new LinkedHashMap<>();
        notes.put("event", noteEvent);
        notes.put("waveIndex", raidSession.getWaveIndex());

        RaidRound round = new RaidRound();
        round.setRaidSession(raidSession);
        round.setRoundNo(Math.max(1, actedRound));
        round.setRoundStatus(roundStatus);
        round.setWordsSubmittedCount(Math.max(0, wordsSubmitted));
        round.setDamageDealt(Math.max(0, damageDealt));
        round.setDamageTaken(0);
        round.setManaDelta(manaDelta);
        round.setComboEndValue(raidSession.getComboCount() != null ? Math.max(0, raidSession.getComboCount()) : 0);
        round.setNotesJson(encodeJsonObject(notes));
        return round;
    }

    /**
     * Randomized & weakness-weighted vocabulary sampling across the entire active set (D-06 / CF-20).
     */
    public List<VocabularyWord> sampleVocabulary(
            List<VocabularyWord> allActiveWords,
            Map<Long, UserWordMastery> masteryByWordId,
            long seed,
            int maxCount
    ) {
        if (allActiveWords == null || allActiveWords.isEmpty()) {
            return List.of();
        }
        int limit = maxCount > 0 ? Math.min(maxCount, allActiveWords.size()) : allActiveWords.size();
        List<VocabularyWord> priorityBucket = new ArrayList<>();
        List<VocabularyWord> masteredBucket = new ArrayList<>();
        LocalDateTime now = LocalDateTime.now();

        for (VocabularyWord word : allActiveWords) {
            if (word == null) continue;
            UserWordMastery m = masteryByWordId != null && word.getWordId() != null
                    ? masteryByWordId.get(word.getWordId())
                    : null;
            boolean isMasteredNotDue = m != null
                    && "MASTERED".equalsIgnoreCase(m.getMasteryState())
                    && (m.getNextReviewAt() == null || m.getNextReviewAt().isAfter(now));
            if (isMasteredNotDue) {
                masteredBucket.add(word);
            } else {
                priorityBucket.add(word);
            }
        }

        Random rng = new Random(seed);
        Collections.shuffle(priorityBucket, rng);
        Collections.shuffle(masteredBucket, rng);

        // Sort priority bucket gently so weak/due words bubble toward the front while keeping randomized variety
        if (masteryByWordId != null && !masteryByWordId.isEmpty()) {
            priorityBucket.sort((a, b) -> {
                double wa = weaknessWeight(masteryByWordId.get(a.getWordId()), now);
                double wb = weaknessWeight(masteryByWordId.get(b.getWordId()), now);
                return Double.compare(wb, wa);
            });
        }

        List<VocabularyWord> selected = new ArrayList<>(limit);
        int targetPriority = Math.min(priorityBucket.size(), Math.max(1, (int) Math.ceil(limit * 0.75)));
        selected.addAll(priorityBucket.subList(0, targetPriority));
        int remaining = limit - selected.size();
        if (remaining > 0 && !masteredBucket.isEmpty()) {
            int takeMastered = Math.min(remaining, masteredBucket.size());
            selected.addAll(masteredBucket.subList(0, takeMastered));
            remaining -= takeMastered;
        }
        if (remaining > 0 && targetPriority < priorityBucket.size()) {
            int extra = Math.min(remaining, priorityBucket.size() - targetPriority);
            selected.addAll(priorityBucket.subList(targetPriority, targetPriority + extra));
        }
        return selected;
    }

    private static double weaknessWeight(UserWordMastery m, LocalDateTime now) {
        if (m == null) return 2.0; // Unseen words get high exposure priority
        double score = m.getWeaknessScore() != null ? m.getWeaknessScore().doubleValue() : 0.0;
        if (m.getNextReviewAt() != null && !m.getNextReviewAt().isAfter(now)) {
            score += 10.0; // Due SRS words get top priority
        }
        if (m.getTimesAnsweredCorrect() == null || m.getTimesAnsweredCorrect() == 0) {
            score += 3.0;
        }
        return score;
    }

    // ---- Jackson 3 JSON helpers (replaces fragile regex JSON parsing — CF-32) ----

    public Map<String, Integer> parseIntMap(String raw) {
        Map<String, Integer> map = new LinkedHashMap<>();
        if (raw == null || raw.isBlank()) return map;
        try {
            JsonNode root = OBJECT_MAPPER.readTree(raw);
            if (root != null && root.isObject()) {
                for (Map.Entry<String, JsonNode> entry : root.properties()) {
                    JsonNode v = entry.getValue();
                    if (v != null && v.isNumber()) {
                        map.put(entry.getKey(), v.asInt());
                    }
                }
            }
        } catch (Exception ignored) {
            // Fallback empty map on corrupt legacy payload
        }
        return map;
    }

    public String encodeIntMap(Map<String, Integer> map) {
        if (map == null || map.isEmpty()) return "{}";
        try {
            return OBJECT_MAPPER.writeValueAsString(map);
        } catch (Exception ex) {
            return "{}";
        }
    }

    public List<String> parseStringList(String raw) {
        List<String> out = new ArrayList<>();
        if (raw == null || raw.isBlank()) return out;
        try {
            JsonNode root = OBJECT_MAPPER.readTree(raw);
            if (root != null && root.isArray()) {
                for (JsonNode n : root) {
                    if (n != null && n.isString()) {
                        out.add(n.asString());
                    }
                }
            }
        } catch (Exception ignored) {
            // Fallback empty list
        }
        return out;
    }

    public List<List<String>> parseBoard(String boardJson) {
        if (boardJson == null || boardJson.isBlank()) return List.of();
        List<List<String>> rows = new ArrayList<>();
        try {
            JsonNode root = OBJECT_MAPPER.readTree(boardJson);
            if (root != null && root.isArray()) {
                for (JsonNode rowNode : root) {
                    if (rowNode == null || !rowNode.isArray()) continue;
                    List<String> row = new ArrayList<>();
                    for (JsonNode cell : rowNode) {
                        if (cell != null && cell.isString()) {
                            String norm = normalizeWord(cell.asString());
                            if (!norm.isEmpty()) row.add(norm);
                        }
                    }
                    if (!row.isEmpty()) rows.add(row);
                }
            }
        } catch (Exception ignored) {
            return List.of();
        }
        return rows;
    }

    public String encodeBoard(List<List<String>> board) {
        if (board == null || board.isEmpty()) return "[]";
        try {
            return OBJECT_MAPPER.writeValueAsString(board);
        } catch (Exception ex) {
            return "[]";
        }
    }

    public Set<Long> parseSolvedCoreWordIds(String clueProgressJson) {
        Set<Long> solvedIds = new LinkedHashSet<>();
        if (clueProgressJson == null || clueProgressJson.isBlank()) return solvedIds;
        try {
            JsonNode root = OBJECT_MAPPER.readTree(clueProgressJson);
            if (root != null && root.isArray()) {
                for (JsonNode item : root) {
                    JsonNode idNode = item != null ? item.get("stageCoreWordId") : null;
                    if (idNode != null && idNode.isIntegralNumber()) {
                        solvedIds.add(idNode.asLong());
                    }
                }
            }
        } catch (Exception ignored) {
            // ignore malformed legacy payload
        }
        return solvedIds;
    }

    public String encodeSolvedCoreWordIds(Set<Long> solvedIds) {
        if (solvedIds == null || solvedIds.isEmpty()) return "[]";
        List<Map<String, Object>> arr = new ArrayList<>(solvedIds.size());
        for (Long id : solvedIds) {
            Map<String, Object> obj = new LinkedHashMap<>();
            obj.put("stageCoreWordId", id);
            arr.add(obj);
        }
        try {
            return OBJECT_MAPPER.writeValueAsString(arr);
        } catch (Exception ex) {
            return "[]";
        }
    }

    public String encodeRoster(List<LexRaidEncounterWaveDto> roster) {
        if (roster == null || roster.isEmpty()) return "[]";
        try {
            return OBJECT_MAPPER.writeValueAsString(roster);
        } catch (Exception ex) {
            return "[]";
        }
    }

    public List<LexRaidEncounterWaveDto> parseRoster(String raw) {
        List<LexRaidEncounterWaveDto> out = new ArrayList<>();
        if (raw == null || raw.isBlank()) return out;
        try {
            JsonNode root = OBJECT_MAPPER.readTree(raw);
            if (root != null && root.isArray()) {
                for (JsonNode n : root) {
                    if (n == null || !n.isObject()) continue;
                    JsonNode wi = n.get("waveIndex");
                    JsonNode maxHp = n.get("maxHp");
                    if (wi != null && wi.isIntegralNumber() && maxHp != null && maxHp.isIntegralNumber()) {
                        out.add(LexRaidEncounterWaveDto.builder()
                                .waveIndex(wi.asInt())
                                .enemyCode(n.has("enemyCode") && n.get("enemyCode").isString() ? n.get("enemyCode").asString() : "")
                                .enemyName(n.has("enemyName") && n.get("enemyName").isString() ? n.get("enemyName").asString() : "")
                                .boss(n.has("boss") && n.get("boss").asBoolean(false))
                                .maxHp(maxHp.asInt())
                                .shield(n.has("shield") && n.get("shield").isIntegralNumber() ? n.get("shield").asInt() : 0)
                                .build());
                    }
                }
            }
        } catch (Exception ignored) {
            return List.of();
        }
        return out;
    }

    public String encodePath(List<WordPathTileDto> path) {
        if (path == null || path.isEmpty()) return "[]";
        try {
            return OBJECT_MAPPER.writeValueAsString(path);
        } catch (Exception ex) {
            return "[]";
        }
    }

    public String encodeJsonObject(Map<String, Object> map) {
        if (map == null || map.isEmpty()) return "{}";
        try {
            return OBJECT_MAPPER.writeValueAsString(map);
        } catch (Exception ex) {
            return "{}";
        }
    }

    public static String normalizeWord(String value) {
        return value == null ? "" : value.replaceAll("[^A-Za-z]", "").toUpperCase(Locale.ROOT);
    }
}
