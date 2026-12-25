package org.example.repository;

import jakarta.persistence.LockModeType;
import org.example.entity.AscensionTowerRun;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface AscensionTowerRunRepository extends JpaRepository<AscensionTowerRun, Long> {

    Optional<AscensionTowerRun> findFirstByUserUserIdAndStatusOrderByTowerRunIdDesc(Long userId, String status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from AscensionTowerRun r where r.towerRunId = :runId")
    Optional<AscensionTowerRun> findByIdForUpdate(@Param("runId") Long runId);

    @Query("select max(r.highestFloor) from AscensionTowerRun r where r.user.userId = :userId")
    Optional<Integer> findMaxHighestFloorByUserId(@Param("userId") Long userId);
}
