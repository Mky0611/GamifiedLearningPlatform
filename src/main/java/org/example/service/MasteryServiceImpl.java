package org.example.service;

import lombok.RequiredArgsConstructor;
import org.example.dto.MasteryRecallRequest;
import org.example.dto.MasterySummaryDto;
import org.example.entity.MasteryRecallChallenge;
import org.example.entity.User;
import org.example.entity.UserWordMastery;
import org.example.entity.VocabularyWord;
import org.example.repository.MasteryRecallChallengeRepository;
import org.example.repository.UserRepository;
import org.example.repository.UserWordMasteryRepository;
import org.example.repository.VocabularyWordRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor(onConstructor_ = @Autowired)
public class MasteryServiceImpl implements MasteryService {

    private static final long CHALLENGE_TTL_MINUTES = 5L;
    private static final int MASTERED_SCORE_THRESHOLD = 50;
    private static final int MASTERED_MIN_CORRECT_RECALLS = 2;
    private static final int MAX_SRS_INTERVAL_DAYS = 60;
    private static final BigDecimal DEFAULT_EASE = new BigDecimal("2.50");
    private static final BigDecimal MIN_EASE = new BigDecimal("1.30");
    private static final BigDecimal MAX_EASE = new BigDecimal("3.00");
    private static final ObjectMapper OBJECT_MAPPER = JsonMapper.builder().build();
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final UserWordMasteryRepository wordMasteryRepository;
    private final VocabularyWordRepository vocabularyWordRepository;
    private final MasteryRecallChallengeRepository challengeRepository;

