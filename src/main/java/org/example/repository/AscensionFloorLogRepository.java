package org.example.repository;

import org.example.entity.AscensionFloorLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AscensionFloorLogRepository extends JpaRepository<AscensionFloorLog, Long> {

    Optional<AscensionFloorLog> findByTowerRunTowerRunIdAndFloorNo(Long towerRunId, Integer floorNo);

    List<AscensionFloorLog> findByTowerRunTowerRunIdOrderByFloorNoAsc(Long towerRunId);
}
