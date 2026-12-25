package org.example.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@Entity
@Table(name = "ascension_tower_runs")
public class AscensionTowerRun {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "tower_run_id")
    private Long towerRunId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "hero_code", nullable = false, length = 32)
    private String heroCode = "warrior";

    @Column(name = "current_floor", nullable = false)
    private Integer currentFloor = 1;

    @Column(name = "highest_floor", nullable = false)
    private Integer highestFloor = 1;

    @Column(name = "ascension_gauge", nullable = false)
    private Integer ascensionGauge = 0;

    @Column(name = "ascended_turns_left", nullable = false)
    private Integer ascendedTurnsLeft = 0;

    @Column(name = "active_blessings_json", length = 1024)
    private String activeBlessingsJson;

    @Column(name = "status", nullable = false, length = 20)
    private String status = "ACTIVE";

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