    @Override
    @Transactional(readOnly = true)
    public MasterySummaryDto getMasterySummary(Long userId) {
        requireUser(userId);
        LocalDateTime now = LocalDateTime.now();
        List<UserWordMastery> rows = wordMasteryRepository.findByUserUserIdOrderByLastSeenAtDesc(userId);
        List<MasterySummaryDto.MasteryWordItemDto> items = rows.stream()
                .map(m -> toItemDto(m, now))
                .toList();

        int uniqueReviewed = (int) rows.stream().filter(m -> defaultZero(m.getTimesAnsweredCorrect()) > 0).count();
        int mastered = (int) rows.stream().filter(m -> "MASTERED".equalsIgnoreCase(m.getMasteryState())).count();
        int topicFound = (int) rows.stream().filter(m -> defaultZero(m.getTimesFound()) > 0).count();
        int dueCount = (int) items.stream().filter(MasterySummaryDto.MasteryWordItemDto::isDueForReview).count();

        return MasterySummaryDto.builder()
                .userId(userId)
                .totalTrackedWords(items.size())
                .uniqueReviewedCount(uniqueReviewed)
                .masteredCount(mastered)
                .topicWordsSolved(topicFound)
                .dueReviewCount(dueCount)
                .items(items)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public List<MasterySummaryDto.MasteryWordItemDto> getDueReviews(Long userId, int limit) {
        requireUser(userId);
        int safeLimit = Math.max(1, Math.min(limit, 100));
        LocalDateTime now = LocalDateTime.now();
        List<UserWordMastery> dueRows = wordMasteryRepository.findDueForReview(userId, now);
        if (dueRows == null) {
            return List.of();
        }
        return dueRows.stream()
                .limit(safeLimit)
                .map(m -> toItemDto(m, now))
                .toList();
    }

    @Override
    @Transactional
    public MasterySummaryDto.RecallChallengeDto generateRecallChallenge(Long userId, Long wordId) {
        User user = requireUser(userId);
        if (wordId == null) throw new IllegalArgumentException("Thieu wordId de tao thu thach Recall");
        VocabularyWord target = vocabularyWordRepository.findById(wordId)
                .orElseThrow(() -> new IllegalArgumentException("Khong tim thay tu vung voi id = " + wordId));

        LocalDateTime now = LocalDateTime.now();
        // CF-16: Reuse an active unconsumed challenge for (userId, wordId) instead of inserting unbounded rows
        Optional<MasteryRecallChallenge> activeExisting = challengeRepository
                .findFirstByUserUserIdAndWordWordIdAndConsumedAtIsNullAndExpiresAtAfterOrderByExpiresAtDesc(userId, wordId, now);
        if (activeExisting != null && activeExisting.isPresent()) {
            MasteryRecallChallenge existing = activeExisting.get();
            List<String> existingOptions = parseOptionsJson(existing.getOptionsJson());
            if (!existingOptions.isEmpty()) {
                String meaning = resolveMeaning(target);
                return MasterySummaryDto.RecallChallengeDto.builder()
                        .challengeId(existing.getChallengeId())
                        .wordId(target.getWordId())
                        .promptMeaning(meaning != null ? meaning : normalize(target.getWordText()))
                        .partOfSpeech(target.getPartOfSpeech())
                        .options(existingOptions)
                        .expiresAt(existing.getExpiresAt().toString())
                        .build();
            }
        }

        // Opportunistic cleanup of old expired unconsumed challenges
        challengeRepository.deleteExpiredUnconsumed(now.minusHours(1));

        String targetText = normalize(target.getWordText());
        List<String> pool = selectRandomizedDistractors(target, targetText);

        List<String> options = new ArrayList<>();
        options.add(targetText);
        options.addAll(pool.subList(0, Math.min(2, pool.size())));
        Collections.shuffle(options, SECURE_RANDOM);

        String meaning = resolveMeaning(target);
        LocalDateTime expiresAt = now.plusMinutes(CHALLENGE_TTL_MINUTES);

        MasteryRecallChallenge entity = new MasteryRecallChallenge();
        entity.setChallengeId(UUID.randomUUID().toString());
        entity.setUser(user);
        entity.setWord(target);
        entity.setOptionsJson(toJsonStringArray(options));
        entity.setExpiresAt(expiresAt);
        challengeRepository.save(entity);

        // Strictly do NOT send correctAnswer / isCorrect flag in challenge payload
        return MasterySummaryDto.RecallChallengeDto.builder()
                .challengeId(entity.getChallengeId())
                .wordId(target.getWordId())
                .promptMeaning(meaning != null ? meaning : targetText)
                .partOfSpeech(target.getPartOfSpeech())
                .options(options)
                .expiresAt(expiresAt.toString())
                .build();
    }

    @Override
    @Transactional
    public MasterySummaryDto.RecallAttemptResultDto submitRecallAttempt(MasteryRecallRequest request) {
        if (request == null || request.getUserId() == null || request.getWordId() == null) {
            throw new IllegalArgumentException("Thieu userId hoac wordId khi kiem tra Recall");
        }
        if (request.getChallengeId() == null || request.getChallengeId().isBlank()) {
            throw new IllegalArgumentException("Thieu challengeId hop le tu server.");
        }
        User user = requireUser(request.getUserId());
        MasteryRecallChallenge challenge = challengeRepository.findByIdForUpdate(request.getChallengeId().trim())
                .orElseThrow(() -> new IllegalArgumentException("Khong tim thay thu thach Recall: " + request.getChallengeId()));

        if (challenge.getUser() == null || !Objects.equals(challenge.getUser().getUserId(), user.getUserId())) {
            throw new SecurityException("Thu thach Recall thuoc ve tai khoan khac.");
        }
        if (challenge.getWord() == null || !Objects.equals(challenge.getWord().getWordId(), request.getWordId())) {
            throw new IllegalArgumentException("wordId khong khop voi thu thach Recall.");
        }
        if (challenge.getConsumedAt() != null) {
            throw new IllegalStateException("Thu thach Recall nay da duoc su dung (single-use).");
        }
        LocalDateTime now = LocalDateTime.now();
        if (challenge.getExpiresAt() != null && now.isAfter(challenge.getExpiresAt())) {
            throw new IllegalStateException("Thu thach Recall da het han; vui long tao thu thach moi.");
        }

        // CF-16: Strictly validate submitted option belongs to the challenge's server-issued optionsJson
        String submitted = normalize(request.getSelectedWord());
        List<String> issuedOptions = parseOptionsJson(challenge.getOptionsJson());
        if (submitted.isEmpty() || (!issuedOptions.isEmpty() && !issuedOptions.contains(submitted))) {
            throw new IllegalArgumentException("Lua chon khong nam trong danh sach dap an cua thu thach Recall.");
        }

        VocabularyWord word = vocabularyWordRepository.findById(request.getWordId())
                .orElseThrow(() -> new IllegalArgumentException("Khong tim thay tu vung voi id = " + request.getWordId()));

        String expected = normalize(word.getWordText());
        boolean isCorrect = expected.equals(submitted);

        challenge.setConsumedAt(now);
        challenge.setIsCorrect(isCorrect);
        challengeRepository.save(challenge);

        UserWordMastery mastery = wordMasteryRepository.findByUserUserIdAndWordWordId(user.getUserId(), word.getWordId())
                .orElseGet(() -> {
                    UserWordMastery m = new UserWordMastery();
                    m.setUser(user);
                    m.setWord(word);
                    m.setTimesSeen(1);
                    m.setTimesFound(0);
                    m.setTimesGuessed(0);
                    m.setTimesReviewed(0);
                    m.setTimesAnsweredCorrect(0);
                    m.setMasteryScore(BigDecimal.ZERO);
                    m.setWeaknessScore(BigDecimal.ZERO);
                    m.setMasteryState("SEEN");
                    m.setIntervalDays(0);
                    m.setEaseFactor(DEFAULT_EASE);
                    m.setLapses(0);
                    m.setRecallStreak(0);
                    return m;
                });

        int prevCorrect = defaultZero(mastery.getTimesAnsweredCorrect());
        int prevStreak = defaultZero(mastery.getRecallStreak());
        int prevInterval = defaultZero(mastery.getIntervalDays());
        int prevLapses = defaultZero(mastery.getLapses());
        BigDecimal ease = mastery.getEaseFactor() != null ? mastery.getEaseFactor() : DEFAULT_EASE;
        String prevState = mastery.getMasteryState() != null ? mastery.getMasteryState().toUpperCase(Locale.ROOT) : "SEEN";

        mastery.setTimesReviewed(defaultZero(mastery.getTimesReviewed()) + 1);
        mastery.setLastReviewedAt(now);

        boolean newUniqueReview = false;
        boolean demoted = false;
        int curScore = mastery.getMasteryScore() != null ? mastery.getMasteryScore().intValue() : 0;

        if (isCorrect) {
            int nextCorrect = prevCorrect + 1;
            int nextStreak = prevStreak + 1;
            newUniqueReview = prevCorrect == 0;
            curScore = Math.min(100, curScore + 20);
            ease = ease.add(new BigDecimal("0.10")).min(MAX_EASE).setScale(2, RoundingMode.HALF_UP);

            int nextInterval;
            if (nextStreak == 1) {
                nextInterval = 1;
            } else if (nextStreak == 2) {
                nextInterval = 3;
            } else {
                int base = Math.max(3, prevInterval);
                nextInterval = Math.min(MAX_SRS_INTERVAL_DAYS,
                        Math.max(4, (int) Math.round(base * ease.doubleValue())));
            }

            mastery.setTimesAnsweredCorrect(nextCorrect);
            mastery.setRecallStreak(nextStreak);
            mastery.setEaseFactor(ease);
            mastery.setIntervalDays(nextInterval);
            mastery.setNextReviewAt(now.plusDays(nextInterval));
            mastery.setMasteryScore(BigDecimal.valueOf(curScore));

            BigDecimal weak = mastery.getWeaknessScore() != null ? mastery.getWeaknessScore() : BigDecimal.ZERO;
            mastery.setWeaknessScore(weak.subtract(BigDecimal.valueOf(3)).max(BigDecimal.ZERO));

            // D-03: MASTERED strictly requires repeated verified recall (>= 2 correct recalls & score >= 50)
            if (nextCorrect >= MASTERED_MIN_CORRECT_RECALLS && curScore >= MASTERED_SCORE_THRESHOLD) {
                mastery.setMasteryState("MASTERED");
                mastery.setLastMasteredAt(now);
            } else {
                mastery.setMasteryState("REVIEWED_CORRECT");
            }
        } else {
            // D-03: Failed recall records SRS lapse, resets streak & interval, and demotes MASTERED state
            int nextLapses = prevLapses + 1;
            curScore = Math.max(0, curScore - 15);
            ease = ease.subtract(new BigDecimal("0.20")).max(MIN_EASE).setScale(2, RoundingMode.HALF_UP);

            mastery.setLapses(nextLapses);
            mastery.setRecallStreak(0);
            mastery.setEaseFactor(ease);
            mastery.setIntervalDays(1);
            mastery.setNextReviewAt(now.plusDays(1));
            mastery.setMasteryScore(BigDecimal.valueOf(curScore));

            BigDecimal weak = mastery.getWeaknessScore() != null ? mastery.getWeaknessScore() : BigDecimal.ZERO;
            mastery.setWeaknessScore(weak.add(BigDecimal.valueOf(5)));

            if ("MASTERED".equals(prevState)) {
                demoted = true;
                mastery.setMasteryState(curScore >= 30 ? "REVIEWED_CORRECT" : "FOUND");
            } else if ("REVIEWED_CORRECT".equals(prevState) && curScore < 20) {
                demoted = true;
                mastery.setMasteryState("FOUND");
            }
        }
        wordMasteryRepository.save(mastery);

        int uniqueCount = (int) wordMasteryRepository.countByUserUserIdAndTimesAnsweredCorrectGreaterThan(user.getUserId(), 0);
        int masteredCount = (int) wordMasteryRepository.countByUserUserIdAndMasteryStateIgnoreCase(user.getUserId(), "MASTERED");

        String msg;
        if (isCorrect) {
            msg = "MASTERED".equals(mastery.getMasteryState())
                    ? "Chinh xac! Tu da dat trang thai MASTERED (lich on tiep theo sau " + mastery.getIntervalDays() + " ngay)."
                    : "Chinh xac! Da xac nhan Recall tu DB (on lai sau " + mastery.getIntervalDays() + " ngay).";
        } else {
            msg = demoted
                    ? "Chua dung — trang thai tu da duoc dieu chinh de on tap lai vao ngay mai."
                    : "Chua dung, hay on lai vao ngay mai voi thu thach moi.";
        }

        return MasterySummaryDto.RecallAttemptResultDto.builder()
                .userId(user.getUserId())
                .wordId(word.getWordId())
                .correct(isCorrect)
                .newUniqueReview(newUniqueReview)
                .demoted(demoted)
                .masteryState(mastery.getMasteryState())
                .masteryScore(mastery.getMasteryScore() != null ? mastery.getMasteryScore().intValue() : 0)
                .nextReviewAt(mastery.getNextReviewAt() != null ? mastery.getNextReviewAt().toString() : null)
                .intervalDays(mastery.getIntervalDays())
                .recallStreak(mastery.getRecallStreak())
                .lapses(mastery.getLapses())
                .uniqueReviewedCount(uniqueCount)
                .masteredCount(masteredCount)
                .message(msg)
                .build();
    }

    @Override
    @Transactional
    public MasterySummaryDto.QuizMasteryUpdateDto recordQuizAnswerOutcome(User user, VocabularyWord word, boolean correct) {
        if (user == null || user.getUserId() == null || word == null || word.getWordId() == null) {
            return null;
        }
        LocalDateTime now = LocalDateTime.now();
        UserWordMastery mastery = wordMasteryRepository.findByUserUserIdAndWordWordId(user.getUserId(), word.getWordId())
                .orElseGet(() -> {
                    UserWordMastery m = new UserWordMastery();
                    m.setUser(user);
                    m.setWord(word);
                    m.setTimesSeen(1);
                    m.setTimesFound(0);
                    m.setTimesGuessed(0);
                    m.setTimesReviewed(0);
                    m.setTimesAnsweredCorrect(0);
                    m.setMasteryScore(BigDecimal.ZERO);
                    m.setWeaknessScore(BigDecimal.ZERO);
                    m.setMasteryState("SEEN");
                    m.setIntervalDays(0);
                    m.setEaseFactor(DEFAULT_EASE);
                    m.setLapses(0);
                    m.setRecallStreak(0);
                    return m;
                });

        int prevCorrect = defaultZero(mastery.getTimesAnsweredCorrect());
        int prevStreak = defaultZero(mastery.getRecallStreak());
        int prevInterval = defaultZero(mastery.getIntervalDays());
        int prevLapses = defaultZero(mastery.getLapses());
        BigDecimal ease = mastery.getEaseFactor() != null ? mastery.getEaseFactor() : DEFAULT_EASE;
        String prevState = mastery.getMasteryState() != null ? mastery.getMasteryState().toUpperCase(Locale.ROOT) : "SEEN";

        mastery.setTimesSeen(defaultZero(mastery.getTimesSeen()) + 1);
        mastery.setLastSeenAt(now);
        mastery.setTimesReviewed(defaultZero(mastery.getTimesReviewed()) + 1);
        mastery.setLastReviewedAt(now);

        boolean demoted = false;
        boolean dueForRecall;
        int curScore = mastery.getMasteryScore() != null ? mastery.getMasteryScore().intValue() : 0;

        if (correct) {
            int nextCorrect = prevCorrect + 1;
            int nextStreak = prevStreak + 1;
            curScore = Math.min(100, curScore + 15);
            ease = ease.add(new BigDecimal("0.05")).min(MAX_EASE).setScale(2, RoundingMode.HALF_UP);

            int nextInterval;
            if (nextStreak == 1) {
                nextInterval = 1;
            } else if (nextStreak == 2) {
                nextInterval = 3;
            } else {
                int base = Math.max(3, prevInterval);
                nextInterval = Math.min(MAX_SRS_INTERVAL_DAYS,
                        Math.max(4, (int) Math.round(base * ease.doubleValue())));
            }

            mastery.setTimesAnsweredCorrect(nextCorrect);
            mastery.setRecallStreak(nextStreak);
            mastery.setEaseFactor(ease);
            mastery.setIntervalDays(nextInterval);
            mastery.setNextReviewAt(now.plusDays(nextInterval));
            mastery.setMasteryScore(BigDecimal.valueOf(curScore));

            BigDecimal weak = mastery.getWeaknessScore() != null ? mastery.getWeaknessScore() : BigDecimal.ZERO;
            mastery.setWeaknessScore(weak.subtract(BigDecimal.valueOf(2)).max(BigDecimal.ZERO));

            // Strictly preserve D-03 rule: NEVER mark MASTERED from a single Quiz answer!
            if (nextCorrect >= MASTERED_MIN_CORRECT_RECALLS && curScore >= MASTERED_SCORE_THRESHOLD) {
                mastery.setMasteryState("MASTERED");
                mastery.setLastMasteredAt(now);
            } else {
                mastery.setMasteryState("REVIEWED_CORRECT");
            }
            dueForRecall = false;
        } else {
            int nextLapses = prevLapses + 1;
            curScore = Math.max(0, curScore - 12);
            ease = ease.subtract(new BigDecimal("0.15")).max(MIN_EASE).setScale(2, RoundingMode.HALF_UP);

            mastery.setLapses(nextLapses);
            mastery.setRecallStreak(0);
            mastery.setEaseFactor(ease);
            mastery.setIntervalDays(1);
            // Make missed quiz vocabulary immediately due for Recall review!
            mastery.setNextReviewAt(now);
            mastery.setMasteryScore(BigDecimal.valueOf(curScore));

            BigDecimal weak = mastery.getWeaknessScore() != null ? mastery.getWeaknessScore() : BigDecimal.ZERO;
            mastery.setWeaknessScore(weak.add(BigDecimal.valueOf(4)));

            if ("MASTERED".equals(prevState)) {
                demoted = true;
                mastery.setMasteryState(curScore >= 30 ? "REVIEWED_CORRECT" : "FOUND");
            } else if ("REVIEWED_CORRECT".equals(prevState) && curScore < 20) {
                demoted = true;
                mastery.setMasteryState("FOUND");
            }
            dueForRecall = true;
        }

        wordMasteryRepository.save(mastery);

        String message = correct
                ? ("MASTERED".equals(mastery.getMasteryState())
                    ? "Mastery đồng bộ: \"" + word.getWordText() + "\" đạt MASTERED (ôn lại sau " + mastery.getIntervalDays() + " ngày)."
                    : "Mastery đồng bộ: \"" + word.getWordText() + "\" đã ghi nhận (lịch Recall sau " + mastery.getIntervalDays() + " ngày).")
                : ("Đã đưa \"" + word.getWordText() + "\" vào hàng đợi Recall để ôn lại ngay.");

        return MasterySummaryDto.QuizMasteryUpdateDto.builder()
                .wordId(word.getWordId())
                .wordText(word.getWordText())
                .updated(true)
                .correct(correct)
                .demoted(demoted)
                .masteryState(mastery.getMasteryState())
                .masteryScore(mastery.getMasteryScore() != null ? mastery.getMasteryScore().intValue() : 0)
                .nextReviewAt(mastery.getNextReviewAt() != null ? mastery.getNextReviewAt().toString() : null)
                .intervalDays(mastery.getIntervalDays())
                .dueForRecall(dueForRecall)
                .message(message)
                .build();
    }

    private List<String> selectRandomizedDistractors(VocabularyWord target, String targetText) {
        List<String> pool = new ArrayList<>();
        if (target.getVocabularySet() != null && target.getVocabularySet().getVocabularySetId() != null) {
            Long setId = target.getVocabularySet().getVocabularySetId();
            // D-06 / CF-20: Pull entire active set (not alphabetical Top-40) and shuffle for unbiased distractors
            List<VocabularyWord> siblings = vocabularyWordRepository.findAllActiveByVocabularySetId(setId);
            if (siblings == null || siblings.isEmpty()) {
                siblings = vocabularyWordRepository.findTop40ByVocabularySetVocabularySetIdOrderByWordTextAsc(setId);
            }
            if (siblings != null && !siblings.isEmpty()) {
                List<VocabularyWord> shuffled = new ArrayList<>(siblings);
                Collections.shuffle(shuffled, SECURE_RANDOM);
                String targetPos = target.getPartOfSpeech() != null ? target.getPartOfSpeech().trim().toLowerCase(Locale.ROOT) : "";

                // Pass 1: prefer distractors with matching part-of-speech
                for (VocabularyWord sibling : shuffled) {
                    if (pool.size() >= 2) break;
                    String cand = normalize(sibling.getWordText());
                    String sibPos = sibling.getPartOfSpeech() != null ? sibling.getPartOfSpeech().trim().toLowerCase(Locale.ROOT) : "";
                    if (!cand.isEmpty() && !cand.equals(targetText) && !pool.contains(cand)
                            && !targetPos.isEmpty() && targetPos.equals(sibPos)) {
                        pool.add(cand);
                    }
                }
                // Pass 2: fill remaining from any shuffled sibling in set
                for (VocabularyWord sibling : shuffled) {
                    if (pool.size() >= 2) break;
                    String cand = normalize(sibling.getWordText());
                    if (!cand.isEmpty() && !cand.equals(targetText) && !pool.contains(cand)) {
                        pool.add(cand);
                    }
                }
            }
        }
        List<String> fallbacks = new ArrayList<>(List.of("LEARN", "CACHE", "QUERY", "STACK", "INDEX", "TOKEN"));
        Collections.shuffle(fallbacks, SECURE_RANDOM);
        for (String fallback : fallbacks) {
            if (pool.size() >= 2) break;
            if (!fallback.equals(targetText) && !pool.contains(fallback)) {
                pool.add(fallback);
            }
        }
        return pool;
    }

    private MasterySummaryDto.MasteryWordItemDto toItemDto(UserWordMastery m, LocalDateTime now) {
        boolean due = m.getNextReviewAt() == null || !m.getNextReviewAt().isAfter(now);
        return MasterySummaryDto.MasteryWordItemDto.builder()
                .wordId(m.getWord().getWordId())
                .wordText(m.getWord().getWordText())
                .meaningVi(m.getWord().getMeaningVi())
                .meaningEn(m.getWord().getMeaningEn())
                .masteryState(m.getMasteryState())
                .timesFound(defaultZero(m.getTimesFound()))
                .timesGuessed(defaultZero(m.getTimesGuessed()))
                .timesReviewed(defaultZero(m.getTimesReviewed()))
                .timesAnsweredCorrect(defaultZero(m.getTimesAnsweredCorrect()))
                .masteryScore(m.getMasteryScore() != null ? m.getMasteryScore().intValue() : 0)
                .nextReviewAt(m.getNextReviewAt() != null ? m.getNextReviewAt().toString() : null)
                .intervalDays(defaultZero(m.getIntervalDays()))
                .easeFactor(m.getEaseFactor() != null ? m.getEaseFactor() : DEFAULT_EASE)
                .lapses(defaultZero(m.getLapses()))
                .recallStreak(defaultZero(m.getRecallStreak()))
                .dueForReview(due)
                .build();
    }

    private User requireUser(Long userId) {
        if (userId == null || userId <= 0) {
            throw new IllegalArgumentException("Thieu userId hop le");
        }
        return userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("Khong tim thay user voi id = " + userId));
    }

    private static String resolveMeaning(VocabularyWord target) {
        return target.getMeaningVi() != null && !target.getMeaningVi().isBlank()
                ? target.getMeaningVi()
                : target.getMeaningEn();
    }

    private static int defaultZero(Integer v) {
        return v != null ? v : 0;
    }

    private static String normalize(String s) {
        return s == null ? "" : s.trim().toUpperCase(Locale.ROOT).replaceAll("[^A-Z]", "");
    }

    private static String toJsonStringArray(List<String> items) {
        try {
            return OBJECT_MAPPER.writeValueAsString(items);
        } catch (Exception ex) {
            return "[]";
        }
    }

    private static List<String> parseOptionsJson(String json) {
        List<String> result = new ArrayList<>();
        if (json == null || json.isBlank()) {
            return result;
        }
        try {
            JsonNode root = OBJECT_MAPPER.readTree(json);
            if (root != null && root.isArray()) {
                for (JsonNode n : root) {
                    if (n != null && n.isString()) {
                        String norm = normalize(n.asString());
                        if (!norm.isEmpty()) {
                            result.add(norm);
                        }
                    }
                }
            }
        } catch (Exception ignored) {
            // fallback empty
        }
        return result;
    }
}
