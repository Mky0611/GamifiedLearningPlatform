package org.example.dto;

import lombok.Data;

@Data
public class LexRaidEndTurnRequest {
    private Long userId;
    private String reason;
    private String actionId;
}
