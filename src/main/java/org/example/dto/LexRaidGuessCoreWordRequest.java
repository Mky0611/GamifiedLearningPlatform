package org.example.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class LexRaidGuessCoreWordRequest {
    @NotNull
    private Long stageCoreWordId;
    @NotBlank
    private String guessedWord;
    private Long userId;
    @NotBlank(message = "Thieu actionId hop le khi doan Core Word")
    @Size(max = 80, message = "actionId toi da 80 ky tu")
    private String actionId;
}
