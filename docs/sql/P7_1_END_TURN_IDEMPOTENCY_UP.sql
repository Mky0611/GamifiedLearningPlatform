-- ============================================================================
-- LEX RAID P7.1 — END-TURN IDEMPOTENCY UP-MIGRATION
-- Target: Microsoft SQL Server (Tested on GamifiedLearningPlatform_P6_Test)
-- Safety: Transactional (XACT_ABORT ON), Idempotent, Backward-Compatible
-- Covers: ISSUE-P7-01 (boss_action_events.action_id + filtered unique index
--         for server-authoritative endTurn duplicate & concurrent protection)
-- ============================================================================

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO
SET XACT_ABORT ON;
BEGIN TRY
    BEGIN TRANSACTION;

    IF OBJECT_ID('dbo.boss_action_events', 'U') IS NOT NULL
    BEGIN
        IF COL_LENGTH('dbo.boss_action_events', 'action_id') IS NULL
        BEGIN
            ALTER TABLE dbo.boss_action_events ADD action_id NVARCHAR(80) NULL;
        END;

        IF NOT EXISTS (
            SELECT 1 FROM sys.indexes
            WHERE name = 'UQ_boss_action_session_action'
              AND object_id = OBJECT_ID('dbo.boss_action_events')
        )
        BEGIN
            EXEC(N'CREATE UNIQUE INDEX UQ_boss_action_session_action
                ON dbo.boss_action_events (raid_session_id, action_id)
                WHERE action_id IS NOT NULL;');
        END;
    END;

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
