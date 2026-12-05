package org.example.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;
import java.time.ZoneOffset;

@Getter
@Setter
@Entity
@Table(name = "revoked_jwt_tokens")
public class RevokedJwtToken {

    @Id
    @Column(name = "jti", nullable = false, length = 64)
    private String jti;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;

    @Column(name = "revoked_at", nullable = false)
    private LocalDateTime revokedAt;

    @Column(name = "reason", nullable = false, length = 32)
    private String reason = "LOGOUT";

    @PrePersist
    public void onCreate() {
        if (this.revokedAt == null) {
            this.revokedAt = LocalDateTime.now(ZoneOffset.UTC);
        }
        if (this.reason == null || this.reason.isBlank()) {
            this.reason = "LOGOUT";
        }
    }
}
