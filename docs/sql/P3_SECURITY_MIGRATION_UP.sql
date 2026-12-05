-- ============================================================================
-- LEX RAID P3 SECURITY — PERSISTENT JWT REVOCATION UP-MIGRATION
-- Target: Microsoft SQL Server (Tested on GamifiedLearningPlatform_P6_Test)
-- Safety: Transactional (XACT_ABORT ON), Idempotent, Zero breaking changes
-- ============================================================================

SET XACT_ABORT ON;
BEGIN TRY
    BEGIN TRANSACTION;

    IF OBJECT_ID('dbo.revoked_jwt_tokens', 'U') IS NULL
    BEGIN
        CREATE TABLE dbo.revoked_jwt_tokens (
            jti VARCHAR(64) NOT NULL PRIMARY KEY,
            user_id BIGINT NOT NULL
                CONSTRAINT FK_revoked_jwt_tokens_user FOREIGN KEY REFERENCES dbo.users(user_id),
            expires_at DATETIME2 NOT NULL,
            revoked_at DATETIME2 NOT NULL
                CONSTRAINT DF_revoked_jwt_tokens_revoked_at DEFAULT (SYSUTCDATETIME()),
            reason VARCHAR(32) NOT NULL
                CONSTRAINT DF_revoked_jwt_tokens_reason DEFAULT ('LOGOUT')
                CONSTRAINT CK_revoked_jwt_tokens_reason CHECK (reason IN ('LOGOUT', 'BANNED', 'REVOKED'))
        );
    END;

    IF NOT EXISTS (
        SELECT 1 FROM sys.indexes
        WHERE name = 'IX_revoked_jwt_tokens_user_exp'
          AND object_id = OBJECT_ID('dbo.revoked_jwt_tokens')
    )
    BEGIN
        CREATE INDEX IX_revoked_jwt_tokens_user_exp
            ON dbo.revoked_jwt_tokens (user_id, expires_at);
    END;

    IF NOT EXISTS (
        SELECT 1 FROM sys.indexes
        WHERE name = 'IX_revoked_jwt_tokens_expires'
          AND object_id = OBJECT_ID('dbo.revoked_jwt_tokens')
    )
    BEGIN
        CREATE INDEX IX_revoked_jwt_tokens_expires
            ON dbo.revoked_jwt_tokens (expires_at);
    END;

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
