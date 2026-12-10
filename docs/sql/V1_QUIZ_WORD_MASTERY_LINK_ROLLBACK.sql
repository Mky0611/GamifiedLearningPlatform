-- =============================================================================
-- V1_QUIZ_WORD_MASTERY_LINK_ROLLBACK.sql
-- Target: SQL Server — GamifiedLearningPlatform_P6_Test ONLY
-- Symmetrical rollback for V1_QUIZ_WORD_MASTERY_LINK_UP.sql.
-- NOTE: Dropping dbo.questions.word_id removes question->vocabulary links only;
-- existing questions, quiz_attempts, and user_word_mastery rows are preserved.
-- =============================================================================
SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
SET XACT_ABORT ON;
SET NOCOUNT ON;

IF DB_NAME() <> N'GamifiedLearningPlatform_P6_Test'
BEGIN
    RAISERROR(N'ABORT: V1_QUIZ_WORD_MASTERY_LINK_ROLLBACK.sql may ONLY execute on GamifiedLearningPlatform_P6_Test.', 16, 1);
    RETURN;
END;

BEGIN TRANSACTION;

IF EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = N'IX_questions_word_id'
      AND object_id = OBJECT_ID(N'dbo.questions')
)
BEGIN
    DROP INDEX IX_questions_word_id ON dbo.questions;
END;

IF EXISTS (
    SELECT 1 FROM sys.foreign_keys
    WHERE name = N'FK_questions_vocabulary_words'
      AND parent_object_id = OBJECT_ID(N'dbo.questions')
)
BEGIN
    ALTER TABLE dbo.questions DROP CONSTRAINT FK_questions_vocabulary_words;
END;

IF COL_LENGTH('dbo.questions', 'word_id') IS NOT NULL
BEGIN
    ALTER TABLE dbo.questions DROP COLUMN word_id;
END;

COMMIT TRANSACTION;
