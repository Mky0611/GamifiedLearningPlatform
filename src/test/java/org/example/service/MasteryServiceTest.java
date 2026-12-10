package org.example.service;

import org.example.dto.AccountLoadoutRequest;
import org.example.dto.MasteryRecallRequest;
import org.example.dto.MasterySummaryDto;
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
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MasteryServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private UserWordMasteryRepository masteryRepository;
    @Mock private VocabularyWordRepository wordRepository;
    @Mock private MasteryRecallChallengeRepository challengeRepository;
    @Mock private UserLoadoutRepository userLoadoutRepository;
    @Mock private UserStageProgressRepository stageProgressRepository;
    @Mock private GameSessionRepository gameSessionRepository;

    private MasteryServiceImpl masteryService;
    private AccountServiceImpl accountService;
    private User user;
    private VocabularyWord wordLearn;
    private UserWordMastery masteryRecord;
    private final Map<String, MasteryRecallChallenge> challenges = new LinkedHashMap<>();

    @BeforeEach
    void setUp() {
        masteryService = new MasteryServiceImpl(userRepository, masteryRepository, wordRepository, challengeRepository);
        accountService = new AccountServiceImpl(
                userRepository, userLoadoutRepository, stageProgressRepository,
                gameSessionRepository, new RpgProgressionServiceImpl(userRepository)
        );
        user = new User();
        user.setUserId(10L);

        VocabularySet set = new VocabularySet();
        set.setVocabularySetId(2L);
        wordLearn = new VocabularyWord();
        wordLearn.setWordId(101L);
        wordLearn.setWordText("LEARN");
        wordLearn.setNormalizedText("LEARN");
        wordLearn.setMeaningVi("hoc hoi");
        wordLearn.setVocabularySet(set);

        masteryRecord = null;
        challenges.clear();
        lenient().when(userRepository.findById(10L)).thenReturn(Optional.of(user));
        lenient().when(wordRepository.findById(101L)).thenReturn(Optional.of(wordLearn));
        lenient().when(masteryRepository.findByUserUserIdAndWordWordId(10L, 101L))
                .thenAnswer(i -> Optional.ofNullable(masteryRecord));
        lenient().when(masteryRepository.save(any())).thenAnswer(i -> {
            masteryRecord = i.getArgument(0);
            return masteryRecord;
        });
        lenient().when(challengeRepository.save(any())).thenAnswer(i -> {
            MasteryRecallChallenge c = i.getArgument(0);
            challenges.put(c.getChallengeId(), c);
            return c;
        });
        lenient().when(challengeRepository.findByIdForUpdate(anyString()))
                .thenAnswer(i -> Optional.ofNullable(challenges.get(i.getArgument(0))));
        lenient().when(challengeRepository.findFirstByUserUserIdAndWordWordIdAndConsumedAtIsNullAndExpiresAtAfterOrderByExpiresAtDesc(
                anyLong(), anyLong(), any(LocalDateTime.class)))
                .thenAnswer(i -> {
                    Long uid = i.getArgument(0);
                    Long wid = i.getArgument(1);
                    LocalDateTime now = i.getArgument(2);
                    return challenges.values().stream()
                            .filter(c -> c.getConsumedAt() == null
                                    && c.getUser() != null && Objects.equals(c.getUser().getUserId(), uid)
                                    && c.getWord() != null && Objects.equals(c.getWord().getWordId(), wid)
                                    && c.getExpiresAt() != null && c.getExpiresAt().isAfter(now))
                            .max(Comparator.comparing(MasteryRecallChallenge::getExpiresAt));
                });
    }

    @Test
    void recallChallengeEnforcesReuseOptionValidationExpirySingleUseAndSrsDemotion() {
        VocabularyWord distractor1 = new VocabularyWord();
        distractor1.setWordId(102L);
        distractor1.setWordText("SOLVE");
        distractor1.setPartOfSpeech("verb");
        distractor1.setVocabularySet(wordLearn.getVocabularySet());

        VocabularyWord distractor2 = new VocabularyWord();
        distractor2.setWordId(103L);
        distractor2.setWordText("BUILD");
        distractor2.setPartOfSpeech("verb");
        distractor2.setVocabularySet(wordLearn.getVocabularySet());

        wordLearn.setPartOfSpeech("verb");
        when(wordRepository.findAllActiveByVocabularySetId(2L))
                .thenReturn(List.of(wordLearn, distractor1, distractor2));

        MasterySummaryDto.RecallChallengeDto c1 = masteryService.generateRecallChallenge(10L, 101L);
        assertNotNull(c1.getChallengeId());
        assertNotNull(c1.getExpiresAt());
        assertEquals("hoc hoi", c1.getPromptMeaning());
        assertEquals(3, c1.getOptions().size());
        assertTrue(c1.getOptions().contains("LEARN"));
        assertTrue(c1.getOptions().contains("SOLVE"));
        assertTrue(c1.getOptions().contains("BUILD"));

        // CF-16: Generating again while active unconsumed challenge exists must reuse the same challengeId
        MasterySummaryDto.RecallChallengeDto c1Reused = masteryService.generateRecallChallenge(10L, 101L);
        assertEquals(c1.getChallengeId(), c1Reused.getChallengeId());
        assertEquals(1, challenges.size());

        // CF-16: Out-of-options selectedWord must be rejected with IllegalArgumentException without consuming c1
        MasteryRecallRequest outOfOptions = new MasteryRecallRequest();
        outOfOptions.setUserId(10L);
        outOfOptions.setChallengeId(c1.getChallengeId());
        outOfOptions.setWordId(101L);
        outOfOptions.setSelectedWord("WRONG");
        assertThrows(IllegalArgumentException.class, () -> masteryService.submitRecallAttempt(outOfOptions));
        assertNull(challenges.get(c1.getChallengeId()).getConsumedAt());

        // Picking a valid distractor option consumes c1 and records an SRS lapse
        String validDistractor = c1.getOptions().stream()
                .filter(opt -> !"LEARN".equals(opt))
                .findFirst().orElseThrow();
        MasteryRecallRequest wrong = new MasteryRecallRequest();
        wrong.setUserId(10L);
        wrong.setChallengeId(c1.getChallengeId());
        wrong.setWordId(101L);
        wrong.setSelectedWord(validDistractor);
        MasterySummaryDto.RecallAttemptResultDto wrongRes = masteryService.submitRecallAttempt(wrong);
        assertFalse(wrongRes.isCorrect());
        assertFalse(wrongRes.isNewUniqueReview());
        assertEquals(1, wrongRes.getLapses());
        assertEquals(0, wrongRes.getRecallStreak());
        assertEquals(1, wrongRes.getIntervalDays());
        assertNotNull(wrongRes.getNextReviewAt());

        // Single-use enforcement: reusing c1 fails
        assertThrows(IllegalStateException.class, () -> masteryService.submitRecallAttempt(wrong));

        // Issue fresh challenge c2 for first right answer -> newUniqueReview=true, interval=1d, REVIEWED_CORRECT
        MasterySummaryDto.RecallChallengeDto c2 = masteryService.generateRecallChallenge(10L, 101L);
        assertNotEquals(c1.getChallengeId(), c2.getChallengeId());
        MasteryRecallRequest right = new MasteryRecallRequest();
        right.setUserId(10L);
        right.setChallengeId(c2.getChallengeId());
        right.setWordId(101L);
        right.setSelectedWord("learn");
        when(masteryRepository.countByUserUserIdAndTimesAnsweredCorrectGreaterThan(10L, 0)).thenReturn(1L);
        MasterySummaryDto.RecallAttemptResultDto rightRes = masteryService.submitRecallAttempt(right);
        assertTrue(rightRes.isCorrect());
        assertTrue(rightRes.isNewUniqueReview());
        assertEquals("REVIEWED_CORRECT", rightRes.getMasteryState());
        assertEquals(1, rightRes.getRecallStreak());
        assertEquals(1, rightRes.getIntervalDays());

        // Expired challenge rejected
        MasterySummaryDto.RecallChallengeDto c3 = masteryService.generateRecallChallenge(10L, 101L);
        challenges.get(c3.getChallengeId()).setExpiresAt(LocalDateTime.now().minusMinutes(1));
        MasteryRecallRequest expiredReq = new MasteryRecallRequest();
        expiredReq.setUserId(10L);
        expiredReq.setChallengeId(c3.getChallengeId());
        expiredReq.setWordId(101L);
        expiredReq.setSelectedWord("learn");
        assertThrows(IllegalStateException.class, () -> masteryService.submitRecallAttempt(expiredReq));

        // Second & third verified recalls expand SRS interval (3d -> 7d+) and promote to MASTERED when score >= 50
        MasterySummaryDto.RecallChallengeDto c4 = masteryService.generateRecallChallenge(10L, 101L);
        right.setChallengeId(c4.getChallengeId());
        MasterySummaryDto.RecallAttemptResultDto secondRight = masteryService.submitRecallAttempt(right);
        assertTrue(secondRight.isCorrect());
        assertFalse(secondRight.isNewUniqueReview());
        assertEquals(2, secondRight.getRecallStreak());
        assertEquals(3, secondRight.getIntervalDays());
        assertEquals("REVIEWED_CORRECT", secondRight.getMasteryState()); // score 40 < 50

        MasterySummaryDto.RecallChallengeDto c5 = masteryService.generateRecallChallenge(10L, 101L);
        right.setChallengeId(c5.getChallengeId());
        MasterySummaryDto.RecallAttemptResultDto thirdRight = masteryService.submitRecallAttempt(right);
        assertTrue(thirdRight.isCorrect());
        assertEquals("MASTERED", thirdRight.getMasteryState()); // score 60 >= 50 & correct >= 2
        assertEquals(3, thirdRight.getRecallStreak());
        assertTrue(thirdRight.getIntervalDays() >= 7);

        // D-03: Failed recall on a MASTERED word must demote state and reset SRS streak/interval
        MasterySummaryDto.RecallChallengeDto c6 = masteryService.generateRecallChallenge(10L, 101L);
        String c6Distractor = c6.getOptions().stream().filter(opt -> !"LEARN".equals(opt)).findFirst().orElseThrow();
        wrong.setChallengeId(c6.getChallengeId());
        wrong.setSelectedWord(c6Distractor);
        MasterySummaryDto.RecallAttemptResultDto demotedRes = masteryService.submitRecallAttempt(wrong);
        assertFalse(demotedRes.isCorrect());
        assertTrue(demotedRes.isDemoted());
        assertNotEquals("MASTERED", demotedRes.getMasteryState());
        assertEquals("REVIEWED_CORRECT", masteryRecord.getMasteryState());
        assertEquals(0, demotedRes.getRecallStreak());
        assertEquals(1, demotedRes.getIntervalDays());
        assertEquals(2, demotedRes.getLapses());
    }

    @Test
    void dueReviewsQueueReturnsDueItemsAndSummaryCountsDueWords() {
        UserWordMastery dueWord = new UserWordMastery();
        dueWord.setUser(user);
        dueWord.setWord(wordLearn);
        dueWord.setMasteryState("REVIEWED_CORRECT");
        dueWord.setTimesFound(1);
        dueWord.setTimesAnsweredCorrect(1);
        dueWord.setMasteryScore(BigDecimal.valueOf(30));
        dueWord.setIntervalDays(1);
        dueWord.setEaseFactor(new BigDecimal("2.50"));
        dueWord.setRecallStreak(1);
        dueWord.setLapses(0);
        dueWord.setNextReviewAt(LocalDateTime.now().minusHours(2));

        when(masteryRepository.findDueForReview(eq(10L), any(LocalDateTime.class)))
                .thenReturn(List.of(dueWord));
        when(masteryRepository.findByUserUserIdOrderByLastSeenAtDesc(10L))
                .thenReturn(List.of(dueWord));

        List<MasterySummaryDto.MasteryWordItemDto> dueItems = masteryService.getDueReviews(10L, 10);
        assertEquals(1, dueItems.size());
        assertTrue(dueItems.get(0).isDueForReview());
        assertEquals(1, dueItems.get(0).getIntervalDays());

        MasterySummaryDto summary = masteryService.getMasterySummary(10L);
        assertEquals(1, summary.getDueReviewCount());
    }

    @Test
    void recallEnforcesOwnershipWordIdMatchAndIsolatesDueQueuesAcrossUsers() {
        User otherUser = new User();
        otherUser.setUserId(20L);
        when(userRepository.findById(20L)).thenReturn(Optional.of(otherUser));

        when(wordRepository.findAllActiveByVocabularySetId(2L)).thenReturn(List.of(wordLearn));
        MasterySummaryDto.RecallChallengeDto c1 = masteryService.generateRecallChallenge(10L, 101L);

        // C4 #8: Submitting another user's challenge fails with SecurityException
        MasteryRecallRequest wrongUserReq = new MasteryRecallRequest();
        wrongUserReq.setUserId(20L);
        wrongUserReq.setChallengeId(c1.getChallengeId());
        wrongUserReq.setWordId(101L);
        wrongUserReq.setSelectedWord("LEARN");
        assertThrows(SecurityException.class, () -> masteryService.submitRecallAttempt(wrongUserReq));
        assertNull(challenges.get(c1.getChallengeId()).getConsumedAt());

        // C4 #9: Mismatched wordId rejected without consuming challenge
        MasteryRecallRequest wrongWordReq = new MasteryRecallRequest();
        wrongWordReq.setUserId(10L);
        wrongWordReq.setChallengeId(c1.getChallengeId());
        wrongWordReq.setWordId(999L);
        wrongWordReq.setSelectedWord("LEARN");
        assertThrows(IllegalArgumentException.class, () -> masteryService.submitRecallAttempt(wrongWordReq));
        assertNull(challenges.get(c1.getChallengeId()).getConsumedAt());

        // C4 #12: Due queues of two distinct users stay strictly isolated
        UserWordMastery dueUser10 = new UserWordMastery();
        dueUser10.setUser(user);
        dueUser10.setWord(wordLearn);
        dueUser10.setMasteryState("FOUND");
        dueUser10.setNextReviewAt(LocalDateTime.now().minusMinutes(5));

        VocabularyWord wordOther = new VocabularyWord();
        wordOther.setWordId(202L);
        wordOther.setWordText("KERNEL");
        wordOther.setMeaningVi("nhan he thong");
        UserWordMastery dueUser20 = new UserWordMastery();
        dueUser20.setUser(otherUser);
        dueUser20.setWord(wordOther);
        dueUser20.setMasteryState("FOUND");
        dueUser20.setNextReviewAt(LocalDateTime.now().minusMinutes(5));

        when(masteryRepository.findDueForReview(eq(10L), any(LocalDateTime.class))).thenReturn(List.of(dueUser10));
        when(masteryRepository.findDueForReview(eq(20L), any(LocalDateTime.class))).thenReturn(List.of(dueUser20));

        List<MasterySummaryDto.MasteryWordItemDto> due10 = masteryService.getDueReviews(10L, 20);
        List<MasterySummaryDto.MasteryWordItemDto> due20 = masteryService.getDueReviews(20L, 20);
        assertEquals(List.of(101L), due10.stream().map(MasterySummaryDto.MasteryWordItemDto::getWordId).toList());
        assertEquals(List.of(202L), due20.stream().map(MasterySummaryDto.MasteryWordItemDto::getWordId).toList());
    }

    @Test
    void saveLoadoutRejectsInvalidUserIdWithoutFallbackToFirstUser() {
        when(userRepository.findById(999L)).thenReturn(Optional.empty());
        AccountLoadoutRequest req = new AccountLoadoutRequest();
        req.setUserId(999L);
        req.setUnitCode("warrior");
        req.setAvatarCode("avatar1");

        assertThrows(IllegalArgumentException.class, () -> accountService.saveLoadout(req));
    }
}
