-- ============================================================================
-- LEX RAID P4 — CONTENT HYGIENE & VERIFIED QUIZ EXPANSION (ROLLBACK)
-- Target: Microsoft SQL Server (GamifiedLearningPlatform_P6_Test)
-- ============================================================================

SET XACT_ABORT ON;
BEGIN TRY
    BEGIN TRANSACTION;

    -- Restore STAGE_TEST_07..20 status
    UPDATE dbo.stages
    SET status = N'ACTIVE',
        updated_at = SYSUTCDATETIME()
    WHERE code LIKE N'STAGE_TEST_%';

    -- Restore JP_BASIC topic & set
    UPDATE dbo.vocabulary_topics
    SET is_active = 1
    WHERE code = N'JP_BASIC';

    UPDATE dbo.vocabulary_sets
    SET is_active = 1,
        updated_at = SYSUTCDATETIME()
    WHERE language_code = N'ja';

    -- Restore Quiz Set #1 metadata
    UPDATE dbo.question_sets
    SET title = N'Quiz Starter Pack',
        description = N'Basic quiz questions for testing.',
        updated_at = SYSUTCDATETIME()
    WHERE question_set_id = 1;

    -- Remove P4 curated IELTS quiz sets cleanly in FK order
    DELETE qa
    FROM dbo.quiz_attempts qa
    JOIN dbo.questions q ON qa.question_id = q.question_id
    JOIN dbo.question_sets qs ON q.question_set_id = qs.question_set_id
    WHERE qs.title IN (N'IELTS Tech Core · Từ Vựng Công Nghệ', N'IELTS Business Core · Từ Vựng Kinh Doanh');

    DELETE a
    FROM dbo.answers a
    JOIN dbo.questions q ON a.question_id = q.question_id
    JOIN dbo.question_sets qs ON q.question_set_id = qs.question_set_id
    WHERE qs.title IN (N'IELTS Tech Core · Từ Vựng Công Nghệ', N'IELTS Business Core · Từ Vựng Kinh Doanh');

    DELETE q
    FROM dbo.questions q
    JOIN dbo.question_sets qs ON q.question_set_id = qs.question_set_id
    WHERE qs.title IN (N'IELTS Tech Core · Từ Vựng Công Nghệ', N'IELTS Business Core · Từ Vựng Kinh Doanh');

    DELETE FROM dbo.question_sets
    WHERE title IN (N'IELTS Tech Core · Từ Vựng Công Nghệ', N'IELTS Business Core · Từ Vựng Kinh Doanh');

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
GO
