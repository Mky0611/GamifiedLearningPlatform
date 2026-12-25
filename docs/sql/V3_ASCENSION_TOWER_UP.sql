-- ============================================================================
-- LEX RAID V3 — ASCENSION TOWER (50 FLOORS) & HOLY PALADIN GAUGE UP-MIGRATION
-- Target: Microsoft SQL Server (TEST DATABASE ONLY: GamifiedLearningPlatform_P6_Test)
-- Safety: Explicit production-DB guard, Transactional (XACT_ABORT ON),
--         Strictly Additive & Idempotent. Does NOT alter existing tables.
-- ============================================================================

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO
SET XACT_ABORT ON;

IF DB_NAME() = N'GamifiedLearningPlatform'
BEGIN
    THROW 51000, N'BLOCKED: Refusing to execute V3_ASCENSION_TOWER_UP.sql against production database GamifiedLearningPlatform.', 1;
END;

BEGIN TRY
    BEGIN TRANSACTION;

    IF OBJECT_ID(N'dbo.ascension_tower_runs', N'U') IS NULL
    BEGIN
        CREATE TABLE dbo.ascension_tower_runs (
            tower_run_id          BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_ascension_tower_runs PRIMARY KEY,
            user_id               BIGINT NOT NULL CONSTRAINT FK_ascension_tower_runs_user FOREIGN KEY REFERENCES dbo.users(user_id),
            hero_code             NVARCHAR(32) NOT NULL CONSTRAINT DF_ascension_runs_hero DEFAULT N'warrior',
            current_floor         INT NOT NULL CONSTRAINT DF_ascension_runs_floor DEFAULT (1),
            highest_floor         INT NOT NULL CONSTRAINT DF_ascension_runs_highest DEFAULT (1),
            ascension_gauge       INT NOT NULL CONSTRAINT DF_ascension_runs_gauge DEFAULT (0),
            ascended_turns_left   INT NOT NULL CONSTRAINT DF_ascension_runs_turns DEFAULT (0),
            active_blessings_json NVARCHAR(1024) NULL,
            status                NVARCHAR(20) NOT NULL CONSTRAINT DF_ascension_runs_status DEFAULT N'ACTIVE',
            created_at            DATETIME2 NOT NULL CONSTRAINT DF_ascension_runs_created DEFAULT SYSUTCDATETIME(),
            updated_at            DATETIME2 NOT NULL CONSTRAINT DF_ascension_runs_updated DEFAULT SYSUTCDATETIME(),
            CONSTRAINT CK_ascension_runs_floor CHECK (current_floor BETWEEN 1 AND 50),
            CONSTRAINT CK_ascension_runs_highest CHECK (highest_floor BETWEEN 1 AND 50),
            CONSTRAINT CK_ascension_runs_gauge CHECK (ascension_gauge BETWEEN 0 AND 100),
            CONSTRAINT CK_ascension_runs_turns CHECK (ascended_turns_left BETWEEN 0 AND 10),
            CONSTRAINT CK_ascension_runs_status CHECK (status IN (N'ACTIVE', N'COMPLETED', N'ABANDONED'))
        );
    END;

    IF NOT EXISTS (
        SELECT 1 FROM sys.indexes
        WHERE name = N'UX_ascension_tower_runs_user_active'
          AND object_id = OBJECT_ID(N'dbo.ascension_tower_runs')
    )
    BEGIN
        EXEC(N'CREATE UNIQUE INDEX UX_ascension_tower_runs_user_active
            ON dbo.ascension_tower_runs (user_id)
            WHERE status = N''ACTIVE'';');
    END;

    IF OBJECT_ID(N'dbo.ascension_floor_logs', N'U') IS NULL
    BEGIN
        CREATE TABLE dbo.ascension_floor_logs (
            floor_log_id    BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_ascension_floor_logs PRIMARY KEY,
            tower_run_id    BIGINT NOT NULL CONSTRAINT FK_ascension_floor_logs_run FOREIGN KEY REFERENCES dbo.ascension_tower_runs(tower_run_id),
            floor_no        INT NOT NULL,
            blessing_chosen NVARCHAR(64) NULL,
            boss_code       NVARCHAR(64) NULL,
            score_earned    INT NOT NULL CONSTRAINT DF_ascension_logs_score DEFAULT (0),
            cleared_at      DATETIME2 NOT NULL CONSTRAINT DF_ascension_logs_cleared DEFAULT SYSUTCDATETIME(),
            CONSTRAINT CK_ascension_logs_floor CHECK (floor_no BETWEEN 1 AND 50),
            CONSTRAINT UQ_ascension_floor_run_floor UNIQUE (tower_run_id, floor_no)
        );
    END;

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
