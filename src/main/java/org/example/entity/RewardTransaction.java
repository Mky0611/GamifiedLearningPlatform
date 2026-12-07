package org.example.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@Entity
@Table(
        name = "reward_transactions",
        uniqueConstraints = @UniqueConstraint(
                name = "UQ_reward_transactions_source",
                columnNames = {"source_type", "source_id"}
        )
)
public class RewardTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "reward_transaction_id")
    private Long rewardTransactionId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "source_type", nullable = false, length = 50)
    private String sourceType;

    @Column(name = "source_id")
    private Long sourceId;

    @Column(name = "xp_delta", nullable = false)
    private Integer xpDelta = 0;

    @Column(name = "coin_delta", nullable = false)
    private Integer coinDelta = 0;

    @Column(name = "description", length = 255)
    private String description;

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;
}
