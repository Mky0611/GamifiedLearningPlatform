-- ============================================================================
-- LEX RAID P3 SECURITY — SYMMETRIC ROLLBACK SCRIPT
-- Drops dbo.revoked_jwt_tokens cleanly.
-- ============================================================================

SET XACT_ABORT ON;
BEGIN TRY
    BEGIN TRANSACTION;

    DROP TABLE IF EXISTS dbo.revoked_jwt_tokens;

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
