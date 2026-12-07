package org.example.repository;

import org.example.entity.UserWordMastery;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface UserWordMasteryRepository extends JpaRepository<UserWordMastery, Long> {
    Optional<UserWordMastery> findByUserUserIdAndWordWordId(Long userId, Long wordId);
    List<UserWordMastery> findByUserUserIdOrderByLastSeenAtDesc(Long userId);
    long countByUserUserIdAndTimesAnsweredCorrectGreaterThan(Long userId, Integer count);
    long countByUserUserIdAndTimesFoundGreaterThan(Long userId, Integer count);
    long countByUserUserIdAndMasteryStateIgnoreCase(Long userId, String masteryState);

    @Query("""
            select m
            from UserWordMastery m
            join fetch m.word w
            where m.user.userId = :userId
              and (m.nextReviewAt is null or m.nextReviewAt <= :now)
            order by coalesce(m.nextReviewAt, m.lastSeenAt) asc, m.weaknessScore desc
            """)
    List<UserWordMastery> findDueForReview(@Param("userId") Long userId, @Param("now") LocalDateTime now);
}
