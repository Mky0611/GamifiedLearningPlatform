package org.example.service;

import org.example.dto.QuizSessionStartRequest;
import org.example.dto.VolcardPageDto;
import org.example.dto.VolcardTopicDto;
import org.example.entity.*;
import org.example.repository.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class VolcardAndQuizHardeningTest {

    @Mock private VocabularyTopicRepository topicRepository;
    @Mock private VocabularySetRepository setRepository;
    @Mock private VocabularyWordRepository wordRepository;

    @Mock private QuestionSetRepository questionSetRepository;
    @Mock private QuestionRepository questionRepository;
    @Mock private AnswerRepository answerRepository;
    @Mock private UserRepository userRepository;
    @Mock private GameRepository gameRepository;
    @Mock private GameModeRepository gameModeRepository;
    @Mock private GameSessionRepository gameSessionRepository;
    @Mock private QuizAttemptRepository quizAttemptRepository;
    @Mock private RpgProgressionService rpgProgressionService;

    @Test
    void volcardHidesEmptyTopicsRejectsInactiveSetsAndPaginatesInDb() {
        VocabularyTopic activeTopic = new VocabularyTopic();
        activeTopic.setTopicId(1L);
        activeTopic.setCode("IT_CORE");
        activeTopic.setName("IT Core");
        activeTopic.setIsActive(true);

        VocabularyTopic emptyTopic = new VocabularyTopic();
        emptyTopic.setTopicId(2L);
        emptyTopic.setCode("EMPTY_TOPIC");
        emptyTopic.setName("Empty Topic");
        emptyTopic.setIsActive(true);

        VocabularySet activeSet = new VocabularySet();
        activeSet.setVocabularySetId(10L);
        activeSet.setTitle("Backend Terms");
        activeSet.setTopic(activeTopic);
        activeSet.setDifficulty("MEDIUM");
        activeSet.setIsActive(true);

        VocabularySet inactiveSet = new VocabularySet();
        inactiveSet.setVocabularySetId(11L);
        inactiveSet.setTitle("Archived Set");
        inactiveSet.setTopic(activeTopic);
        inactiveSet.setIsActive(false);

        when(topicRepository.findAll()).thenReturn(List.of(activeTopic, emptyTopic));
        when(setRepository.findByTopicTopicIdOrderByTitleAsc(1L)).thenReturn(List.of(activeSet, inactiveSet));
        when(setRepository.findByTopicTopicIdOrderByTitleAsc(2L)).thenReturn(List.of());
        when(wordRepository.countActiveWordsByTopicId(1L)).thenReturn(25L);
        when(wordRepository.countActiveWordsByTopicId(2L)).thenReturn(0L);

        VolcardServiceImpl service = new VolcardServiceImpl(topicRepository, setRepository, wordRepository);
        List<VolcardTopicDto> topics = service.getTopics();
        assertEquals(1, topics.size());
        assertEquals("IT_CORE", topics.get(0).getCode());
        assertEquals(1L, topics.get(0).getTotalSets());
        assertEquals(25L, topics.get(0).getTotalWords());

        // Inactive set rejected in getCards
        when(setRepository.findById(11L)).thenReturn(Optional.of(inactiveSet));
        assertThrows(IllegalArgumentException.class, () -> service.getCards(11L, 0, 20, null, null));

        // Active set delegates CEFR/search/offset directly to DB Pageable query
        VocabularyWord w = new VocabularyWord();
        w.setWordId(100L);
        w.setVocabularySet(activeSet);
        w.setWordText("socket");
        w.setNormalizedText("SOCKET");
        w.setLevelCefr("B2");
        w.setIsActive(true);

        when(setRepository.findById(10L)).thenReturn(Optional.of(activeSet));
        when(wordRepository.searchActiveWordsBySetId(eq(10L), eq("EXACT"), eq("B2"), eq("%sock%"), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(w), new OffsetBasedPageRequest(5, 1, null), 12L));

        VolcardPageDto page = service.getCards(10L, 5, 1, "b2", "sock");
        assertEquals(12L, page.getTotal());
        assertEquals(1, page.getCards().size());
        assertEquals("socket", page.getCards().get(0).getWordText());

        ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        verify(wordRepository).searchActiveWordsBySetId(eq(10L), eq("EXACT"), eq("B2"), eq("%sock%"), pageableCaptor.capture());
        assertEquals(5L, pageableCaptor.getValue().getOffset());
        assertEquals(1, pageableCaptor.getValue().getPageSize());
        verify(wordRepository, never()).findByVocabularySetVocabularySetIdOrderByWordTextAsc(anyLong());
    }

    @Test
    void quizRejectsInactiveSetAndAutoAbandonsPriorOpenSession() {
        QuizServiceImpl quizService = new QuizServiceImpl(
                questionSetRepository, questionRepository, answerRepository,
                userRepository, gameRepository, gameModeRepository,
                gameSessionRepository, quizAttemptRepository, rpgProgressionService
        );

        QuestionSet inactiveSet = new QuestionSet();
        inactiveSet.setQuestionSetId(99L);
        inactiveSet.setStatus("ARCHIVED");
        when(questionSetRepository.findById(99L)).thenReturn(Optional.of(inactiveSet));
        assertThrows(IllegalArgumentException.class, () -> quizService.getQuestionSetDetail(99L));

        User user = new User();
        user.setUserId(5L);
        QuestionSet activeSet = new QuestionSet();
        activeSet.setQuestionSetId(10L);
        activeSet.setStatus("ACTIVE");
        activeSet.setTotalQuestions(5);

        Game game = new Game();
        game.setGameId(2L);
        game.setCode("QUIZ");
        game.setStatus("ACTIVE");

        GameMode mode = new GameMode();
        mode.setGame(game);
        mode.setCode("STANDARD");

        GameSession stale = new GameSession();
        stale.setGameSessionId(40L);
        stale.setStatus("IN_PROGRESS");

        when(userRepository.findById(5L)).thenReturn(Optional.of(user));
        when(questionSetRepository.findById(10L)).thenReturn(Optional.of(activeSet));
        when(gameRepository.findByStatusOrderByNameAsc("ACTIVE")).thenReturn(List.of(game));
        when(gameModeRepository.findByGame_CodeAndCodeIgnoreCase("QUIZ", "STANDARD")).thenReturn(Optional.of(mode));
        when(gameSessionRepository.findByUserUserIdAndGameCodeIgnoreCaseAndStatus(5L, "QUIZ", "IN_PROGRESS"))
                .thenReturn(List.of(stale));
        when(gameSessionRepository.save(any(GameSession.class))).thenAnswer(inv -> {
            GameSession gs = inv.getArgument(0);
            gs.setGameSessionId(41L);
            return gs;
        });
        when(questionRepository.findByQuestionSetQuestionSetIdAndStatusOrderByOrderNoAsc(10L, "ACTIVE"))
                .thenReturn(List.of());

        QuizSessionStartRequest req = new QuizSessionStartRequest();
        req.setUserId(5L);
        req.setQuestionSetId(10L);

        var started = quizService.startSession(req);
        assertEquals(41L, started.getGameSessionId());
        assertEquals("ABANDONED", stale.getStatus());
        assertNotNull(stale.getEndedAt());
        verify(gameSessionRepository).saveAll(List.of(stale));
    }
}
