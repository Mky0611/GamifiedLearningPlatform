package org.example.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LexRaidCoreWordDto {
    private Long stageCoreWordId;
    private Integer revealOrder;
    /**
     * Populated ONLY after the core word is solved; strictly null while unsolved (D-04A / CF-01).
     */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private String coreWord;
    private Integer wordLength;
    private String maskedPattern;
    private String clueText;
    private boolean solved;
}
