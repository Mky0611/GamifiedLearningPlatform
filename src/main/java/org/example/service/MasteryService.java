package org.example.service;

import org.example.dto.MasteryRecallRequest;
import org.example.dto.MasterySummaryDto;
import org.example.entity.User;
import org.example.entity.VocabularyWord;

import java.util.List;

public interface MasteryService {
    MasterySummaryDto getMasterySummary(Long userId);

    default List<MasterySummaryDto.MasteryWordItemDto> getDueReviews(Long userId, int limit) {
        return List.of();
    }

    MasterySummaryDto.RecallChallengeDto generateRecallChallenge(Long userId, Long wordId);

    MasterySummaryDto.RecallAttemptResultDto submitRecallAttempt(MasteryRecallRequest request);

    default MasterySummaryDto.QuizMasteryUpdateDto recordQuizAnswerOutcome(User user, VocabularyWord word, boolean correct) {
        return null;
    }
}
