-- ============================================================================
-- LEX RAID P7.2.1 — GUESS CORE WORD REPLAY METADATA ROLLBACK
-- Target: Microsoft SQL Server
-- ============================================================================
-- !!! WARNING: DATA-DESTRUCTIVE (REPLAY METADATA LOSS) ROLLBACK !!!
--   Dropping dbo.core_word_guess_events.outcome_meta_json permanently destroys
--   persisted wave/victory/defeat/milestone replay metadata for guessCoreWord.
--   Re-running the UP migration restores the schema ONLY and cannot recover
--   dropped outcome_meta_json values.
--
--   Back up non-null values before running on any non-disposable DB:
--     SELECT core_word_guess_event_id, raid_session_id, action_id, outcome_meta_json
--     INTO dbo.core_word_guess_events_replay_meta_backup_YYYYMMDD
--     FROM dbo.core_word_guess_events
--     WHERE outcome_meta_json IS NOT NULL;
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
            SELECT 1 FROM sys.check_constraints
            WHERE name = 'CK_core_word_guess_events_outcome_meta_json'
              AND parent_object_id = OBJECT_ID('dbo.core_word_guess_events')
        )
        BEGIN
            ALTER TABLE dbo.core_word_guess_events
                DROP CONSTRAINT CK_core_word_guess_events_outcome_meta_json;
        END;

        IF COL_LENGTH('dbo.core_word_guess_events', 'outcome_meta_json') IS NOT NULL
        BEGIN
            ALTER TABLE dbo.core_word_guess_events DROP COLUMN outcome_meta_json;
        END;
    END;

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
