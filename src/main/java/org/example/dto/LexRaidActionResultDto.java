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
public class LexRaidActionResultDto {
    private boolean accepted;
    private String actionType;
    private String submittedWord;
    private String normalizedWord;
    private Long vocabularyWordId;
    private Integer damageDealt;
    private Integer shieldDamage;
    private Integer manaGain;
    private Integer scoreGain;
    private Integer comboAfter;
    private Integer bossHpRemaining;
    private Integer bossShieldRemaining;
    private Integer rageValue;
    private String raidStatus;
    private String resultCode;
    private String rejectionReason;
    private String clueProgressJson;
    private List<String> unlockedClues;
    private Integer activeCoreIndex;
    private Long activeStageCoreWordId;
    @com.fasterxml.jackson.annotation.JsonInclude(com.fasterxml.jackson.annotation.JsonInclude.Include.NON_NULL)
    private String activeCoreWord;
    private Integer activeCoreWordLength;
    private String activeCoreWordMask;
    private String activeClueText;
    private boolean coreSolved;
    private String wordCategory;
    private boolean topicBonusApplied;
    private Integer bonusDamage;
    private Integer manaAfter;
    private boolean hasMeaningCard;
    private List<LexRaidCoreWordDto> coreWords;
    private List<List<String>> board;
    private LexRaidSessionDto session;
    private Integer playerHp;
    private Integer playerMaxHp;
    private Integer waveIndex;
    private Integer totalWaves;
    private Integer previousWaveIndex;
    private boolean waveAdvanced;
    private Integer currentRound;
    private Integer maxTurns;
    private Integer remainingTurns;
    private String bossActionType;
    private Integer bossDamageToPlayer;
    private String defeatedBy;
    private List<Integer> hitDamages;
    private String statusApplied;
    private java.util.Map<String, Integer> skillCooldowns;
    private String animationProfile;
    private Integer skillLevel;
    private Integer healHp;
    private String currentEnemyCode;
    private String currentEnemyName;
    private boolean replayed;
    private String morphologyForm;
    private boolean morphologyVerified;
    private String morphologyRoot;
    private String morphologyEffectCode;
    private String morphologyEffectLabel;
    private Integer morphologyBonusDamage;
    private String bossMechanicCode;
    private String bossMechanicName;
    private String bossMechanicState;
    private String bossMechanicHint;
    private String bossMechanicEvent;
}
