-- ============================================================================
-- LEX RAID V3 — ASCENSION TOWER ROLLBACK (SYMMETRIC)
-- Target: Microsoft SQL Server (TEST DATABASE ONLY: GamifiedLearningPlatform_P6_Test)
-- ============================================================================

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO
SET XACT_ABORT ON;

IF DB_NAME() = N'GamifiedLearningPlatform'
BEGIN
    THROW 51000, N'BLOCKED: Refusing to execute V3_ASCENSION_TOWER_ROLLBACK.sql against production database GamifiedLearningPlatform.', 1;
END;

BEGIN TRY
    BEGIN TRANSACTION;

    IF OBJECT_ID(N'dbo.ascension_floor_logs', N'U') IS NOT NULL
    BEGIN
        DROP TABLE dbo.ascension_floor_logs;
    END;

    IF OBJECT_ID(N'dbo.ascension_tower_runs', N'U') IS NOT NULL
    BEGIN
        DROP TABLE dbo.ascension_tower_runs;
    END;

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
