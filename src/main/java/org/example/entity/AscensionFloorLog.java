package org.example.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@Entity
@Table(name = "ascension_floor_logs", uniqueConstraints = {
        @UniqueConstraint(name = "UQ_ascension_floor_run_floor", columnNames = {"tower_run_id", "floor_no"})
})
public class AscensionFloorLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "floor_log_id")
    private Long floorLogId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tower_run_id", nullable = false)
    private AscensionTowerRun towerRun;

    @Column(name = "floor_no", nullable = false)
    private Integer floorNo;

    @Column(name = "blessing_chosen", length = 64)
    private String blessingChosen;

    @Column(name = "boss_code", length = 64)
    private String bossCode;

    @Column(name = "score_earned", nullable = false)
    private Integer scoreEarned = 0;

    @Column(name = "cleared_at", insertable = false, updatable = false)
    private LocalDateTime clearedAt;
}
