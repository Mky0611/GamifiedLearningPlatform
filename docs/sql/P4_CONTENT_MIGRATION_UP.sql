-- ============================================================================
-- LEX RAID P4 — CONTENT HYGIENE & VERIFIED QUIZ EXPANSION (UP-MIGRATION)
-- Target: GamifiedLearningPlatform_P6_Test ONLY (never modify original DB blindly)
-- Safety: Transactional (XACT_ABORT ON), Idempotent, Preserves All FK Rows
-- ============================================================================

SET XACT_ABORT ON;
BEGIN TRY
    BEGIN TRANSACTION;

    -- 1. Archive 14 test stages STAGE_TEST_07..20 (BUG-008) while preserving user_stage_progress FK integrity
    UPDATE dbo.stages
    SET status = N'ARCHIVED',
        updated_at = SYSUTCDATETIME()
    WHERE code LIKE N'STAGE_TEST_%'
      AND status <> N'ARCHIVED';

    -- 2. Deactivate seed-template Japanese topic & set inside English platform (BUG-008)
    UPDATE dbo.vocabulary_topics
    SET is_active = 0
    WHERE code = N'JP_BASIC'
      AND is_active <> 0;

    UPDATE dbo.vocabulary_sets
    SET is_active = 0,
        updated_at = SYSUTCDATETIME()
    WHERE language_code = N'ja'
      AND is_active <> 0;

    -- 3. Replace testing placeholder copy on Quiz Set #1 (keeps id = 1 and its 5 verified questions)
    UPDATE dbo.question_sets
    SET title = N'Quiz Khởi Đầu · Tổng Hợp Anh Ngữ',
        description = N'5 câu hỏi trắc nghiệm Anh ngữ cốt lõi (Công nghệ, Môi trường, Giáo dục, Kinh doanh, Khoa học).',
        updated_at = SYSUTCDATETIME()
    WHERE question_set_id = 1;

    -- 4. Insert curated Quiz Set #2 strictly from verified dbo.vocabulary_words (vocabulary_set_id = 1: IELTS Tech Core)
    IF NOT EXISTS (SELECT 1 FROM dbo.question_sets WHERE title = N'IELTS Tech Core · Từ Vựng Công Nghệ')
    BEGIN
        DECLARE @techSetId BIGINT;
        INSERT INTO dbo.question_sets (content_package_id, title, description, total_questions, time_limit_sec, status)
        VALUES (1, N'IELTS Tech Core · Từ Vựng Công Nghệ', N'5 câu trắc nghiệm đối chiếu trực tiếp từ kho từ vựng IELTS Tech Core trong SQL Server.', 5, 75, N'ACTIVE');
        SET @techSetId = SCOPE_IDENTITY();

        DECLARE @qTech1 BIGINT, @qTech2 BIGINT, @qTech3 BIGINT, @qTech4 BIGINT, @qTech5 BIGINT;

        INSERT INTO dbo.questions (question_set_id, question_type, question_text, difficulty, points_base, order_no, status)
        VALUES (@techSetId, N'MULTIPLE_CHOICE', N'Từ tiếng Anh nào trong bộ IELTS Tech Core có nghĩa là "thuật toán"?', N'NORMAL', 10, 1, N'ACTIVE');
        SET @qTech1 = SCOPE_IDENTITY();
        INSERT INTO dbo.answers (question_id, answer_text, is_correct, answer_order) VALUES
            (@qTech1, N'algorithm', 1, 1),
            (@qTech1, N'database', 0, 2),
            (@qTech1, N'browser', 0, 3),
            (@qTech1, N'storage', 0, 4);

        INSERT INTO dbo.questions (question_set_id, question_type, question_text, difficulty, points_base, order_no, status)
        VALUES (@techSetId, N'MULTIPLE_CHOICE', N'Từ nào có nghĩa là "mã hóa" (verb · C1)?', N'NORMAL', 10, 2, N'ACTIVE');
        SET @qTech2 = SCOPE_IDENTITY();
        INSERT INTO dbo.answers (question_id, answer_text, is_correct, answer_order) VALUES
            (@qTech2, N'install', 0, 1),
            (@qTech2, N'encrypt', 1, 2),
            (@qTech2, N'update', 0, 3),
            (@qTech2, N'compile', 0, 4);

        INSERT INTO dbo.questions (question_set_id, question_type, question_text, difficulty, points_base, order_no, status)
        VALUES (@techSetId, N'MULTIPLE_CHOICE', N'"Cơ sở dữ liệu" tương ứng với từ nào sau đây?', N'NORMAL', 10, 3, N'ACTIVE');
        SET @qTech3 = SCOPE_IDENTITY();
        INSERT INTO dbo.answers (question_id, answer_text, is_correct, answer_order) VALUES
            (@qTech3, N'firewall', 0, 1),
            (@qTech3, N'interface', 0, 2),
            (@qTech3, N'database', 1, 3),
            (@qTech3, N'device', 0, 4);

        INSERT INTO dbo.questions (question_set_id, question_type, question_text, difficulty, points_base, order_no, status)
        VALUES (@techSetId, N'MULTIPLE_CHOICE', N'Thuật ngữ nào mang nghĩa "tường lửa" (noun · C1)?', N'NORMAL', 10, 4, N'ACTIVE');
        SET @qTech4 = SCOPE_IDENTITY();
        INSERT INTO dbo.answers (question_id, answer_text, is_correct, answer_order) VALUES
            (@qTech4, N'server', 0, 1),
            (@qTech4, N'network', 0, 2),
            (@qTech4, N'module', 0, 3),
            (@qTech4, N'firewall', 1, 4);

        INSERT INTO dbo.questions (question_set_id, question_type, question_text, difficulty, points_base, order_no, status)
        VALUES (@techSetId, N'MULTIPLE_CHOICE', N'Nghĩa tiếng Việt của từ "interface" là gì?', N'NORMAL', 10, 5, N'ACTIVE');
        SET @qTech5 = SCOPE_IDENTITY();
        INSERT INTO dbo.answers (question_id, answer_text, is_correct, answer_order) VALUES
            (@qTech5, N'giao diện', 1, 1),
            (@qTech5, N'máy chủ', 0, 2),
            (@qTech5, N'trình duyệt', 0, 3),
            (@qTech5, N'thiết bị', 0, 4);
    END;

    -- 5. Insert curated Quiz Set #3 strictly from verified dbo.vocabulary_words (vocabulary_set_id = 2: IELTS Business Core)
    IF NOT EXISTS (SELECT 1 FROM dbo.question_sets WHERE title = N'IELTS Business Core · Từ Vựng Kinh Doanh')
    BEGIN
        DECLARE @bizSetId BIGINT;
        INSERT INTO dbo.question_sets (content_package_id, title, description, total_questions, time_limit_sec, status)
        VALUES (2, N'IELTS Business Core · Từ Vựng Kinh Doanh', N'5 câu trắc nghiệm đối chiếu trực tiếp từ kho từ vựng IELTS Business Core trong SQL Server.', 5, 75, N'ACTIVE');
        SET @bizSetId = SCOPE_IDENTITY();

        DECLARE @qBiz1 BIGINT, @qBiz2 BIGINT, @qBiz3 BIGINT, @qBiz4 BIGINT, @qBiz5 BIGINT;

        INSERT INTO dbo.questions (question_set_id, question_type, question_text, difficulty, points_base, order_no, status)
        VALUES (@bizSetId, N'MULTIPLE_CHOICE', N'Từ tiếng Anh nào trong bộ IELTS Business Core có nghĩa là "ngân sách"?', N'NORMAL', 10, 1, N'ACTIVE');
        SET @qBiz1 = SCOPE_IDENTITY();
        INSERT INTO dbo.answers (question_id, answer_text, is_correct, answer_order) VALUES
            (@qBiz1, N'budget', 1, 1),
            (@qBiz1, N'salary', 0, 2),
            (@qBiz1, N'client', 0, 3),
            (@qBiz1, N'demand', 0, 4);

        INSERT INTO dbo.questions (question_set_id, question_type, question_text, difficulty, points_base, order_no, status)
        VALUES (@bizSetId, N'MULTIPLE_CHOICE', N'"Chiến lược" tương ứng với thuật ngữ nào sau đây (B2)?', N'NORMAL', 10, 2, N'ACTIVE');
        SET @qBiz2 = SCOPE_IDENTITY();
        INSERT INTO dbo.answers (question_id, answer_text, is_correct, answer_order) VALUES
            (@qBiz2, N'expense', 0, 1),
            (@qBiz2, N'strategy', 1, 2),
            (@qBiz2, N'profit', 0, 3),
            (@qBiz2, N'market', 0, 4);

        INSERT INTO dbo.questions (question_set_id, question_type, question_text, difficulty, points_base, order_no, status)
        VALUES (@bizSetId, N'MULTIPLE_CHOICE', N'Từ "contract" có nghĩa tiếng Việt là gì?', N'NORMAL', 10, 3, N'ACTIVE');
        SET @qBiz3 = SCOPE_IDENTITY();
        INSERT INTO dbo.answers (question_id, answer_text, is_correct, answer_order) VALUES
            (@qBiz3, N'nguồn cung', 0, 1),
            (@qBiz3, N'doanh thu', 0, 2),
            (@qBiz3, N'hợp đồng', 1, 3),
            (@qBiz3, N'chi phí', 0, 4);

        INSERT INTO dbo.questions (question_set_id, question_type, question_text, difficulty, points_base, order_no, status)
        VALUES (@bizSetId, N'MULTIPLE_CHOICE', N'Thuật ngữ nào có nghĩa là "sáp nhập" (noun · C1)?', N'NORMAL', 10, 4, N'ACTIVE');
        SET @qBiz4 = SCOPE_IDENTITY();
        INSERT INTO dbo.answers (question_id, answer_text, is_correct, answer_order) VALUES
            (@qBiz4, N'supply', 0, 1),
            (@qBiz4, N'invest', 0, 2),
            (@qBiz4, N'consume', 0, 3),
            (@qBiz4, N'merger', 1, 4);

        INSERT INTO dbo.questions (question_set_id, question_type, question_text, difficulty, points_base, order_no, status)
        VALUES (@bizSetId, N'MULTIPLE_CHOICE', N'Từ tiếng Anh nào có nghĩa là "lợi nhuận" (B1)?', N'NORMAL', 10, 5, N'ACTIVE');
        SET @qBiz5 = SCOPE_IDENTITY();
        INSERT INTO dbo.answers (question_id, answer_text, is_correct, answer_order) VALUES
            (@qBiz5, N'profit', 1, 1),
            (@qBiz5, N'branding', 0, 2),
            (@qBiz5, N'expense', 0, 3),
            (@qBiz5, N'client', 0, 4);
    END;

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
GO
