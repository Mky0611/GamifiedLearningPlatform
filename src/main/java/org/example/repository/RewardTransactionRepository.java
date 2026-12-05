package org.example.repository;

import org.example.entity.RewardTransaction;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RewardTransactionRepository extends JpaRepository<RewardTransaction, Long> {
    List<RewardTransaction> findByUserUserIdOrderByCreatedAtDesc(Long userId);
    long countByUserUserIdAndSourceType(Long userId, String sourceType);
    boolean existsBySourceTypeAndSourceId(String sourceType, Long sourceId);
}
