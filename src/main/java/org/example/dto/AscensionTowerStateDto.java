package org.example.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AscensionTowerStateDto {
    private Long runId;
    private String heroCode;
    private Integer currentFloor;
    private Integer highestFloor;
    private Integer maxFloors;
    private Integer ascensionGauge;
    private Integer ascendedTurnsLeft;
    private String cefrTier;
    private String tierLabel;
    private String status;
    private List<String> activeBlessings;
    private List<String> offeredBlessings;
}
