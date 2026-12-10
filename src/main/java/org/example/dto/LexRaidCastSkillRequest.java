package org.example.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class LexRaidCastSkillRequest {
    private Long userId;
    @NotBlank
    private String skillCode;
    @NotBlank(message = "Thieu actionId hop le khi thi trien ky nang")
    @Size(max = 80, message = "actionId toi da 80 ky tu")
    private String actionId;
}
