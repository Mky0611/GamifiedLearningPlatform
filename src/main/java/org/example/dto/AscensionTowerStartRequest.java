package org.example.dto;

import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class AscensionTowerStartRequest {
    private Long userId;
    @Size(max = 32, message = "heroCode toi da 32 ky tu")
    private String heroCode;
}
