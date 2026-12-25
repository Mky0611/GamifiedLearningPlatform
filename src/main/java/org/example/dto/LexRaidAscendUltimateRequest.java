package org.example.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class LexRaidAscendUltimateRequest {
    private Long userId;
    @NotBlank(message = "Thieu actionId hop le khi kich hoat Thanh Ky Si")
    @Size(max = 64, message = "actionId toi da 64 ky tu")
    private String actionId;
    @Size(max = 32, message = "heroCode toi da 32 ky tu")
    private String heroCode;
    private Long towerRunId;
}
