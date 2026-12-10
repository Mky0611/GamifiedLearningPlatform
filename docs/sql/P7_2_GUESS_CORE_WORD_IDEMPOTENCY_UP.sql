-- ============================================================================
-- LEX RAID P7.2 — GUESS CORE WORD IDEMPOTENCY UP-MIGRATION
-- Target: Microsoft SQL Server (Tested on GamifiedLearningPlatform_P6_Test)
-- Safety: Transactional (XACT_ABORT ON), Idempotent, Non-Destructive
--         Does NOT delete or rewrite historical core_word_guess_events rows.
-- Covers: P7.2 (core_word_guess_events.action_id + filtered unique index
--         for server-authoritative guessCoreWord duplicate & concurrent safety)
-- ============================================================================

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO
SET XACT_ABORT ON;
BEGIN TRY
    BEGIN TRANSACTION;

    IF OBJECT_ID('dbo.core_word_guess_events', 'U') IS NOT NULL
    BEGIN
        IF COL_LENGTH('dbo.core_word_guess_events', 'action_id') IS NULL
        BEGIN
            ALTER TABLE dbo.core_word_guess_events ADD action_id NVARCHAR(80) NULL;
        END;

        IF NOT EXISTS (
            SELECT 1 FROM sys.indexes
            WHERE name = 'UQ_core_word_guess_session_action'
              AND object_id = OBJECT_ID('dbo.core_word_guess_events')
        )
        BEGIN
            EXEC(N'CREATE UNIQUE INDEX UQ_core_word_guess_session_action
                ON dbo.core_word_guess_events (raid_session_id, action_id)
                WHERE action_id IS NOT NULL;');
        END;
    END;

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
