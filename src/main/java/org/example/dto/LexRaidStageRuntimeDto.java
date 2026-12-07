package org.example.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LexRaidStageRuntimeDto {
    private StageCardDto stage;
    private String topicCode;
    private String topicName;
    private String vocabularySetTitle;
    private Long stageCoreWordId;
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private String coreWord;
    private Integer coreWordLength;
    private String coreWordMask;
    private String clueText;
    private Integer activeCoreIndex;
    private Long activeStageCoreWordId;
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private String activeCoreWord;
    private Integer activeCoreWordLength;
    private String activeCoreWordMask;
    private String activeClueText;
    private List<LexRaidCoreWordDto> coreWords;
    private List<StageObjectiveDto> objectives;
    private List<String> topicWords;
    private List<VocabularyWordDto> vocabulary;
    private List<List<String>> board;
}
