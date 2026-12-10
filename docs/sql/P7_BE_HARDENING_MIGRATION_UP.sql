-- ============================================================================
-- LEX RAID P7 — BACKEND HARDENING, IDEMPOTENCY & LIGHT SRS UP-MIGRATION
-- Target: Microsoft SQL Server (Tested on GamifiedLearningPlatform_P6_Test)
-- Safety: Transactional (XACT_ABORT ON), Idempotent, Backward-Compatible
-- Covers: CF-08 (WordSubmit actionId), CF-10 (RewardTransaction unique),
--         CF-15/D-03 (Light SRS scheduling), CF-16 (Recall lookup index),
--         CF-09/D-15 (Session lifecycle index)
-- ============================================================================

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO
SET XACT_ABORT ON;
BEGIN TRY
    BEGIN TRANSACTION;

    -- 1. CF-10: DB-level uniqueness on dbo.reward_transactions(source_type, source_id)
    --    FAIL-FAST SAFETY GUARD: Never silently delete duplicate reward rows.
    --    If duplicates exist, abort so PO can audit exact rows & XP/Coin impact first.
    IF OBJECT_ID('dbo.reward_transactions', 'U') IS NOT NULL
    BEGIN
        IF EXISTS (
            SELECT 1
            FROM dbo.reward_transactions
            WHERE source_id IS NOT NULL
            GROUP BY source_type, source_id
            HAVING COUNT(*) > 1
        )
        BEGIN
            THROW 50001, 'ABORT: Duplicate (source_type, source_id) rows detected in dbo.reward_transactions. Audit duplicates with PO before creating UQ_reward_transactions_source.', 1;
        END;

        IF NOT EXISTS (
            SELECT 1 FROM sys.indexes
            WHERE name = 'UQ_reward_transactions_source'
              AND object_id = OBJECT_ID('dbo.reward_transactions')
        )
        BEGIN
            CREATE UNIQUE INDEX UQ_reward_transactions_source
                ON dbo.reward_transactions (source_type, source_id)
                WHERE source_id IS NOT NULL;
        END;
    END;

    -- 2. CF-08: action_id idempotency column + filtered unique index on dbo.word_submit_events
    IF OBJECT_ID('dbo.word_submit_events', 'U') IS NOT NULL
    BEGIN
        IF COL_LENGTH('dbo.word_submit_events', 'action_id') IS NULL
        BEGIN
            ALTER TABLE dbo.word_submit_events ADD action_id NVARCHAR(80) NULL;
        END;

        IF NOT EXISTS (
            SELECT 1 FROM sys.indexes
            WHERE name = 'UQ_word_submit_session_action'
              AND object_id = OBJECT_ID('dbo.word_submit_events')
        )
        BEGIN
            EXEC(N'CREATE UNIQUE INDEX UQ_word_submit_session_action
                ON dbo.word_submit_events (raid_session_id, action_id)
                WHERE action_id IS NOT NULL;');
        END;
    END;

    -- 3. D-03 / CF-15: Light Spaced Repetition (SRS) columns on dbo.user_word_mastery
    IF OBJECT_ID('dbo.user_word_mastery', 'U') IS NOT NULL
    BEGIN
        IF COL_LENGTH('dbo.user_word_mastery', 'next_review_at') IS NULL
            ALTER TABLE dbo.user_word_mastery ADD next_review_at DATETIME2(0) NULL;

        IF COL_LENGTH('dbo.user_word_mastery', 'interval_days') IS NULL
            ALTER TABLE dbo.user_word_mastery ADD interval_days INT NOT NULL
                CONSTRAINT DF_user_word_mastery_interval_days DEFAULT (0)
                CONSTRAINT CK_user_word_mastery_interval_days CHECK (interval_days >= 0);

        IF COL_LENGTH('dbo.user_word_mastery', 'ease_factor') IS NULL
            ALTER TABLE dbo.user_word_mastery ADD ease_factor DECIMAL(4, 2) NOT NULL
                CONSTRAINT DF_user_word_mastery_ease_factor DEFAULT (2.50)
                CONSTRAINT CK_user_word_mastery_ease_factor CHECK (ease_factor >= 1.30 AND ease_factor <= 3.50);

        IF COL_LENGTH('dbo.user_word_mastery', 'lapses') IS NULL
            ALTER TABLE dbo.user_word_mastery ADD lapses INT NOT NULL
                CONSTRAINT DF_user_word_mastery_lapses DEFAULT (0)
                CONSTRAINT CK_user_word_mastery_lapses CHECK (lapses >= 0);

        IF COL_LENGTH('dbo.user_word_mastery', 'recall_streak') IS NULL
            ALTER TABLE dbo.user_word_mastery ADD recall_streak INT NOT NULL
                CONSTRAINT DF_user_word_mastery_recall_streak DEFAULT (0)
                CONSTRAINT CK_user_word_mastery_recall_streak CHECK (recall_streak >= 0);

        IF NOT EXISTS (
            SELECT 1 FROM sys.indexes
            WHERE name = 'IX_user_word_mastery_user_next_review'
              AND object_id = OBJECT_ID('dbo.user_word_mastery')
        )
        BEGIN
            EXEC(N'CREATE INDEX IX_user_word_mastery_user_next_review
                ON dbo.user_word_mastery (user_id, next_review_at);');
        END;
    END;

    -- 4. CF-16: Pending recall challenge lookup index
    IF OBJECT_ID('dbo.mastery_recall_challenges', 'U') IS NOT NULL
    BEGIN
        IF NOT EXISTS (
            SELECT 1 FROM sys.indexes
            WHERE name = 'IX_mastery_recall_pending'
              AND object_id = OBJECT_ID('dbo.mastery_recall_challenges')
        )
        BEGIN
            CREATE INDEX IX_mastery_recall_pending
                ON dbo.mastery_recall_challenges (user_id, word_id, consumed_at, expires_at);
        END;
    END;

    -- 5. D-15 / CF-09: Active session lookup index on dbo.raid_sessions
    IF OBJECT_ID('dbo.raid_sessions', 'U') IS NOT NULL
    BEGIN
        IF NOT EXISTS (
            SELECT 1 FROM sys.indexes
            WHERE name = 'IX_raid_sessions_status_started'
              AND object_id = OBJECT_ID('dbo.raid_sessions')
        )
        BEGIN
            CREATE INDEX IX_raid_sessions_status_started
                ON dbo.raid_sessions (status, started_at);
        END;
    END;

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
