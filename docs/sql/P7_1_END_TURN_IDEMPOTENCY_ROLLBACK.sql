-- ============================================================================
-- LEX RAID P7.1 — END-TURN IDEMPOTENCY ROLLBACK
-- Target: Microsoft SQL Server
-- WARNING — SCHEMA-ONLY / TELEMETRY-DESTRUCTIVE ROLLBACK:
--   Dropping dbo.boss_action_events.action_id permanently removes stored
--   end-turn idempotency keys (audit/replay metadata). Back up before running
--   on any non-disposable database:
--     SELECT boss_action_event_id, raid_session_id, round_no, action_id
--     INTO dbo.boss_action_events_action_id_backup
--     FROM dbo.boss_action_events WHERE action_id IS NOT NULL;
-- ============================================================================

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO
SET XACT_ABORT ON;
BEGIN TRY
    BEGIN TRANSACTION;

    IF OBJECT_ID('dbo.boss_action_events', 'U') IS NOT NULL
    BEGIN
        IF EXISTS (
            SELECT 1 FROM sys.indexes
            WHERE name = 'UQ_boss_action_session_action'
              AND object_id = OBJECT_ID('dbo.boss_action_events')
        )
        BEGIN
            DROP INDEX UQ_boss_action_session_action ON dbo.boss_action_events;
        END;

        IF COL_LENGTH('dbo.boss_action_events', 'action_id') IS NOT NULL
        BEGIN
            ALTER TABLE dbo.boss_action_events DROP COLUMN action_id;
        END;
    END;

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
