package org.example.repository;

import org.example.entity.BossActionEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BossActionEventRepository extends JpaRepository<BossActionEvent, Long> {
    List<BossActionEvent> findByRaidSessionRaidSessionIdOrderByRoundNoAscBossActionEventIdAsc(Long raidSessionId);

    Optional<BossActionEvent> findByRaidSessionRaidSessionIdAndActionId(Long raidSessionId, String actionId);
}
