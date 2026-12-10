-- ============================================================================
-- LEX RAID P7 — BACKEND HARDENING, IDEMPOTENCY & LIGHT SRS ROLLBACK
-- Target: Microsoft SQL Server
-- ============================================================================
-- !!! WARNING: DATA-DESTRUCTIVE ROLLBACK (SCHEMA-ONLY REVERSAL) !!!
--   This script DROPs columns on dbo.user_word_mastery (next_review_at,
--   interval_days, ease_factor, lapses, recall_streak) and dbo.word_submit_events
--   (action_id). Any persisted Light SM-2 SRS scheduling state and word-submit
--   idempotency keys WILL BE PERMANENTLY LOST and CANNOT be restored by
--   re-running the UP migration.
--
--   DO NOT execute against any database with real user data unless a verified
--   full DB backup + SRS table snapshot has been captured first, e.g.:
--     SELECT mastery_id, user_id, word_id, next_review_at, interval_days,
--            ease_factor, lapses, recall_streak
--     INTO dbo.user_word_mastery_srs_backup_YYYYMMDD
--     FROM dbo.user_word_mastery;
-- ============================================================================

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO
SET XACT_ABORT ON;
BEGIN TRY
    BEGIN TRANSACTION;

    IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_raid_sessions_status_started' AND object_id = OBJECT_ID('dbo.raid_sessions'))
        DROP INDEX IX_raid_sessions_status_started ON dbo.raid_sessions;

    IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_mastery_recall_pending' AND object_id = OBJECT_ID('dbo.mastery_recall_challenges'))
        DROP INDEX IX_mastery_recall_pending ON dbo.mastery_recall_challenges;

    IF OBJECT_ID('dbo.user_word_mastery', 'U') IS NOT NULL
    BEGIN
        IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_user_word_mastery_user_next_review' AND object_id = OBJECT_ID('dbo.user_word_mastery'))
            DROP INDEX IX_user_word_mastery_user_next_review ON dbo.user_word_mastery;

        IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'CK_user_word_mastery_recall_streak')
            ALTER TABLE dbo.user_word_mastery DROP CONSTRAINT CK_user_word_mastery_recall_streak;
        IF EXISTS (SELECT 1 FROM sys.default_constraints WHERE name = 'DF_user_word_mastery_recall_streak')
            ALTER TABLE dbo.user_word_mastery DROP CONSTRAINT DF_user_word_mastery_recall_streak;
        IF COL_LENGTH('dbo.user_word_mastery', 'recall_streak') IS NOT NULL
            ALTER TABLE dbo.user_word_mastery DROP COLUMN recall_streak;

        IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'CK_user_word_mastery_lapses')
            ALTER TABLE dbo.user_word_mastery DROP CONSTRAINT CK_user_word_mastery_lapses;
        IF EXISTS (SELECT 1 FROM sys.default_constraints WHERE name = 'DF_user_word_mastery_lapses')
            ALTER TABLE dbo.user_word_mastery DROP CONSTRAINT DF_user_word_mastery_lapses;
        IF COL_LENGTH('dbo.user_word_mastery', 'lapses') IS NOT NULL
            ALTER TABLE dbo.user_word_mastery DROP COLUMN lapses;

        IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'CK_user_word_mastery_ease_factor')
            ALTER TABLE dbo.user_word_mastery DROP CONSTRAINT CK_user_word_mastery_ease_factor;
        IF EXISTS (SELECT 1 FROM sys.default_constraints WHERE name = 'DF_user_word_mastery_ease_factor')
            ALTER TABLE dbo.user_word_mastery DROP CONSTRAINT DF_user_word_mastery_ease_factor;
        IF COL_LENGTH('dbo.user_word_mastery', 'ease_factor') IS NOT NULL
            ALTER TABLE dbo.user_word_mastery DROP COLUMN ease_factor;

        IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'CK_user_word_mastery_interval_days')
            ALTER TABLE dbo.user_word_mastery DROP CONSTRAINT CK_user_word_mastery_interval_days;
        IF EXISTS (SELECT 1 FROM sys.default_constraints WHERE name = 'DF_user_word_mastery_interval_days')
            ALTER TABLE dbo.user_word_mastery DROP CONSTRAINT DF_user_word_mastery_interval_days;
        IF COL_LENGTH('dbo.user_word_mastery', 'interval_days') IS NOT NULL
            ALTER TABLE dbo.user_word_mastery DROP COLUMN interval_days;

        IF COL_LENGTH('dbo.user_word_mastery', 'next_review_at') IS NOT NULL
            ALTER TABLE dbo.user_word_mastery DROP COLUMN next_review_at;
    END;

    IF OBJECT_ID('dbo.word_submit_events', 'U') IS NOT NULL
    BEGIN
        IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'UQ_word_submit_session_action' AND object_id = OBJECT_ID('dbo.word_submit_events'))
            DROP INDEX UQ_word_submit_session_action ON dbo.word_submit_events;
        IF COL_LENGTH('dbo.word_submit_events', 'action_id') IS NOT NULL
            ALTER TABLE dbo.word_submit_events DROP COLUMN action_id;
    END;

    IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'UQ_reward_transactions_source' AND object_id = OBJECT_ID('dbo.reward_transactions'))
        DROP INDEX UQ_reward_transactions_source ON dbo.reward_transactions;

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
