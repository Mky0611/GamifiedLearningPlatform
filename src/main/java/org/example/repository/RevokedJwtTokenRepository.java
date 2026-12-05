package org.example.repository;

import org.example.entity.RevokedJwtToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;

public interface RevokedJwtTokenRepository extends JpaRepository<RevokedJwtToken, String> {

    @Modifying
    @Query("DELETE FROM RevokedJwtToken r WHERE r.expiresAt < :cutoff")
    int deleteExpiredTokens(@Param("cutoff") LocalDateTime cutoff);
}
