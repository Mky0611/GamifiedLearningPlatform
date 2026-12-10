-- ============================================================================
-- LEX RAID P7.2 — GUESS CORE WORD IDEMPOTENCY ROLLBACK
-- Target: Microsoft SQL Server
-- ============================================================================
-- !!! WARNING: DATA-DESTRUCTIVE (TELEMETRY / IDEMPOTENCY KEY LOSS) ROLLBACK !!!
--   Dropping dbo.core_word_guess_events.action_id permanently destroys stored
--   guessCoreWord idempotency keys. Re-running the UP migration restores the
--   schema ONLY and cannot recover deleted action_id values.
--
--   Back up non-null action_id values before running on any non-disposable DB:
--     SELECT core_word_guess_event_id, raid_session_id, round_no, action_id
--     INTO dbo.core_word_guess_events_action_id_backup_YYYYMMDD
--     FROM dbo.core_word_guess_events
--     WHERE action_id IS NOT NULL;
-- ============================================================================

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO
SET XACT_ABORT ON;
BEGIN TRY
    BEGIN TRANSACTION;

    IF OBJECT_ID('dbo.core_word_guess_events', 'U') IS NOT NULL
    BEGIN
        IF EXISTS (
            SELECT 1 FROM sys.indexes
            WHERE name = 'UQ_core_word_guess_session_action'
              AND object_id = OBJECT_ID('dbo.core_word_guess_events')
        )
        BEGIN
            DROP INDEX UQ_core_word_guess_session_action ON dbo.core_word_guess_events;
        END;

        IF COL_LENGTH('dbo.core_word_guess_events', 'action_id') IS NOT NULL
        BEGIN
            ALTER TABLE dbo.core_word_guess_events DROP COLUMN action_id;
        END;
    END;

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
