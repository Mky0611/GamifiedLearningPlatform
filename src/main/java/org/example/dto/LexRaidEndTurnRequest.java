package org.example.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class LexRaidEndTurnRequest {
    private Long userId;
    private String reason;
    @NotBlank(message = "Thieu actionId hop le khi ket thuc luot")
    @Size(max = 80, message = "actionId toi da 80 ky tu")
    private String actionId;
}
