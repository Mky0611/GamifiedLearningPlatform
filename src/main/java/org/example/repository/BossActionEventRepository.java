package org.example.repository;

import org.example.entity.BossActionEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BossActionEventRepository extends JpaRepository<BossActionEvent, Long> {
    List<BossActionEvent> findByRaidSessionRaidSessionIdOrderByRoundNoAscBossActionEventIdAsc(Long raidSessionId);
}
