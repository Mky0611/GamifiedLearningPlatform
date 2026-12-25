package org.example.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LexRaidAscendUltimateResultDto {
    private boolean accepted;
    private boolean replayed;
    private String actionId;
    private String heroCode;
    private String skillCode;
    private Integer damageDealt;
    private Integer shieldDamage;
    private Integer ascendedTurnsLeft;
    private Integer ascensionGaugeAfter;
    private Integer bossHpRemaining;
    private Integer bossShieldRemaining;
    private String raidStatus;
    private boolean waveAdvanced;
    private Integer waveIndex;
    private String rejectionReason;
    private LexRaidSessionDto session;
}
