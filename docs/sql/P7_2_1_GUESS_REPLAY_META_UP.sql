-- ============================================================================
-- LEX RAID P7.2.1 — GUESS CORE WORD REPLAY METADATA UP-MIGRATION
-- Target: Microsoft SQL Server (Tested on GamifiedLearningPlatform_P6_Test)
-- Safety: Transactional (XACT_ABORT ON), Idempotent, Non-Destructive
--         Does NOT delete or rewrite historical core_word_guess_events rows.
-- Reason: Existing columns cannot reconstruct per-action wave transitions
--         (previousWaveIndex, waveIndex, waveAdvanced, bossActionType=WAVE_ENTER),
--         non-boss-counter defeat reasons (TURN_LIMIT_EXCEEDED on wave advance),
--         or exact per-action grantedMilestones on replay.
-- ============================================================================

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO
SET XACT_ABORT ON;
BEGIN TRY
    BEGIN TRANSACTION;

    IF OBJECT_ID('dbo.core_word_guess_events', 'U') IS NOT NULL
    BEGIN
        IF COL_LENGTH('dbo.core_word_guess_events', 'outcome_meta_json') IS NULL
        BEGIN
            ALTER TABLE dbo.core_word_guess_events
                ADD outcome_meta_json NVARCHAR(1000) NULL;
        END;

        IF NOT EXISTS (
            SELECT 1 FROM sys.check_constraints
            WHERE name = 'CK_core_word_guess_events_outcome_meta_json'
              AND parent_object_id = OBJECT_ID('dbo.core_word_guess_events')
        )
        BEGIN
            EXEC(N'ALTER TABLE dbo.core_word_guess_events
                WITH CHECK ADD CONSTRAINT CK_core_word_guess_events_outcome_meta_json
                CHECK (outcome_meta_json IS NULL OR ISJSON(outcome_meta_json) = 1);');
        END;
    END;

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
