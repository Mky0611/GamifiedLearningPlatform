-- =============================================================================
-- V1_QUIZ_WORD_MASTERY_LINK_UP.sql
-- Target: SQL Server — GamifiedLearningPlatform_P6_Test ONLY
-- Additive, idempotent, backward-compatible migration for LexRaid V1 Feature B:
--   1. Adds nullable word_id BIGINT NULL to dbo.questions with FK -> dbo.vocabulary_words(word_id)
--   2. Creates filtered non-clustered index IX_questions_word_id
--   3. Links existing active Quiz questions to matching dbo.vocabulary_words rows (only where word_id IS NULL)
-- Preserves all existing questions, quiz_attempts, and user_word_mastery rows.
-- =============================================================================
SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
SET XACT_ABORT ON;
SET NOCOUNT ON;

IF DB_NAME() <> N'GamifiedLearningPlatform_P6_Test'
BEGIN
    RAISERROR(N'ABORT: V1_QUIZ_WORD_MASTERY_LINK_UP.sql may ONLY execute on GamifiedLearningPlatform_P6_Test.', 16, 1);
    RETURN;
END;

BEGIN TRANSACTION;

-- 1. Additive nullable word_id column on dbo.questions
IF COL_LENGTH('dbo.questions', 'word_id') IS NULL
BEGIN
    ALTER TABLE dbo.questions
        ADD word_id BIGINT NULL;
END;

-- 2. Foreign key constraint -> dbo.vocabulary_words(word_id)
IF NOT EXISTS (
    SELECT 1 FROM sys.foreign_keys
    WHERE name = N'FK_questions_vocabulary_words'
      AND parent_object_id = OBJECT_ID(N'dbo.questions')
)
BEGIN
    EXEC sp_executesql N'
        ALTER TABLE dbo.questions WITH CHECK
            ADD CONSTRAINT FK_questions_vocabulary_words
            FOREIGN KEY (word_id) REFERENCES dbo.vocabulary_words(word_id);
    ';
END;

-- 3. Supporting filtered index for word_id lookups
IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'IX_questions_word_id'
      AND object_id = OBJECT_ID(N'dbo.questions')
)
BEGIN
    EXEC sp_executesql N'
        CREATE NONCLUSTERED INDEX IX_questions_word_id
            ON dbo.questions (word_id)
            WHERE word_id IS NOT NULL;
    ';
END;

-- 4. Backfill word_id for existing active Quiz questions (idempotent: only where word_id IS NULL)
EXEC sp_executesql N'
    DECLARE @QuestionWordMap TABLE (
        question_id BIGINT NOT NULL,
        target_word NVARCHAR(100) NOT NULL
    );

    INSERT INTO @QuestionWordMap (question_id, target_word)
    VALUES
        (1,  N''compile''),
        (2,  N''ecosystem''),
        (3,  N''curriculum''),
        (4,  N''revenue''),
        (5,  N''hypothesis''),
        (16, N''algorithm''),
        (17, N''encrypt''),
        (18, N''database''),
        (19, N''firewall''),
        (20, N''interface''),
        (21, N''budget''),
        (22, N''strategy''),
        (23, N''contract''),
        (24, N''merger''),
        (25, N''profit'');

    UPDATE q
    SET q.word_id = matched.word_id
    FROM dbo.questions q
    JOIN @QuestionWordMap m ON m.question_id = q.question_id
    CROSS APPLY (
        SELECT TOP 1 w.word_id
        FROM dbo.vocabulary_words w
        WHERE LOWER(w.normalized_text) = LOWER(m.target_word)
          AND w.is_active = 1
        ORDER BY w.word_id ASC
    ) matched
    WHERE q.word_id IS NULL;
';

COMMIT TRANSACTION;

-- Verification output (read-only)
EXEC sp_executesql N'
    SELECT DB_NAME() AS verified_db,
           COUNT(*) AS total_questions,
           SUM(CASE WHEN word_id IS NOT NULL THEN 1 ELSE 0 END) AS linked_questions
    FROM dbo.questions;
';
