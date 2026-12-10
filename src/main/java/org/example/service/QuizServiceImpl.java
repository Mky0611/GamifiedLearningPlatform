package org.example.service;

import lombok.RequiredArgsConstructor;
import org.example.dto.*;
import org.example.entity.*;
import org.example.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class QuizServiceImpl implements QuizService {

    private static final String ACTIVE = "ACTIVE";
    private static final String IN_PROGRESS = "IN_PROGRESS";
    private static final String COMPLETED = "COMPLETED";
    private static final String QUIZ_GAME_CODE = "QUIZ";
    private static final String QUIZ_MODE_CODE = "STANDARD";

    private final QuestionSetRepository questionSetRepository;
    private final QuestionRepository questionRepository;
    private final AnswerRepository answerRepository;
    private final UserRepository userRepository;
    private final GameRepository gameRepository;
    private final GameModeRepository gameModeRepository;
    private final GameSessionRepository gameSessionRepository;
    private final QuizAttemptRepository quizAttemptRepository;
    private final RpgProgressionService rpgProgressionService;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private RewardTransactionRepository rewardTransactionRepository;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private MasteryService masteryService;

    public void setMasteryService(MasteryService masteryService) {
        this.masteryService = masteryService;
    }

    @Override
    @Transactional(readOnly = true)
    public List<QuizSetDto> getActiveQuestionSets() {
        return questionSetRepository.findByStatusOrderByQuestionSetIdAsc(ACTIVE).stream()
                .map(this::toSetDto)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public QuizSessionDto getQuestionSetDetail(Long questionSetId) {
        QuestionSet questionSet = questionSetRepository.findById(questionSetId)
                .orElseThrow(() -> new IllegalArgumentException("Khong tim thay question set voi id = " + questionSetId));
        if (!ACTIVE.equalsIgnoreCase(questionSet.getStatus())) {
            throw new IllegalArgumentException("Bo cau hoi hien khong hoat dong");
        }
        return QuizSessionDto.builder()
                .questionSetId(questionSet.getQuestionSetId())
                .status(questionSet.getStatus())
                .totalQuestions(questionSet.getTotalQuestions())
                .answeredCount(0)
                .questions(loadQuestions(questionSet.getQuestionSetId()))
                .build();
    }

    @Override
    @Transactional
    public QuizSessionDto startSession(QuizSessionStartRequest request) {
        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new IllegalArgumentException("Khong tim thay user voi id = " + request.getUserId()));
        QuestionSet questionSet = questionSetRepository.findById(request.getQuestionSetId())
                .orElseThrow(() -> new IllegalArgumentException("Khong tim thay question set voi id = " + request.getQuestionSetId()));
        if (!ACTIVE.equalsIgnoreCase(questionSet.getStatus())) {
            throw new IllegalArgumentException("Bo cau hoi hien khong hoat dong");
        }

        Game game = gameRepository.findByStatusOrderByNameAsc(ACTIVE).stream()
                .filter(g -> QUIZ_GAME_CODE.equalsIgnoreCase(g.getCode()))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("DB chua co game QUIZ"));

        GameMode gameMode = gameModeRepository.findByGame_CodeAndCodeIgnoreCase(game.getCode(), QUIZ_MODE_CODE)
                .orElseGet(() -> gameModeRepository.findAll().stream()
                        .filter(gm -> gm.getGame().getGameId().equals(game.getGameId()))
                        .findFirst()
                        .orElseThrow(() -> new IllegalArgumentException("DB chua co game mode cho QUIZ")));

        // Enforce max 1 open QUIZ session per user (D-15 / CF-09): auto-abandon stale IN_PROGRESS sessions
        List<GameSession> openQuizSessions = gameSessionRepository
                .findByUserUserIdAndGameCodeIgnoreCaseAndStatus(user.getUserId(), QUIZ_GAME_CODE, IN_PROGRESS);
        if (openQuizSessions != null && !openQuizSessions.isEmpty()) {
            LocalDateTime now = LocalDateTime.now();
            for (GameSession stale : openQuizSessions) {
                stale.setStatus("ABANDONED");
                stale.setResultCode(null);
                stale.setEndedAt(now);
            }
            gameSessionRepository.saveAll(openQuizSessions);
        }

        GameSession session = new GameSession();
        session.setUser(user);
        session.setGame(game);
        session.setGameMode(gameMode);
        session.setContentPackage(questionSet.getContentPackage());
        session.setStatus(IN_PROGRESS);
        session.setScoreTotal(0);
        session.setXpEarned(0);
        session.setCoinsEarned(0);
        session.setMetadataJson("{\"mode\":\"quiz\",\"questionSetId\":" + questionSet.getQuestionSetId() + "}");
        session = gameSessionRepository.save(session);

        return QuizSessionDto.builder()
                .gameSessionId(session.getGameSessionId())
                .questionSetId(questionSet.getQuestionSetId())
                .userId(user.getUserId())
                .status(session.getStatus())
                .scoreTotal(0)
                .xpEarned(0)
                .totalQuestions(questionSet.getTotalQuestions())
                .answeredCount(0)
                .questions(loadQuestions(questionSet.getQuestionSetId()))
                .build();
    }

    @Override
    @Transactional
    public QuizSubmitAnswerResultDto submitAnswer(Long gameSessionId, QuizSubmitAnswerRequest request) {
        return submitAnswer(gameSessionId, request, null);
    }

    @Override
    @Transactional
    public QuizSubmitAnswerResultDto submitAnswer(Long gameSessionId, QuizSubmitAnswerRequest request, Long callerUserId) {
        GameSession session = gameSessionRepository.findByIdForUpdate(gameSessionId)
                .orElseGet(() -> gameSessionRepository.findById(gameSessionId)
                        .orElseThrow(() -> new IllegalArgumentException("Khong tim thay game session voi id = " + gameSessionId)));
        if (callerUserId != null && session.getUser() != null && !java.util.Objects.equals(session.getUser().getUserId(), callerUserId)) {
            throw new SecurityException("Khong co quyen nop bai cho quiz session cua user khac.");
        }
        if (!IN_PROGRESS.equalsIgnoreCase(session.getStatus())) {
            throw new IllegalArgumentException("Game session da ket thuc hoac da bi huy (" + session.getStatus() + ")");
        }
        if (quizAttemptRepository.existsByGameSessionGameSessionIdAndQuestionQuestionId(gameSessionId, request.getQuestionId())) {
            throw new IllegalArgumentException("Cau hoi nay da duoc tra loi trong session hien tai");
        }

        Question question = questionRepository.findById(request.getQuestionId())
                .orElseThrow(() -> new IllegalArgumentException("Khong tim thay question voi id = " + request.getQuestionId()));

        Long expectedSetId = extractQuestionSetId(session.getMetadataJson());
        if (expectedSetId != null && (question.getQuestionSet() == null || !expectedSetId.equals(question.getQuestionSet().getQuestionSetId()))) {
            throw new IllegalArgumentException("Cau hoi khong thuoc ve QuestionSet cua phien quiz hien tai");
        }

        Answer correctAnswer = answerRepository.findFirstByQuestionQuestionIdAndIsCorrectTrue(question.getQuestionId())
                .orElseThrow(() -> new IllegalArgumentException("Question chua co dap an dung"));

        Answer selected = null;
        boolean correct = false;
        if (request.getSelectedAnswerId() != null) {
            selected = answerRepository.findById(request.getSelectedAnswerId())
                    .orElseThrow(() -> new IllegalArgumentException("Khong tim thay answer voi id = " + request.getSelectedAnswerId()));
            if (selected.getQuestion() == null || !question.getQuestionId().equals(selected.getQuestion().getQuestionId())) {
                throw new IllegalArgumentException("Dap an duoc chon khong thuoc ve cau hoi nay");
            }
            correct = Boolean.TRUE.equals(selected.getIsCorrect());
        } else if (request.getAnswerTextRaw() != null) {
            correct = request.getAnswerTextRaw().trim().equalsIgnoreCase(correctAnswer.getAnswerText().trim());
        }

        int points = correct ? defaultInt(question.getPointsBase(), 10) : 0;

        QuizAttempt attempt = new QuizAttempt();
        attempt.setGameSession(session);
        attempt.setQuestion(question);
        attempt.setSelectedAnswer(selected);
        attempt.setAnswerTextRaw(blankToNull(request.getAnswerTextRaw()));
        attempt.setIsCorrect(correct);
        attempt.setResponseTimeMs(request.getResponseTimeMs());
        attempt.setPointsEarned(points);
        try {
            quizAttemptRepository.save(attempt);
        } catch (org.springframework.dao.DataIntegrityViolationException duplicateAttempt) {
            throw new IllegalArgumentException("Cau hoi nay da duoc tra loi trong session hien tai");
        }

        // V1 Feature B: Update linked VocabularyWord SM-2 mastery once per unique quiz attempt
        MasterySummaryDto.QuizMasteryUpdateDto masteryUpdate = null;
        if (masteryService != null && question.getWord() != null && session.getUser() != null) {
            masteryUpdate = masteryService.recordQuizAnswerOutcome(session.getUser(), question.getWord(), correct);
        }

        int answeredCount = (int) quizAttemptRepository.countByGameSessionGameSessionId(gameSessionId);
        int updatedScore = defaultInt(session.getScoreTotal(), 0) + points;
        session.setScoreTotal(updatedScore);

        QuestionSet questionSet = question.getQuestionSet();
        int finalXp = 0;
        int finalCoins = 0;
        boolean levelUpOccurred = false;
        int newLevel = 1;
        int newXpTotal = 0;
        int newCoins = 0;

        if (answeredCount >= defaultInt(questionSet.getTotalQuestions(), 0)) {
            session.setStatus(COMPLETED);
            session.setResultCode("WON");
            session.setEndedAt(LocalDateTime.now());
            if (session.getStartedAt() != null) {
                session.setDurationSec((int) Math.max(0, Duration.between(session.getStartedAt(), LocalDateTime.now()).getSeconds()));
            }

            finalXp = rpgProgressionService.calculateQuizXp(updatedScore);
            finalCoins = rpgProgressionService.calculateQuizCoins(updatedScore);
            session.setXpEarned(finalXp);
            session.setCoinsEarned(finalCoins);

            User user = session.getUser();
            if (user != null) {
                UserRewardResultDto rewardResult = rpgProgressionService.applyReward(user, finalXp, finalCoins);
                levelUpOccurred = rewardResult.isLevelUpOccurred();
                newLevel = rewardResult.getNewLevel();
                newXpTotal = rewardResult.getNewXpTotal();
                newCoins = rewardResult.getNewCoins();
                if (rewardTransactionRepository != null
                        && (finalXp > 0 || finalCoins > 0)
                        && !rewardTransactionRepository.existsBySourceTypeAndSourceId("QUIZ_COMPLETE", session.getGameSessionId())) {
                    RewardTransaction tx = new RewardTransaction();
                    tx.setUser(user);
                    tx.setSourceType("QUIZ_COMPLETE");
                    tx.setSourceId(session.getGameSessionId());
                    tx.setXpDelta(finalXp);
                    tx.setCoinDelta(finalCoins);
                    tx.setDescription("Hoan thanh Quiz #" + questionSet.getQuestionSetId() + " (" + updatedScore + " diem)");
                    try {
                        rewardTransactionRepository.save(tx);
                    } catch (org.springframework.dao.DataIntegrityViolationException ignoredDuplicate) {
                        // DB unique constraint UQ_reward_transactions_source guarantees idempotency under contention
                    }
                }
            }
        } else {
            session.setXpEarned(rpgProgressionService.calculateQuizXp(updatedScore));
            session.setCoinsEarned(rpgProgressionService.calculateQuizCoins(updatedScore));
        }
        gameSessionRepository.save(session);

        return QuizSubmitAnswerResultDto.builder()
                .correct(correct)
                .questionId(question.getQuestionId())
                .selectedAnswerId(selected != null ? selected.getAnswerId() : null)
                .correctAnswerId(correctAnswer.getAnswerId())
                .pointsEarned(points)
                .updatedScore(updatedScore)
                .answeredCount(answeredCount)
                .totalQuestions(questionSet.getTotalQuestions())
                .sessionStatus(session.getStatus())
                .xpEarned(finalXp)
                .coinsEarned(finalCoins)
                .levelUpOccurred(levelUpOccurred)
                .newLevel(newLevel)
                .newXpTotal(newXpTotal)
                .newCoins(newCoins)
                .linkedWordId(masteryUpdate != null ? masteryUpdate.getWordId() : (question.getWord() != null ? question.getWord().getWordId() : null))
                .linkedWordText(masteryUpdate != null ? masteryUpdate.getWordText() : (question.getWord() != null ? question.getWord().getWordText() : null))
                .masteryUpdated(masteryUpdate != null && masteryUpdate.isUpdated())
                .masteryState(masteryUpdate != null ? masteryUpdate.getMasteryState() : null)
                .masteryScore(masteryUpdate != null ? masteryUpdate.getMasteryScore() : null)
                .nextReviewAt(masteryUpdate != null ? masteryUpdate.getNextReviewAt() : null)
                .intervalDays(masteryUpdate != null ? masteryUpdate.getIntervalDays() : null)
                .dueForRecall(masteryUpdate != null && masteryUpdate.isDueForRecall())
                .masteryMessage(masteryUpdate != null ? masteryUpdate.getMessage() : null)
                .build();
    }

    private List<QuizQuestionDto> loadQuestions(Long questionSetId) {
        return questionRepository.findByQuestionSetQuestionSetIdAndStatusOrderByOrderNoAsc(questionSetId, ACTIVE).stream()
                .map(q -> QuizQuestionDto.builder()
                        .questionId(q.getQuestionId())
                        .questionType(q.getQuestionType())
                        .questionText(q.getQuestionText())
                        .difficulty(q.getDifficulty())
                        .pointsBase(q.getPointsBase())
                        .orderNo(q.getOrderNo())
                        .wordId(q.getWord() != null ? q.getWord().getWordId() : null)
                        .wordText(q.getWord() != null ? q.getWord().getWordText() : null)
                        .options(answerRepository.findByQuestionQuestionIdOrderByAnswerOrderAsc(q.getQuestionId()).stream()
                                .map(a -> QuizAnswerOptionDto.builder()
                                        .answerId(a.getAnswerId())
                                        .answerText(a.getAnswerText())
                                        .answerOrder(a.getAnswerOrder())
                                        .build())
                                .toList())
                        .build())
                .toList();
    }

    private QuizSetDto toSetDto(QuestionSet qs) {
        return QuizSetDto.builder()
                .questionSetId(qs.getQuestionSetId())
                .contentPackageId(qs.getContentPackage() != null ? qs.getContentPackage().getContentPackageId() : null)
                .title(qs.getTitle())
                .description(qs.getDescription())
                .totalQuestions(qs.getTotalQuestions())
                .timeLimitSec(qs.getTimeLimitSec())
                .status(qs.getStatus())
                .build();
    }

    private int defaultInt(Integer value, int fallback) {
        return value != null ? value : fallback;
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value;
    }

    private Long extractQuestionSetId(String metadataJson) {
        if (metadataJson == null || metadataJson.isBlank()) {
            return null;
        }
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("\"questionSetId\"\\s*:\\s*(\\d+)").matcher(metadataJson);
        if (m.find()) {
            return Long.parseLong(m.group(1));
        }
        return null;
    }
}
