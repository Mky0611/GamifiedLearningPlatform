package org.example.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class AscensionTowerBlessingRequest {
    private Long userId;
    private Long runId;
    @NotBlank(message = "Thieu ma Phuoc Lanh hop le")
    @Size(max = 64, message = "blessingCode toi da 64 ky tu")
    private String blessingCode;
}
