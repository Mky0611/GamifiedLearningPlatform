package org.example.repository;

import org.example.entity.WordSubmitEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface WordSubmitEventRepository extends JpaRepository<WordSubmitEvent, Long> {
    long countByRaidSessionRaidSessionIdAndIsValidTrue(Long raidSessionId);
    List<WordSubmitEvent> findByRaidSessionRaidSessionIdAndIsValidTrue(Long raidSessionId);
    Optional<WordSubmitEvent> findByRaidSessionRaidSessionIdAndActionId(Long raidSessionId, String actionId);
}
