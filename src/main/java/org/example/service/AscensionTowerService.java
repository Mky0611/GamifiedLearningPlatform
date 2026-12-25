package org.example.service;

import org.example.dto.AscensionTowerBlessingRequest;
import org.example.dto.AscensionTowerStateDto;

public interface AscensionTowerService {

    AscensionTowerStateDto getTowerState(Long userId);

    AscensionTowerStateDto startOrResumeRun(Long userId, String heroCode);

    AscensionTowerStateDto chooseBlessingAndAdvance(Long userId, AscensionTowerBlessingRequest request);
}
