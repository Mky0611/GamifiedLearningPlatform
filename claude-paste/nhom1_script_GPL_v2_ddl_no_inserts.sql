-- script_GPL_v2.sql DDL/Constraints only (non-INSERT lines=3718 of 6113) AT 2d65b2158a99444b2437f03f21aa45e542423dcd
USE [master]
GO
/****** Object:  Database [GamifiedLearningPlatform]    Script Date: 4/6/2026 10:29:38 PM ******/
CREATE DATABASE [GamifiedLearningPlatform]
 CONTAINMENT = NONE
 ON  PRIMARY 
( NAME = N'GamifiedLearningPlatform', FILENAME = N'C:\Program Files\Microsoft SQL Server\MSSQL16.SQL2022\MSSQL\DATA\GamifiedLearningPlatform.mdf' , SIZE = 73728KB , MAXSIZE = UNLIMITED, FILEGROWTH = 65536KB )
 LOG ON 
( NAME = N'GamifiedLearningPlatform_log', FILENAME = N'C:\Program Files\Microsoft SQL Server\MSSQL16.SQL2022\MSSQL\DATA\GamifiedLearningPlatform_log.ldf' , SIZE = 8192KB , MAXSIZE = 2048GB , FILEGROWTH = 65536KB )
 WITH CATALOG_COLLATION = DATABASE_DEFAULT, LEDGER = OFF
GO
ALTER DATABASE [GamifiedLearningPlatform] SET COMPATIBILITY_LEVEL = 160
GO
IF (1 = FULLTEXTSERVICEPROPERTY('IsFullTextInstalled'))
begin
EXEC [GamifiedLearningPlatform].[dbo].[sp_fulltext_database] @action = 'enable'
end
GO
ALTER DATABASE [GamifiedLearningPlatform] SET ANSI_NULL_DEFAULT OFF 
GO
ALTER DATABASE [GamifiedLearningPlatform] SET ANSI_NULLS OFF 
GO
ALTER DATABASE [GamifiedLearningPlatform] SET ANSI_PADDING OFF 
GO
ALTER DATABASE [GamifiedLearningPlatform] SET ANSI_WARNINGS OFF 
GO
ALTER DATABASE [GamifiedLearningPlatform] SET ARITHABORT OFF 
GO
ALTER DATABASE [GamifiedLearningPlatform] SET AUTO_CLOSE OFF 
GO
ALTER DATABASE [GamifiedLearningPlatform] SET AUTO_SHRINK OFF 
GO
ALTER DATABASE [GamifiedLearningPlatform] SET AUTO_UPDATE_STATISTICS ON 
GO
ALTER DATABASE [GamifiedLearningPlatform] SET CURSOR_CLOSE_ON_COMMIT OFF 
GO
ALTER DATABASE [GamifiedLearningPlatform] SET CURSOR_DEFAULT  GLOBAL 
GO
ALTER DATABASE [GamifiedLearningPlatform] SET CONCAT_NULL_YIELDS_NULL OFF 
GO
ALTER DATABASE [GamifiedLearningPlatform] SET NUMERIC_ROUNDABORT OFF 
GO
ALTER DATABASE [GamifiedLearningPlatform] SET QUOTED_IDENTIFIER OFF 
GO
ALTER DATABASE [GamifiedLearningPlatform] SET RECURSIVE_TRIGGERS OFF 
GO
ALTER DATABASE [GamifiedLearningPlatform] SET  DISABLE_BROKER 
GO
ALTER DATABASE [GamifiedLearningPlatform] SET AUTO_UPDATE_STATISTICS_ASYNC OFF 
GO
ALTER DATABASE [GamifiedLearningPlatform] SET DATE_CORRELATION_OPTIMIZATION OFF 
GO
ALTER DATABASE [GamifiedLearningPlatform] SET TRUSTWORTHY OFF 
GO
ALTER DATABASE [GamifiedLearningPlatform] SET ALLOW_SNAPSHOT_ISOLATION OFF 
GO
ALTER DATABASE [GamifiedLearningPlatform] SET PARAMETERIZATION SIMPLE 
GO
ALTER DATABASE [GamifiedLearningPlatform] SET READ_COMMITTED_SNAPSHOT OFF 
GO
ALTER DATABASE [GamifiedLearningPlatform] SET HONOR_BROKER_PRIORITY OFF 
GO
ALTER DATABASE [GamifiedLearningPlatform] SET RECOVERY SIMPLE 
GO
ALTER DATABASE [GamifiedLearningPlatform] SET  MULTI_USER 
GO
ALTER DATABASE [GamifiedLearningPlatform] SET PAGE_VERIFY CHECKSUM  
GO
ALTER DATABASE [GamifiedLearningPlatform] SET DB_CHAINING OFF 
GO
ALTER DATABASE [GamifiedLearningPlatform] SET FILESTREAM( NON_TRANSACTED_ACCESS = OFF ) 
GO
ALTER DATABASE [GamifiedLearningPlatform] SET TARGET_RECOVERY_TIME = 60 SECONDS 
GO
ALTER DATABASE [GamifiedLearningPlatform] SET DELAYED_DURABILITY = DISABLED 
GO
ALTER DATABASE [GamifiedLearningPlatform] SET ACCELERATED_DATABASE_RECOVERY = OFF  
GO
ALTER DATABASE [GamifiedLearningPlatform] SET QUERY_STORE = ON
GO
ALTER DATABASE [GamifiedLearningPlatform] SET QUERY_STORE (OPERATION_MODE = READ_WRITE, CLEANUP_POLICY = (STALE_QUERY_THRESHOLD_DAYS = 30), DATA_FLUSH_INTERVAL_SECONDS = 900, INTERVAL_LENGTH_MINUTES = 60, MAX_STORAGE_SIZE_MB = 1000, QUERY_CAPTURE_MODE = AUTO, SIZE_BASED_CLEANUP_MODE = AUTO, MAX_PLANS_PER_QUERY = 200, WAIT_STATS_CAPTURE_MODE = ON)
GO
USE [GamifiedLearningPlatform]
GO
/****** Object:  Table [dbo].[users]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[users](
	[user_id] [bigint] IDENTITY(1,1) NOT NULL,
	[role_id] [bigint] NOT NULL,
	[username] [nvarchar](50) NOT NULL,
	[email] [nvarchar](120) NOT NULL,
	[password_hash] [nvarchar](255) NOT NULL,
	[display_name] [nvarchar](100) NOT NULL,
	[avatar_url] [nvarchar](255) NULL,
	[bio] [nvarchar](500) NULL,
	[status] [nvarchar](30) NOT NULL,
	[xp_total] [int] NOT NULL,
	[level_current] [int] NOT NULL,
	[coins] [int] NOT NULL,
	[streak_days] [int] NOT NULL,
	[last_login_at] [datetime2](0) NULL,
	[email_verified_at] [datetime2](0) NULL,
	[created_at] [datetime2](0) NOT NULL,
	[updated_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_users] PRIMARY KEY CLUSTERED 
(
	[user_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[user_achievements]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[user_achievements](
	[user_achievement_id] [bigint] IDENTITY(1,1) NOT NULL,
	[user_id] [bigint] NOT NULL,
	[achievement_id] [bigint] NOT NULL,
	[progress_value] [decimal](10, 2) NOT NULL,
	[unlocked_at] [datetime2](0) NULL,
	[created_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_user_achievements] PRIMARY KEY CLUSTERED 
(
	[user_achievement_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[game_sessions]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[game_sessions](
	[game_session_id] [bigint] IDENTITY(1,1) NOT NULL,
	[user_id] [bigint] NOT NULL,
	[game_id] [bigint] NOT NULL,
	[game_mode_id] [bigint] NOT NULL,
	[content_package_id] [bigint] NULL,
	[session_seed] [nvarchar](100) NULL,
	[status] [nvarchar](30) NOT NULL,
	[result_code] [nvarchar](20) NULL,
	[started_at] [datetime2](0) NOT NULL,
	[ended_at] [datetime2](0) NULL,
	[duration_sec] [int] NULL,
	[score_total] [int] NOT NULL,
	[xp_earned] [int] NOT NULL,
	[coins_earned] [int] NOT NULL,
	[client_version] [nvarchar](40) NULL,
	[metadata_json] [nvarchar](max) NULL,
	[created_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_game_sessions] PRIMARY KEY CLUSTERED 
(
	[game_session_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  View [dbo].[vw_user_public_profile_summary]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

/* =========================================================
   9. OPTIONAL HELPER VIEWS
   ========================================================= */

CREATE VIEW [dbo].[vw_user_public_profile_summary]
AS
SELECT
    u.user_id,
    u.username,
    u.display_name,
    u.avatar_url,
    u.status,
    u.level_current,
    u.xp_total,
    u.coins,
    u.streak_days,
    COUNT(DISTINCT ua.achievement_id) AS unlocked_achievements,
    COUNT(DISTINCT gs.game_session_id) AS total_sessions
FROM dbo.users u
LEFT JOIN dbo.user_achievements ua
    ON ua.user_id = u.user_id
LEFT JOIN dbo.game_sessions gs
    ON gs.user_id = u.user_id
GROUP BY
    u.user_id,
    u.username,
    u.display_name,
    u.avatar_url,
    u.status,
    u.level_current,
    u.xp_total,
    u.coins,
    u.streak_days;

GO
/****** Object:  Table [dbo].[scores]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[scores](
	[score_id] [bigint] IDENTITY(1,1) NOT NULL,
	[user_id] [bigint] NOT NULL,
	[game_id] [bigint] NOT NULL,
	[game_session_id] [bigint] NOT NULL,
	[score_value] [int] NOT NULL,
	[rank_scope] [nvarchar](30) NOT NULL,
	[created_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_scores] PRIMARY KEY CLUSTERED 
(
	[score_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[games]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[games](
	[game_id] [bigint] IDENTITY(1,1) NOT NULL,
	[code] [nvarchar](50) NOT NULL,
	[name] [nvarchar](100) NOT NULL,
	[game_type] [nvarchar](50) NOT NULL,
	[description] [nvarchar](max) NULL,
	[thumbnail_url] [nvarchar](255) NULL,
	[status] [nvarchar](30) NOT NULL,
	[created_at] [datetime2](0) NOT NULL,
	[updated_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_games] PRIMARY KEY CLUSTERED 
(
	[game_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  View [dbo].[vw_latest_ranked_scores]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

CREATE VIEW [dbo].[vw_latest_ranked_scores]
AS
SELECT
    s.score_id,
    s.user_id,
    u.username,
    u.display_name,
    s.game_id,
    g.name AS game_name,
    s.score_value,
    s.rank_scope,
    s.created_at
FROM dbo.scores s
INNER JOIN dbo.users u
    ON u.user_id = s.user_id
INNER JOIN dbo.games g
    ON g.game_id = s.game_id;

GO
/****** Object:  Table [dbo].[achievements]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[achievements](
	[achievement_id] [bigint] IDENTITY(1,1) NOT NULL,
	[code] [nvarchar](100) NOT NULL,
	[name] [nvarchar](150) NOT NULL,
	[description] [nvarchar](255) NULL,
	[category] [nvarchar](50) NOT NULL,
	[condition_type] [nvarchar](100) NOT NULL,
	[condition_value_json] [nvarchar](max) NOT NULL,
	[xp_reward] [int] NOT NULL,
	[coin_reward] [int] NOT NULL,
	[icon_url] [nvarchar](255) NULL,
	[is_hidden] [bit] NOT NULL,
	[created_at] [datetime2](0) NOT NULL,
	[updated_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_achievements] PRIMARY KEY CLUSTERED 
(
	[achievement_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[answers]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[answers](
	[answer_id] [bigint] IDENTITY(1,1) NOT NULL,
	[question_id] [bigint] NOT NULL,
	[answer_text] [nvarchar](max) NOT NULL,
	[is_correct] [bit] NOT NULL,
	[answer_order] [int] NOT NULL,
	[created_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_answers] PRIMARY KEY CLUSTERED 
(
	[answer_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[audit_logs]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[audit_logs](
	[audit_log_id] [bigint] IDENTITY(1,1) NOT NULL,
	[actor_user_id] [bigint] NULL,
	[action_type] [nvarchar](50) NOT NULL,
	[entity_type] [nvarchar](50) NOT NULL,
	[entity_id] [bigint] NULL,
	[payload_json] [nvarchar](max) NULL,
	[ip_address] [nvarchar](64) NULL,
	[created_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_audit_logs] PRIMARY KEY CLUSTERED 
(
	[audit_log_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[board_snapshots]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[board_snapshots](
	[board_snapshot_id] [bigint] IDENTITY(1,1) NOT NULL,
	[raid_session_id] [bigint] NOT NULL,
	[round_no] [int] NOT NULL,
	[snapshot_no] [int] NOT NULL,
	[board_json] [nvarchar](max) NOT NULL,
	[selected_path_json] [nvarchar](max) NULL,
	[refill_queue_json] [nvarchar](max) NULL,
	[active_tile_effects_json] [nvarchar](max) NULL,
	[reason_code] [nvarchar](30) NOT NULL,
	[created_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_board_snapshots] PRIMARY KEY CLUSTERED 
(
	[board_snapshot_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[boss_action_events]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[boss_action_events](
	[boss_action_event_id] [bigint] IDENTITY(1,1) NOT NULL,
	[raid_session_id] [bigint] NOT NULL,
	[round_no] [int] NOT NULL,
	[boss_skill_id] [bigint] NULL,
	[action_type] [nvarchar](50) NOT NULL,
	[target_scope] [nvarchar](50) NOT NULL,
	[effect_value] [int] NOT NULL,
	[payload_json] [nvarchar](max) NULL,
	[acted_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_boss_action_events] PRIMARY KEY CLUSTERED 
(
	[boss_action_event_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[boss_phases]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[boss_phases](
	[boss_phase_id] [bigint] IDENTITY(1,1) NOT NULL,
	[boss_id] [bigint] NOT NULL,
	[phase_no] [int] NOT NULL,
	[name] [nvarchar](100) NOT NULL,
	[start_hp_pct] [decimal](5, 2) NOT NULL,
	[end_hp_pct] [decimal](5, 2) NOT NULL,
	[description] [nvarchar](max) NULL,
	[phase_rules_json] [nvarchar](max) NULL,
	[created_at] [datetime2](0) NOT NULL,
	[updated_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_boss_phases] PRIMARY KEY CLUSTERED 
(
	[boss_phase_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[boss_skills]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[boss_skills](
	[boss_skill_id] [bigint] IDENTITY(1,1) NOT NULL,
	[boss_id] [bigint] NOT NULL,
	[code] [nvarchar](50) NOT NULL,
	[name] [nvarchar](150) NOT NULL,
	[description] [nvarchar](max) NULL,
	[trigger_type] [nvarchar](50) NOT NULL,
	[action_type] [nvarchar](50) NOT NULL,
	[target_scope] [nvarchar](50) NOT NULL,
	[power_value] [int] NOT NULL,
	[cooldown_rounds] [int] NOT NULL,
	[metadata_json] [nvarchar](max) NULL,
	[created_at] [datetime2](0) NOT NULL,
	[updated_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_boss_skills] PRIMARY KEY CLUSTERED 
(
	[boss_skill_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[bosses]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[bosses](
	[boss_id] [bigint] IDENTITY(1,1) NOT NULL,
	[code] [nvarchar](50) NOT NULL,
	[name] [nvarchar](150) NOT NULL,
	[description] [nvarchar](max) NULL,
	[avatar_url] [nvarchar](255) NULL,
	[base_hp] [int] NOT NULL,
	[base_shield] [int] NOT NULL,
	[rage_threshold] [int] NOT NULL,
	[element_type] [nvarchar](30) NOT NULL,
	[created_at] [datetime2](0) NOT NULL,
	[updated_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_bosses] PRIMARY KEY CLUSTERED 
(
	[boss_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[content_packages]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[content_packages](
	[content_package_id] [bigint] IDENTITY(1,1) NOT NULL,
	[game_id] [bigint] NOT NULL,
	[package_type] [nvarchar](50) NOT NULL,
	[title] [nvarchar](150) NOT NULL,
	[subject_name] [nvarchar](100) NULL,
	[language_code] [nvarchar](10) NOT NULL,
	[difficulty] [nvarchar](30) NOT NULL,
	[description] [nvarchar](max) NULL,
	[is_active] [bit] NOT NULL,
	[created_by] [bigint] NULL,
	[created_at] [datetime2](0) NOT NULL,
	[updated_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_content_packages] PRIMARY KEY CLUSTERED 
(
	[content_package_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[core_word_guess_events]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[core_word_guess_events](
	[core_word_guess_event_id] [bigint] IDENTITY(1,1) NOT NULL,
	[raid_session_id] [bigint] NOT NULL,
	[round_no] [int] NOT NULL,
	[stage_core_word_id] [bigint] NOT NULL,
	[guessed_word] [nvarchar](100) NOT NULL,
	[is_correct] [bit] NOT NULL,
	[penalty_value] [int] NOT NULL,
	[reward_damage] [int] NOT NULL,
	[guessed_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_core_word_guess_events] PRIMARY KEY CLUSTERED 
(
	[core_word_guess_event_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[daily_challenge_tasks]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[daily_challenge_tasks](
	[daily_challenge_task_id] [bigint] IDENTITY(1,1) NOT NULL,
	[daily_challenge_id] [bigint] NOT NULL,
	[task_type] [nvarchar](100) NOT NULL,
	[game_id] [bigint] NULL,
	[stage_id] [bigint] NULL,
	[target_value] [int] NOT NULL,
	[reward_xp] [int] NOT NULL,
	[reward_coins] [int] NOT NULL,
	[sort_order] [int] NOT NULL,
	[payload_json] [nvarchar](max) NULL,
	[created_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_daily_challenge_tasks] PRIMARY KEY CLUSTERED 
(
	[daily_challenge_task_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[daily_challenges]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[daily_challenges](
	[daily_challenge_id] [bigint] IDENTITY(1,1) NOT NULL,
	[challenge_date] [date] NOT NULL,
	[title] [nvarchar](150) NOT NULL,
	[description] [nvarchar](255) NULL,
	[status] [nvarchar](30) NOT NULL,
	[created_at] [datetime2](0) NOT NULL,
	[updated_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_daily_challenges] PRIMARY KEY CLUSTERED 
(
	[daily_challenge_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[email_verification_tokens]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[email_verification_tokens](
	[email_verification_token_id] [bigint] IDENTITY(1,1) NOT NULL,
	[user_id] [bigint] NOT NULL,
	[token_hash] [nvarchar](255) NOT NULL,
	[expires_at] [datetime2](0) NOT NULL,
	[used_at] [datetime2](0) NULL,
	[created_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_email_verification_tokens] PRIMARY KEY CLUSTERED 
(
	[email_verification_token_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[game_modes]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[game_modes](
	[game_mode_id] [bigint] IDENTITY(1,1) NOT NULL,
	[game_id] [bigint] NOT NULL,
	[code] [nvarchar](50) NOT NULL,
	[name] [nvarchar](100) NOT NULL,
	[description] [nvarchar](255) NULL,
	[is_ranked] [bit] NOT NULL,
	[status] [nvarchar](30) NOT NULL,
	[created_at] [datetime2](0) NOT NULL,
	[updated_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_game_modes] PRIMARY KEY CLUSTERED 
(
	[game_mode_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[leaderboard_snapshots]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[leaderboard_snapshots](
	[leaderboard_snapshot_id] [bigint] IDENTITY(1,1) NOT NULL,
	[snapshot_date] [date] NOT NULL,
	[scope_type] [nvarchar](30) NOT NULL,
	[period_start_date] [date] NOT NULL,
	[period_end_date] [date] NOT NULL,
	[game_id] [bigint] NULL,
	[user_id] [bigint] NOT NULL,
	[score_value] [int] NOT NULL,
	[xp_value] [int] NOT NULL,
	[rank_no] [int] NOT NULL,
	[created_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_leaderboard_snapshots] PRIMARY KEY CLUSTERED 
(
	[leaderboard_snapshot_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[level_configs]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[level_configs](
	[level_config_id] [bigint] IDENTITY(1,1) NOT NULL,
	[level_no] [int] NOT NULL,
	[xp_required_total] [int] NOT NULL,
	[coin_reward] [int] NOT NULL,
	[title_reward] [nvarchar](100) NULL,
	[created_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_level_configs] PRIMARY KEY CLUSTERED 
(
	[level_config_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[notifications]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[notifications](
	[notification_id] [bigint] IDENTITY(1,1) NOT NULL,
	[user_id] [bigint] NOT NULL,
	[notification_type] [nvarchar](50) NOT NULL,
	[title] [nvarchar](150) NOT NULL,
	[content] [nvarchar](max) NOT NULL,
	[is_read] [bit] NOT NULL,
	[read_at] [datetime2](0) NULL,
	[created_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_notifications] PRIMARY KEY CLUSTERED 
(
	[notification_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[password_reset_tokens]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[password_reset_tokens](
	[password_reset_token_id] [bigint] IDENTITY(1,1) NOT NULL,
	[user_id] [bigint] NOT NULL,
	[token_hash] [nvarchar](255) NOT NULL,
	[expires_at] [datetime2](0) NOT NULL,
	[used_at] [datetime2](0) NULL,
	[created_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_password_reset_tokens] PRIMARY KEY CLUSTERED 
(
	[password_reset_token_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[player_skills]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[player_skills](
	[player_skill_id] [bigint] IDENTITY(1,1) NOT NULL,
	[code] [nvarchar](50) NOT NULL,
	[name] [nvarchar](100) NOT NULL,
	[description] [nvarchar](255) NULL,
	[skill_type] [nvarchar](50) NOT NULL,
	[mana_cost] [int] NOT NULL,
	[cooldown_rounds] [int] NOT NULL,
	[default_charges] [int] NOT NULL,
	[effect_json] [nvarchar](max) NULL,
	[is_active] [bit] NOT NULL,
	[created_at] [datetime2](0) NOT NULL,
	[updated_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_player_skills] PRIMARY KEY CLUSTERED 
(
	[player_skill_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[question_sets]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[question_sets](
	[question_set_id] [bigint] IDENTITY(1,1) NOT NULL,
	[content_package_id] [bigint] NOT NULL,
	[title] [nvarchar](150) NOT NULL,
	[description] [nvarchar](max) NULL,
	[total_questions] [int] NOT NULL,
	[time_limit_sec] [int] NULL,
	[status] [nvarchar](30) NOT NULL,
	[created_at] [datetime2](0) NOT NULL,
	[updated_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_question_sets] PRIMARY KEY CLUSTERED 
(
	[question_set_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[questions]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[questions](
	[question_id] [bigint] IDENTITY(1,1) NOT NULL,
	[question_set_id] [bigint] NOT NULL,
	[question_type] [nvarchar](50) NOT NULL,
	[question_text] [nvarchar](max) NOT NULL,
	[explanation] [nvarchar](max) NULL,
	[difficulty] [nvarchar](30) NOT NULL,
	[points_base] [int] NOT NULL,
	[time_limit_sec] [int] NULL,
	[order_no] [int] NOT NULL,
	[status] [nvarchar](30) NOT NULL,
	[metadata_json] [nvarchar](max) NULL,
	[created_at] [datetime2](0) NOT NULL,
	[updated_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_questions] PRIMARY KEY CLUSTERED 
(
	[question_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[quiz_attempts]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[quiz_attempts](
	[quiz_attempt_id] [bigint] IDENTITY(1,1) NOT NULL,
	[game_session_id] [bigint] NOT NULL,
	[question_id] [bigint] NOT NULL,
	[selected_answer_id] [bigint] NULL,
	[answer_text_raw] [nvarchar](max) NULL,
	[is_correct] [bit] NOT NULL,
	[response_time_ms] [int] NULL,
	[points_earned] [int] NOT NULL,
	[created_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_quiz_attempts] PRIMARY KEY CLUSTERED 
(
	[quiz_attempt_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[raid_rounds]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[raid_rounds](
	[raid_round_id] [bigint] IDENTITY(1,1) NOT NULL,
	[raid_session_id] [bigint] NOT NULL,
	[round_no] [int] NOT NULL,
	[round_status] [nvarchar](20) NOT NULL,
	[timer_started_at] [datetime2](0) NULL,
	[timer_ended_at] [datetime2](0) NULL,
	[words_submitted_count] [int] NOT NULL,
	[damage_dealt] [int] NOT NULL,
	[damage_taken] [int] NOT NULL,
	[mana_delta] [int] NOT NULL,
	[combo_end_value] [int] NOT NULL,
	[notes_json] [nvarchar](max) NULL,
	[created_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_raid_rounds] PRIMARY KEY CLUSTERED 
(
	[raid_round_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[raid_sessions]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[raid_sessions](
	[raid_session_id] [bigint] IDENTITY(1,1) NOT NULL,
	[game_session_id] [bigint] NOT NULL,
	[stage_id] [bigint] NOT NULL,
	[status] [nvarchar](20) NOT NULL,
	[seed] [nvarchar](100) NULL,
	[current_round] [int] NOT NULL,
	[boss_phase_no] [int] NOT NULL,
	[boss_hp_remaining] [int] NOT NULL,
	[boss_shield_remaining] [int] NOT NULL,
	[rage_value] [int] NOT NULL,
	[combo_count] [int] NOT NULL,
	[mana_value] [int] NOT NULL,
	[total_score] [int] NOT NULL,
	[clue_progress_json] [nvarchar](max) NULL,
	[started_at] [datetime2](0) NOT NULL,
	[ended_at] [datetime2](0) NULL,
 CONSTRAINT [PK_raid_sessions] PRIMARY KEY CLUSTERED 
(
	[raid_session_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[review_attempt_events]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[review_attempt_events](
	[review_attempt_event_id] [bigint] IDENTITY(1,1) NOT NULL,
	[game_session_id] [bigint] NOT NULL,
	[review_question_id] [bigint] NOT NULL,
	[word_id] [bigint] NULL,
	[selected_option_id] [bigint] NULL,
	[answer_text_raw] [nvarchar](max) NULL,
	[is_correct] [bit] NOT NULL,
	[mastery_delta] [decimal](6, 2) NOT NULL,
	[reward_xp] [int] NOT NULL,
	[created_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_review_attempt_events] PRIMARY KEY CLUSTERED 
(
	[review_attempt_event_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[review_question_options]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[review_question_options](
	[review_question_option_id] [bigint] IDENTITY(1,1) NOT NULL,
	[review_question_id] [bigint] NOT NULL,
	[option_text] [nvarchar](max) NOT NULL,
	[is_correct] [bit] NOT NULL,
	[option_order] [int] NOT NULL,
	[created_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_review_question_options] PRIMARY KEY CLUSTERED 
(
	[review_question_option_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[review_questions]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[review_questions](
	[review_question_id] [bigint] IDENTITY(1,1) NOT NULL,
	[word_id] [bigint] NOT NULL,
	[question_type] [nvarchar](50) NOT NULL,
	[prompt_text] [nvarchar](max) NOT NULL,
	[explanation] [nvarchar](max) NULL,
	[difficulty] [nvarchar](30) NOT NULL,
	[status] [nvarchar](30) NOT NULL,
	[metadata_json] [nvarchar](max) NULL,
	[created_at] [datetime2](0) NOT NULL,
	[updated_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_review_questions] PRIMARY KEY CLUSTERED 
(
	[review_question_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[reward_transactions]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[reward_transactions](
	[reward_transaction_id] [bigint] IDENTITY(1,1) NOT NULL,
	[user_id] [bigint] NOT NULL,
	[source_type] [nvarchar](50) NOT NULL,
	[source_id] [bigint] NULL,
	[xp_delta] [int] NOT NULL,
	[coin_delta] [int] NOT NULL,
	[description] [nvarchar](255) NULL,
	[created_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_reward_transactions] PRIMARY KEY CLUSTERED 
(
	[reward_transaction_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[roles]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[roles](
	[role_id] [bigint] IDENTITY(1,1) NOT NULL,
	[code] [nvarchar](50) NOT NULL,
	[name] [nvarchar](100) NOT NULL,
	[description] [nvarchar](255) NULL,
	[created_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_roles] PRIMARY KEY CLUSTERED 
(
	[role_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[skill_use_events]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[skill_use_events](
	[skill_use_event_id] [bigint] IDENTITY(1,1) NOT NULL,
	[raid_session_id] [bigint] NOT NULL,
	[round_no] [int] NOT NULL,
	[player_skill_id] [bigint] NOT NULL,
	[mana_cost_paid] [int] NOT NULL,
	[charge_cost] [int] NOT NULL,
	[result_json] [nvarchar](max) NULL,
	[used_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_skill_use_events] PRIMARY KEY CLUSTERED 
(
	[skill_use_event_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[stage_core_words]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[stage_core_words](
	[stage_core_word_id] [bigint] IDENTITY(1,1) NOT NULL,
	[stage_id] [bigint] NOT NULL,
	[word_id] [bigint] NOT NULL,
	[reveal_order] [int] NOT NULL,
	[clue_text_override] [nvarchar](255) NULL,
	[is_required] [bit] NOT NULL,
	[bonus_damage] [int] NOT NULL,
	[bonus_xp] [int] NOT NULL,
	[created_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_stage_core_words] PRIMARY KEY CLUSTERED 
(
	[stage_core_word_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[stage_objectives]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[stage_objectives](
	[stage_objective_id] [bigint] IDENTITY(1,1) NOT NULL,
	[stage_id] [bigint] NOT NULL,
	[objective_type] [nvarchar](50) NOT NULL,
	[description] [nvarchar](255) NOT NULL,
	[target_value] [int] NOT NULL,
	[reward_xp] [int] NOT NULL,
	[reward_coins] [int] NOT NULL,
	[is_required] [bit] NOT NULL,
	[sort_order] [int] NOT NULL,
	[metadata_json] [nvarchar](max) NULL,
	[created_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_stage_objectives] PRIMARY KEY CLUSTERED 
(
	[stage_objective_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[stage_skills]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[stage_skills](
	[stage_skill_id] [bigint] IDENTITY(1,1) NOT NULL,
	[stage_id] [bigint] NOT NULL,
	[player_skill_id] [bigint] NOT NULL,
	[initial_charges] [int] NOT NULL,
	[unlocked_at_round] [int] NULL,
	[is_enabled] [bit] NOT NULL,
	[created_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_stage_skills] PRIMARY KEY CLUSTERED 
(
	[stage_skill_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[stage_tile_rules]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[stage_tile_rules](
	[stage_tile_rule_id] [bigint] IDENTITY(1,1) NOT NULL,
	[stage_id] [bigint] NOT NULL,
	[tile_effect_type_id] [bigint] NOT NULL,
	[trigger_type] [nvarchar](50) NOT NULL,
	[trigger_every_rounds] [int] NULL,
	[max_active_tiles] [int] NULL,
	[intensity_value] [int] NOT NULL,
	[metadata_json] [nvarchar](max) NULL,
	[created_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_stage_tile_rules] PRIMARY KEY CLUSTERED 
(
	[stage_tile_rule_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[stages]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[stages](
	[stage_id] [bigint] IDENTITY(1,1) NOT NULL,
	[code] [nvarchar](50) NOT NULL,
	[game_id] [bigint] NOT NULL,
	[chapter_no] [int] NOT NULL,
	[stage_no] [int] NOT NULL,
	[name] [nvarchar](150) NOT NULL,
	[topic_id] [bigint] NULL,
	[boss_id] [bigint] NOT NULL,
	[vocabulary_set_id] [bigint] NOT NULL,
	[board_rows] [int] NOT NULL,
	[board_cols] [int] NOT NULL,
	[turn_limit] [int] NOT NULL,
	[time_per_round_sec] [int] NOT NULL,
	[difficulty] [nvarchar](20) NOT NULL,
	[status] [nvarchar](20) NOT NULL,
	[description] [nvarchar](max) NULL,
	[created_at] [datetime2](0) NOT NULL,
	[updated_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_stages] PRIMARY KEY CLUSTERED 
(
	[stage_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[tile_effect_types]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[tile_effect_types](
	[tile_effect_type_id] [bigint] IDENTITY(1,1) NOT NULL,
	[code] [nvarchar](50) NOT NULL,
	[name] [nvarchar](100) NOT NULL,
	[description] [nvarchar](255) NULL,
	[default_duration_rounds] [int] NOT NULL,
	[metadata_json] [nvarchar](max) NULL,
	[created_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_tile_effect_types] PRIMARY KEY CLUSTERED 
(
	[tile_effect_type_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[tile_status_events]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[tile_status_events](
	[tile_status_event_id] [bigint] IDENTITY(1,1) NOT NULL,
	[raid_session_id] [bigint] NOT NULL,
	[round_no] [int] NOT NULL,
	[tile_row] [int] NOT NULL,
	[tile_col] [int] NOT NULL,
	[tile_effect_type_id] [bigint] NOT NULL,
	[action_type] [nvarchar](30) NOT NULL,
	[duration_rounds] [int] NOT NULL,
	[payload_json] [nvarchar](max) NULL,
	[created_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_tile_status_events] PRIMARY KEY CLUSTERED 
(
	[tile_status_event_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[user_boss_records]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[user_boss_records](
	[user_boss_record_id] [bigint] IDENTITY(1,1) NOT NULL,
	[user_id] [bigint] NOT NULL,
	[boss_id] [bigint] NOT NULL,
	[encounters_count] [int] NOT NULL,
	[defeats_count] [int] NOT NULL,
	[fastest_clear_time_sec] [int] NULL,
	[total_damage_dealt] [int] NOT NULL,
	[last_defeated_at] [datetime2](0) NULL,
	[updated_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_user_boss_records] PRIMARY KEY CLUSTERED 
(
	[user_boss_record_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[user_daily_challenge_tasks]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[user_daily_challenge_tasks](
	[user_daily_challenge_task_id] [bigint] IDENTITY(1,1) NOT NULL,
	[user_daily_challenge_id] [bigint] NOT NULL,
	[daily_challenge_task_id] [bigint] NOT NULL,
	[progress_value] [int] NOT NULL,
	[is_completed] [bit] NOT NULL,
	[claimed_at] [datetime2](0) NULL,
	[created_at] [datetime2](0) NOT NULL,
	[updated_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_user_daily_challenge_tasks] PRIMARY KEY CLUSTERED 
(
	[user_daily_challenge_task_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[user_daily_challenges]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[user_daily_challenges](
	[user_daily_challenge_id] [bigint] IDENTITY(1,1) NOT NULL,
	[user_id] [bigint] NOT NULL,
	[daily_challenge_id] [bigint] NOT NULL,
	[progress_value] [int] NOT NULL,
	[total_reward_xp] [int] NOT NULL,
	[total_reward_coins] [int] NOT NULL,
	[is_completed] [bit] NOT NULL,
	[claimed_at] [datetime2](0) NULL,
	[created_at] [datetime2](0) NOT NULL,
	[updated_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_user_daily_challenges] PRIMARY KEY CLUSTERED 
(
	[user_daily_challenge_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[user_game_stats]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[user_game_stats](
	[user_game_stat_id] [bigint] IDENTITY(1,1) NOT NULL,
	[user_id] [bigint] NOT NULL,
	[game_id] [bigint] NOT NULL,
	[total_sessions] [int] NOT NULL,
	[total_wins] [int] NOT NULL,
	[total_losses] [int] NOT NULL,
	[total_score] [bigint] NOT NULL,
	[best_score] [int] NOT NULL,
	[total_play_time_sec] [bigint] NOT NULL,
	[updated_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_user_game_stats] PRIMARY KEY CLUSTERED 
(
	[user_game_stat_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[user_loadouts]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[user_loadouts](
	[user_loadout_id] [bigint] IDENTITY(1,1) NOT NULL,
	[user_id] [bigint] NOT NULL,
	[selected_avatar_key] [nvarchar](50) NOT NULL,
	[selected_unit_code] [nvarchar](50) NOT NULL,
	[created_at] [datetime2](0) NOT NULL,
	[updated_at] [datetime2](0) NOT NULL,
PRIMARY KEY CLUSTERED 
(
	[user_loadout_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[user_refresh_tokens]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[user_refresh_tokens](
	[refresh_token_id] [bigint] IDENTITY(1,1) NOT NULL,
	[user_id] [bigint] NOT NULL,
	[token_hash] [nvarchar](255) NOT NULL,
	[issued_at] [datetime2](0) NOT NULL,
	[expires_at] [datetime2](0) NOT NULL,
	[revoked_at] [datetime2](0) NULL,
	[device_name] [nvarchar](120) NULL,
	[ip_address] [nvarchar](64) NULL,
	[user_agent] [nvarchar](500) NULL,
	[created_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_user_refresh_tokens] PRIMARY KEY CLUSTERED 
(
	[refresh_token_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[user_settings]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[user_settings](
	[user_settings_id] [bigint] IDENTITY(1,1) NOT NULL,
	[user_id] [bigint] NOT NULL,
	[language_code] [nvarchar](10) NOT NULL,
	[timezone_name] [nvarchar](100) NOT NULL,
	[sound_enabled] [bit] NOT NULL,
	[music_enabled] [bit] NOT NULL,
	[email_notifications] [bit] NOT NULL,
	[theme] [nvarchar](30) NOT NULL,
	[reduced_motion] [bit] NOT NULL,
	[created_at] [datetime2](0) NOT NULL,
	[updated_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_user_settings] PRIMARY KEY CLUSTERED 
(
	[user_settings_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[user_stage_progress]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[user_stage_progress](
	[user_stage_progress_id] [bigint] IDENTITY(1,1) NOT NULL,
	[user_id] [bigint] NOT NULL,
	[stage_id] [bigint] NOT NULL,
	[best_score] [int] NOT NULL,
	[best_clear_time_sec] [int] NULL,
	[clear_count] [int] NOT NULL,
	[fail_count] [int] NOT NULL,
	[last_result] [nvarchar](20) NULL,
	[stars_earned] [int] NOT NULL,
	[highest_combo] [int] NOT NULL,
	[total_words_found] [int] NOT NULL,
	[total_core_words_guessed] [int] NOT NULL,
	[unlocked_at] [datetime2](0) NULL,
	[first_cleared_at] [datetime2](0) NULL,
	[last_played_at] [datetime2](0) NULL,
	[updated_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_user_stage_progress] PRIMARY KEY CLUSTERED 
(
	[user_stage_progress_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[user_word_mastery]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[user_word_mastery](
	[user_word_mastery_id] [bigint] IDENTITY(1,1) NOT NULL,
	[user_id] [bigint] NOT NULL,
	[word_id] [bigint] NOT NULL,
	[times_seen] [int] NOT NULL,
	[times_found] [int] NOT NULL,
	[times_guessed] [int] NOT NULL,
	[times_reviewed] [int] NOT NULL,
	[times_answered_correct] [int] NOT NULL,
	[mastery_score] [decimal](6, 2) NOT NULL,
	[mastery_state] [nvarchar](30) NOT NULL,
	[weakness_score] [decimal](6, 2) NOT NULL,
	[last_seen_at] [datetime2](0) NULL,
	[last_found_at] [datetime2](0) NULL,
	[last_reviewed_at] [datetime2](0) NULL,
	[last_mastered_at] [datetime2](0) NULL,
	[created_at] [datetime2](0) NOT NULL,
	[updated_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_user_word_mastery] PRIMARY KEY CLUSTERED 
(
	[user_word_mastery_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[vocabulary_sets]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[vocabulary_sets](
	[vocabulary_set_id] [bigint] IDENTITY(1,1) NOT NULL,
	[content_package_id] [bigint] NOT NULL,
	[topic_id] [bigint] NULL,
	[title] [nvarchar](150) NOT NULL,
	[language_code] [nvarchar](10) NOT NULL,
	[difficulty] [nvarchar](30) NOT NULL,
	[description] [nvarchar](max) NULL,
	[total_words] [int] NOT NULL,
	[is_active] [bit] NOT NULL,
	[created_at] [datetime2](0) NOT NULL,
	[updated_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_vocabulary_sets] PRIMARY KEY CLUSTERED 
(
	[vocabulary_set_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[vocabulary_topics]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[vocabulary_topics](
	[topic_id] [bigint] IDENTITY(1,1) NOT NULL,
	[code] [nvarchar](50) NOT NULL,
	[name] [nvarchar](100) NOT NULL,
	[description] [nvarchar](255) NULL,
	[is_active] [bit] NOT NULL,
	[created_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_vocabulary_topics] PRIMARY KEY CLUSTERED 
(
	[topic_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[vocabulary_words]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[vocabulary_words](
	[word_id] [bigint] IDENTITY(1,1) NOT NULL,
	[vocabulary_set_id] [bigint] NOT NULL,
	[word_text] [nvarchar](100) NOT NULL,
	[normalized_text] [nvarchar](100) NOT NULL,
	[part_of_speech] [nvarchar](50) NULL,
	[meaning_vi] [nvarchar](255) NULL,
	[meaning_en] [nvarchar](255) NULL,
	[ipa] [nvarchar](100) NULL,
	[audio_url] [nvarchar](255) NULL,
	[level_cefr] [nvarchar](20) NULL,
	[difficulty_weight] [int] NOT NULL,
	[frequency_rank] [int] NULL,
	[is_target_default] [bit] NOT NULL,
	[is_active] [bit] NOT NULL,
	[created_at] [datetime2](0) NOT NULL,
	[updated_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_vocabulary_words] PRIMARY KEY CLUSTERED 
(
	[word_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO
/****** Object:  Table [dbo].[word_examples]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[word_examples](
	[word_example_id] [bigint] IDENTITY(1,1) NOT NULL,
	[word_id] [bigint] NOT NULL,
	[example_text] [nvarchar](max) NOT NULL,
	[translation_text] [nvarchar](max) NULL,
	[created_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_word_examples] PRIMARY KEY CLUSTERED 
(
	[word_example_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
/****** Object:  Table [dbo].[word_submit_events]    Script Date: 4/6/2026 10:29:39 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[word_submit_events](
	[word_submit_event_id] [bigint] IDENTITY(1,1) NOT NULL,
	[raid_session_id] [bigint] NOT NULL,
	[round_no] [int] NOT NULL,
	[submitted_word] [nvarchar](100) NOT NULL,
	[vocabulary_word_id] [bigint] NULL,
	[word_type] [nvarchar](30) NOT NULL,
	[path_json] [nvarchar](max) NOT NULL,
	[length_value] [int] NOT NULL,
	[base_score] [int] NOT NULL,
	[damage_value] [int] NOT NULL,
	[clue_points] [int] NOT NULL,
	[mana_gain] [int] NOT NULL,
	[combo_after] [int] NOT NULL,
	[is_valid] [bit] NOT NULL,
	[rejection_reason] [nvarchar](255) NULL,
	[submitted_at] [datetime2](0) NOT NULL,
 CONSTRAINT [PK_word_submit_events] PRIMARY KEY CLUSTERED 
(
	[word_submit_event_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO
SET IDENTITY_INSERT [dbo].[achievements] ON 

SET IDENTITY_INSERT [dbo].[achievements] OFF
GO
SET IDENTITY_INSERT [dbo].[answers] ON 

SET IDENTITY_INSERT [dbo].[answers] OFF
GO
SET IDENTITY_INSERT [dbo].[board_snapshots] ON 

SET IDENTITY_INSERT [dbo].[board_snapshots] OFF
GO
SET IDENTITY_INSERT [dbo].[boss_phases] ON 

SET IDENTITY_INSERT [dbo].[boss_phases] OFF
GO
SET IDENTITY_INSERT [dbo].[bosses] ON 

SET IDENTITY_INSERT [dbo].[bosses] OFF
GO
SET IDENTITY_INSERT [dbo].[content_packages] ON 

SET IDENTITY_INSERT [dbo].[content_packages] OFF
GO
SET IDENTITY_INSERT [dbo].[game_modes] ON 

SET IDENTITY_INSERT [dbo].[game_modes] OFF
GO
SET IDENTITY_INSERT [dbo].[game_sessions] ON 

SET IDENTITY_INSERT [dbo].[game_sessions] OFF
GO
SET IDENTITY_INSERT [dbo].[games] ON 

SET IDENTITY_INSERT [dbo].[games] OFF
GO
SET IDENTITY_INSERT [dbo].[level_configs] ON 

SET IDENTITY_INSERT [dbo].[level_configs] OFF
GO
SET IDENTITY_INSERT [dbo].[player_skills] ON 

SET IDENTITY_INSERT [dbo].[player_skills] OFF
GO
SET IDENTITY_INSERT [dbo].[question_sets] ON 

SET IDENTITY_INSERT [dbo].[question_sets] OFF
GO
SET IDENTITY_INSERT [dbo].[questions] ON 

SET IDENTITY_INSERT [dbo].[questions] OFF
GO
SET IDENTITY_INSERT [dbo].[quiz_attempts] ON 

SET IDENTITY_INSERT [dbo].[quiz_attempts] OFF
GO
SET IDENTITY_INSERT [dbo].[raid_sessions] ON 

SET IDENTITY_INSERT [dbo].[raid_sessions] OFF
GO
SET IDENTITY_INSERT [dbo].[roles] ON 

SET IDENTITY_INSERT [dbo].[roles] OFF
GO
SET IDENTITY_INSERT [dbo].[stage_core_words] ON 

SET IDENTITY_INSERT [dbo].[stage_core_words] OFF
GO
SET IDENTITY_INSERT [dbo].[stage_objectives] ON 

SET IDENTITY_INSERT [dbo].[stage_objectives] OFF
GO
SET IDENTITY_INSERT [dbo].[stage_skills] ON 

SET IDENTITY_INSERT [dbo].[stage_skills] OFF
GO
SET IDENTITY_INSERT [dbo].[stages] ON 

SET IDENTITY_INSERT [dbo].[stages] OFF
GO
SET IDENTITY_INSERT [dbo].[tile_effect_types] ON 

SET IDENTITY_INSERT [dbo].[tile_effect_types] OFF
GO
SET IDENTITY_INSERT [dbo].[user_loadouts] ON 

SET IDENTITY_INSERT [dbo].[user_loadouts] OFF
GO
SET IDENTITY_INSERT [dbo].[user_stage_progress] ON 

SET IDENTITY_INSERT [dbo].[user_stage_progress] OFF
GO
SET IDENTITY_INSERT [dbo].[users] ON 

SET IDENTITY_INSERT [dbo].[users] OFF
GO
SET IDENTITY_INSERT [dbo].[vocabulary_sets] ON 

SET IDENTITY_INSERT [dbo].[vocabulary_sets] OFF
GO
SET IDENTITY_INSERT [dbo].[vocabulary_topics] ON 

SET IDENTITY_INSERT [dbo].[vocabulary_topics] OFF
GO
SET IDENTITY_INSERT [dbo].[vocabulary_words] ON 

GO
GO
GO
GO
GO
GO
GO
GO
GO
GO
GO
GO
GO
GO
GO
GO
GO
GO
GO
GO
SET IDENTITY_INSERT [dbo].[vocabulary_words] OFF
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [UQ_achievements_code]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[achievements] ADD  CONSTRAINT [UQ_achievements_code] UNIQUE NONCLUSTERED 
(
	[code] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [IX_achievements_category]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_achievements_category] ON [dbo].[achievements]
(
	[category] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [UQ_answers_question_id_answer_order]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[answers] ADD  CONSTRAINT [UQ_answers_question_id_answer_order] UNIQUE NONCLUSTERED 
(
	[question_id] ASC,
	[answer_order] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_answers_question_id]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_answers_question_id] ON [dbo].[answers]
(
	[question_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_audit_logs_actor_user_id_created_at]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_audit_logs_actor_user_id_created_at] ON [dbo].[audit_logs]
(
	[actor_user_id] ASC,
	[created_at] DESC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [UQ_board_snapshots_raid_session_id_round_no_snapshot_no]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[board_snapshots] ADD  CONSTRAINT [UQ_board_snapshots_raid_session_id_round_no_snapshot_no] UNIQUE NONCLUSTERED 
(
	[raid_session_id] ASC,
	[round_no] ASC,
	[snapshot_no] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_board_snapshots_raid_session_id_created_at]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_board_snapshots_raid_session_id_created_at] ON [dbo].[board_snapshots]
(
	[raid_session_id] ASC,
	[created_at] DESC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_boss_action_events_raid_session_id_acted_at]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_boss_action_events_raid_session_id_acted_at] ON [dbo].[boss_action_events]
(
	[raid_session_id] ASC,
	[acted_at] DESC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [UQ_boss_phases_boss_id_phase_no]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[boss_phases] ADD  CONSTRAINT [UQ_boss_phases_boss_id_phase_no] UNIQUE NONCLUSTERED 
(
	[boss_id] ASC,
	[phase_no] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [UQ_boss_skills_boss_id_code]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[boss_skills] ADD  CONSTRAINT [UQ_boss_skills_boss_id_code] UNIQUE NONCLUSTERED 
(
	[boss_id] ASC,
	[code] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_boss_skills_boss_id]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_boss_skills_boss_id] ON [dbo].[boss_skills]
(
	[boss_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [UQ_bosses_code]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[bosses] ADD  CONSTRAINT [UQ_bosses_code] UNIQUE NONCLUSTERED 
(
	[code] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [IX_content_packages_game_id_package_type]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_content_packages_game_id_package_type] ON [dbo].[content_packages]
(
	[game_id] ASC,
	[package_type] ASC,
	[is_active] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_core_word_guess_events_raid_session_id_guessed_at]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_core_word_guess_events_raid_session_id_guessed_at] ON [dbo].[core_word_guess_events]
(
	[raid_session_id] ASC,
	[guessed_at] DESC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [UQ_daily_challenge_tasks_challenge_id_sort_order]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[daily_challenge_tasks] ADD  CONSTRAINT [UQ_daily_challenge_tasks_challenge_id_sort_order] UNIQUE NONCLUSTERED 
(
	[daily_challenge_id] ASC,
	[sort_order] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_daily_challenge_tasks_game_id_stage_id]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_daily_challenge_tasks_game_id_stage_id] ON [dbo].[daily_challenge_tasks]
(
	[game_id] ASC,
	[stage_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [UQ_daily_challenges_challenge_date_title]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[daily_challenges] ADD  CONSTRAINT [UQ_daily_challenges_challenge_date_title] UNIQUE NONCLUSTERED 
(
	[challenge_date] ASC,
	[title] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [IX_daily_challenges_challenge_date_status]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_daily_challenges_challenge_date_status] ON [dbo].[daily_challenges]
(
	[challenge_date] ASC,
	[status] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [UQ_email_verification_tokens_token_hash]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[email_verification_tokens] ADD  CONSTRAINT [UQ_email_verification_tokens_token_hash] UNIQUE NONCLUSTERED 
(
	[token_hash] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [UQ_game_modes_game_id_code]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[game_modes] ADD  CONSTRAINT [UQ_game_modes_game_id_code] UNIQUE NONCLUSTERED 
(
	[game_id] ASC,
	[code] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [IX_game_sessions_game_id_status]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_game_sessions_game_id_status] ON [dbo].[game_sessions]
(
	[game_id] ASC,
	[status] ASC,
	[started_at] DESC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_game_sessions_user_id_started_at]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_game_sessions_user_id_started_at] ON [dbo].[game_sessions]
(
	[user_id] ASC,
	[started_at] DESC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [UQ_games_code]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[games] ADD  CONSTRAINT [UQ_games_code] UNIQUE NONCLUSTERED 
(
	[code] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [IX_leaderboard_snapshots_scope_game_rank]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_leaderboard_snapshots_scope_game_rank] ON [dbo].[leaderboard_snapshots]
(
	[scope_type] ASC,
	[game_id] ASC,
	[rank_no] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [UQ_level_configs_level_no]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[level_configs] ADD  CONSTRAINT [UQ_level_configs_level_no] UNIQUE NONCLUSTERED 
(
	[level_no] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_notifications_user_id_is_read_created_at]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_notifications_user_id_is_read_created_at] ON [dbo].[notifications]
(
	[user_id] ASC,
	[is_read] ASC,
	[created_at] DESC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [UQ_password_reset_tokens_token_hash]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[password_reset_tokens] ADD  CONSTRAINT [UQ_password_reset_tokens_token_hash] UNIQUE NONCLUSTERED 
(
	[token_hash] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [UQ_player_skills_code]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[player_skills] ADD  CONSTRAINT [UQ_player_skills_code] UNIQUE NONCLUSTERED 
(
	[code] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [IX_question_sets_content_package_id_status]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_question_sets_content_package_id_status] ON [dbo].[question_sets]
(
	[content_package_id] ASC,
	[status] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [UQ_questions_question_set_id_order_no]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[questions] ADD  CONSTRAINT [UQ_questions_question_set_id_order_no] UNIQUE NONCLUSTERED 
(
	[question_set_id] ASC,
	[order_no] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [IX_questions_question_set_id_status]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_questions_question_set_id_status] ON [dbo].[questions]
(
	[question_set_id] ASC,
	[status] ASC,
	[order_no] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [UQ_quiz_attempts_game_session_id_question_id]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[quiz_attempts] ADD  CONSTRAINT [UQ_quiz_attempts_game_session_id_question_id] UNIQUE NONCLUSTERED 
(
	[game_session_id] ASC,
	[question_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_quiz_attempts_game_session_id]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_quiz_attempts_game_session_id] ON [dbo].[quiz_attempts]
(
	[game_session_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [UQ_raid_rounds_raid_session_id_round_no]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[raid_rounds] ADD  CONSTRAINT [UQ_raid_rounds_raid_session_id_round_no] UNIQUE NONCLUSTERED 
(
	[raid_session_id] ASC,
	[round_no] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [UQ_raid_rounds_session_round]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[raid_rounds] ADD  CONSTRAINT [UQ_raid_rounds_session_round] UNIQUE NONCLUSTERED 
(
	[raid_session_id] ASC,
	[round_no] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_raid_rounds_raid_session_id_round_no]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_raid_rounds_raid_session_id_round_no] ON [dbo].[raid_rounds]
(
	[raid_session_id] ASC,
	[round_no] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [UQ_raid_sessions_game_session_id]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[raid_sessions] ADD  CONSTRAINT [UQ_raid_sessions_game_session_id] UNIQUE NONCLUSTERED 
(
	[game_session_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [IX_raid_sessions_stage_id_status]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_raid_sessions_stage_id_status] ON [dbo].[raid_sessions]
(
	[stage_id] ASC,
	[status] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_review_attempt_events_game_session_id]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_review_attempt_events_game_session_id] ON [dbo].[review_attempt_events]
(
	[game_session_id] ASC,
	[created_at] DESC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [UQ_review_question_options_question_order]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[review_question_options] ADD  CONSTRAINT [UQ_review_question_options_question_order] UNIQUE NONCLUSTERED 
(
	[review_question_id] ASC,
	[option_order] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [IX_review_questions_word_id_status]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_review_questions_word_id_status] ON [dbo].[review_questions]
(
	[word_id] ASC,
	[status] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_reward_transactions_user_id_created_at]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_reward_transactions_user_id_created_at] ON [dbo].[reward_transactions]
(
	[user_id] ASC,
	[created_at] DESC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [UQ_roles_code]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[roles] ADD  CONSTRAINT [UQ_roles_code] UNIQUE NONCLUSTERED 
(
	[code] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [UQ_scores_game_session_id]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[scores] ADD  CONSTRAINT [UQ_scores_game_session_id] UNIQUE NONCLUSTERED 
(
	[game_session_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [IX_scores_game_id_rank_scope_score_value]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_scores_game_id_rank_scope_score_value] ON [dbo].[scores]
(
	[game_id] ASC,
	[rank_scope] ASC,
	[score_value] DESC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_skill_use_events_raid_session_id_used_at]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_skill_use_events_raid_session_id_used_at] ON [dbo].[skill_use_events]
(
	[raid_session_id] ASC,
	[used_at] DESC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [UQ_stage_core_words_stage_id_reveal_order]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[stage_core_words] ADD  CONSTRAINT [UQ_stage_core_words_stage_id_reveal_order] UNIQUE NONCLUSTERED 
(
	[stage_id] ASC,
	[reveal_order] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [UQ_stage_core_words_stage_id_word_id]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[stage_core_words] ADD  CONSTRAINT [UQ_stage_core_words_stage_id_word_id] UNIQUE NONCLUSTERED 
(
	[stage_id] ASC,
	[word_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_stage_core_words_stage_id]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_stage_core_words_stage_id] ON [dbo].[stage_core_words]
(
	[stage_id] ASC,
	[reveal_order] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [UQ_stage_objectives_stage_id_sort_order]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[stage_objectives] ADD  CONSTRAINT [UQ_stage_objectives_stage_id_sort_order] UNIQUE NONCLUSTERED 
(
	[stage_id] ASC,
	[sort_order] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_stage_objectives_stage_id]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_stage_objectives_stage_id] ON [dbo].[stage_objectives]
(
	[stage_id] ASC,
	[sort_order] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [UQ_stage_skills_stage_id_player_skill_id]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[stage_skills] ADD  CONSTRAINT [UQ_stage_skills_stage_id_player_skill_id] UNIQUE NONCLUSTERED 
(
	[stage_id] ASC,
	[player_skill_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_stage_skills_stage_id]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_stage_skills_stage_id] ON [dbo].[stage_skills]
(
	[stage_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [UQ_stages_chapter_no_stage_no]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[stages] ADD  CONSTRAINT [UQ_stages_chapter_no_stage_no] UNIQUE NONCLUSTERED 
(
	[chapter_no] ASC,
	[stage_no] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [UQ_stages_code]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[stages] ADD  CONSTRAINT [UQ_stages_code] UNIQUE NONCLUSTERED 
(
	[code] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_stages_boss_id]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_stages_boss_id] ON [dbo].[stages]
(
	[boss_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_stages_vocabulary_set_id]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_stages_vocabulary_set_id] ON [dbo].[stages]
(
	[vocabulary_set_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [UQ_tile_effect_types_code]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[tile_effect_types] ADD  CONSTRAINT [UQ_tile_effect_types_code] UNIQUE NONCLUSTERED 
(
	[code] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_tile_status_events_raid_session_id_created_at]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_tile_status_events_raid_session_id_created_at] ON [dbo].[tile_status_events]
(
	[raid_session_id] ASC,
	[created_at] DESC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [UQ_user_achievements_user_id_achievement_id]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[user_achievements] ADD  CONSTRAINT [UQ_user_achievements_user_id_achievement_id] UNIQUE NONCLUSTERED 
(
	[user_id] ASC,
	[achievement_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_user_achievements_user_id_unlocked_at]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_user_achievements_user_id_unlocked_at] ON [dbo].[user_achievements]
(
	[user_id] ASC,
	[unlocked_at] DESC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [UQ_user_boss_records_user_id_boss_id]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[user_boss_records] ADD  CONSTRAINT [UQ_user_boss_records_user_id_boss_id] UNIQUE NONCLUSTERED 
(
	[user_id] ASC,
	[boss_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_user_boss_records_user_id]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_user_boss_records_user_id] ON [dbo].[user_boss_records]
(
	[user_id] ASC,
	[defeats_count] DESC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [UQ_user_daily_challenge_tasks_udc_id_task_id]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[user_daily_challenge_tasks] ADD  CONSTRAINT [UQ_user_daily_challenge_tasks_udc_id_task_id] UNIQUE NONCLUSTERED 
(
	[user_daily_challenge_id] ASC,
	[daily_challenge_task_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [UQ_user_daily_challenges_user_id_daily_challenge_id]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[user_daily_challenges] ADD  CONSTRAINT [UQ_user_daily_challenges_user_id_daily_challenge_id] UNIQUE NONCLUSTERED 
(
	[user_id] ASC,
	[daily_challenge_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_user_daily_challenges_user_id_created_at]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_user_daily_challenges_user_id_created_at] ON [dbo].[user_daily_challenges]
(
	[user_id] ASC,
	[created_at] DESC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [UQ_user_game_stats_user_id_game_id]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[user_game_stats] ADD  CONSTRAINT [UQ_user_game_stats_user_id_game_id] UNIQUE NONCLUSTERED 
(
	[user_id] ASC,
	[game_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_user_game_stats_user_id]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_user_game_stats_user_id] ON [dbo].[user_game_stats]
(
	[user_id] ASC,
	[total_score] DESC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [UQ_user_loadouts_user_id]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[user_loadouts] ADD  CONSTRAINT [UQ_user_loadouts_user_id] UNIQUE NONCLUSTERED 
(
	[user_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [UQ_user_refresh_tokens_token_hash]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[user_refresh_tokens] ADD  CONSTRAINT [UQ_user_refresh_tokens_token_hash] UNIQUE NONCLUSTERED 
(
	[token_hash] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_user_refresh_tokens_user_id_expires_at]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_user_refresh_tokens_user_id_expires_at] ON [dbo].[user_refresh_tokens]
(
	[user_id] ASC,
	[expires_at] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [UQ_user_settings_user_id]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[user_settings] ADD  CONSTRAINT [UQ_user_settings_user_id] UNIQUE NONCLUSTERED 
(
	[user_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [UQ_user_stage_progress_user_id_stage_id]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[user_stage_progress] ADD  CONSTRAINT [UQ_user_stage_progress_user_id_stage_id] UNIQUE NONCLUSTERED 
(
	[user_id] ASC,
	[stage_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [UQ_user_stage_progress_user_stage]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[user_stage_progress] ADD  CONSTRAINT [UQ_user_stage_progress_user_stage] UNIQUE NONCLUSTERED 
(
	[user_id] ASC,
	[stage_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_user_stage_progress_user_id]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_user_stage_progress_user_id] ON [dbo].[user_stage_progress]
(
	[user_id] ASC,
	[stars_earned] DESC,
	[best_score] DESC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [UQ_user_word_mastery_user_id_word_id]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[user_word_mastery] ADD  CONSTRAINT [UQ_user_word_mastery_user_id_word_id] UNIQUE NONCLUSTERED 
(
	[user_id] ASC,
	[word_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [IX_user_word_mastery_user_id_mastery_state]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_user_word_mastery_user_id_mastery_state] ON [dbo].[user_word_mastery]
(
	[user_id] ASC,
	[mastery_state] ASC,
	[mastery_score] DESC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [UQ_users_email]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[users] ADD  CONSTRAINT [UQ_users_email] UNIQUE NONCLUSTERED 
(
	[email] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [UQ_users_username]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[users] ADD  CONSTRAINT [UQ_users_username] UNIQUE NONCLUSTERED 
(
	[username] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_users_role_id]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_users_role_id] ON [dbo].[users]
(
	[role_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [IX_users_status_level]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_users_status_level] ON [dbo].[users]
(
	[status] ASC,
	[level_current] ASC,
	[xp_total] DESC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_vocabulary_sets_content_package_id]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_vocabulary_sets_content_package_id] ON [dbo].[vocabulary_sets]
(
	[content_package_id] ASC,
	[is_active] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [UQ_vocabulary_topics_code]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[vocabulary_topics] ADD  CONSTRAINT [UQ_vocabulary_topics_code] UNIQUE NONCLUSTERED 
(
	[code] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [UQ_vocabulary_words_set_normalized]    Script Date: 4/6/2026 10:29:39 PM ******/
ALTER TABLE [dbo].[vocabulary_words] ADD  CONSTRAINT [UQ_vocabulary_words_set_normalized] UNIQUE NONCLUSTERED 
(
	[vocabulary_set_id] ASC,
	[normalized_text] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, IGNORE_DUP_KEY = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
SET ANSI_PADDING ON
GO
/****** Object:  Index [IX_vocabulary_words_normalized_text]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_vocabulary_words_normalized_text] ON [dbo].[vocabulary_words]
(
	[normalized_text] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_vocabulary_words_vocabulary_set_id_active]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_vocabulary_words_vocabulary_set_id_active] ON [dbo].[vocabulary_words]
(
	[vocabulary_set_id] ASC,
	[is_active] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_word_examples_word_id]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_word_examples_word_id] ON [dbo].[word_examples]
(
	[word_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_word_submit_events_raid_session_id_submitted_at]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_word_submit_events_raid_session_id_submitted_at] ON [dbo].[word_submit_events]
(
	[raid_session_id] ASC,
	[submitted_at] DESC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
/****** Object:  Index [IX_word_submit_events_vocabulary_word_id]    Script Date: 4/6/2026 10:29:39 PM ******/
CREATE NONCLUSTERED INDEX [IX_word_submit_events_vocabulary_word_id] ON [dbo].[word_submit_events]
(
	[vocabulary_word_id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, SORT_IN_TEMPDB = OFF, DROP_EXISTING = OFF, ONLINE = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
GO
ALTER TABLE [dbo].[achievements] ADD  CONSTRAINT [DF_achievements_xp_reward]  DEFAULT ((0)) FOR [xp_reward]
GO
ALTER TABLE [dbo].[achievements] ADD  CONSTRAINT [DF_achievements_coin_reward]  DEFAULT ((0)) FOR [coin_reward]
GO
ALTER TABLE [dbo].[achievements] ADD  CONSTRAINT [DF_achievements_is_hidden]  DEFAULT ((0)) FOR [is_hidden]
GO
ALTER TABLE [dbo].[achievements] ADD  CONSTRAINT [DF_achievements_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[achievements] ADD  CONSTRAINT [DF_achievements_updated_at]  DEFAULT (sysutcdatetime()) FOR [updated_at]
GO
ALTER TABLE [dbo].[answers] ADD  CONSTRAINT [DF_answers_is_correct]  DEFAULT ((0)) FOR [is_correct]
GO
ALTER TABLE [dbo].[answers] ADD  CONSTRAINT [DF_answers_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[audit_logs] ADD  CONSTRAINT [DF_audit_logs_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[board_snapshots] ADD  CONSTRAINT [DF_board_snapshots_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[boss_action_events] ADD  CONSTRAINT [DF_boss_action_events_effect_value]  DEFAULT ((0)) FOR [effect_value]
GO
ALTER TABLE [dbo].[boss_action_events] ADD  CONSTRAINT [DF_boss_action_events_acted_at]  DEFAULT (sysutcdatetime()) FOR [acted_at]
GO
ALTER TABLE [dbo].[boss_phases] ADD  CONSTRAINT [DF_boss_phases_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[boss_phases] ADD  CONSTRAINT [DF_boss_phases_updated_at]  DEFAULT (sysutcdatetime()) FOR [updated_at]
GO
ALTER TABLE [dbo].[boss_skills] ADD  CONSTRAINT [DF_boss_skills_power_value]  DEFAULT ((0)) FOR [power_value]
GO
ALTER TABLE [dbo].[boss_skills] ADD  CONSTRAINT [DF_boss_skills_cooldown_rounds]  DEFAULT ((0)) FOR [cooldown_rounds]
GO
ALTER TABLE [dbo].[boss_skills] ADD  CONSTRAINT [DF_boss_skills_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[boss_skills] ADD  CONSTRAINT [DF_boss_skills_updated_at]  DEFAULT (sysutcdatetime()) FOR [updated_at]
GO
ALTER TABLE [dbo].[bosses] ADD  CONSTRAINT [DF_bosses_base_shield]  DEFAULT ((0)) FOR [base_shield]
GO
ALTER TABLE [dbo].[bosses] ADD  CONSTRAINT [DF_bosses_rage_threshold]  DEFAULT ((100)) FOR [rage_threshold]
GO
ALTER TABLE [dbo].[bosses] ADD  CONSTRAINT [DF_bosses_element_type]  DEFAULT (N'ARCANE') FOR [element_type]
GO
ALTER TABLE [dbo].[bosses] ADD  CONSTRAINT [DF_bosses_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[bosses] ADD  CONSTRAINT [DF_bosses_updated_at]  DEFAULT (sysutcdatetime()) FOR [updated_at]
GO
ALTER TABLE [dbo].[content_packages] ADD  CONSTRAINT [DF_content_packages_language_code]  DEFAULT (N'en') FOR [language_code]
GO
ALTER TABLE [dbo].[content_packages] ADD  CONSTRAINT [DF_content_packages_difficulty]  DEFAULT (N'NORMAL') FOR [difficulty]
GO
ALTER TABLE [dbo].[content_packages] ADD  CONSTRAINT [DF_content_packages_is_active]  DEFAULT ((1)) FOR [is_active]
GO
ALTER TABLE [dbo].[content_packages] ADD  CONSTRAINT [DF_content_packages_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[content_packages] ADD  CONSTRAINT [DF_content_packages_updated_at]  DEFAULT (sysutcdatetime()) FOR [updated_at]
GO
ALTER TABLE [dbo].[core_word_guess_events] ADD  CONSTRAINT [DF_core_word_guess_events_penalty_value]  DEFAULT ((0)) FOR [penalty_value]
GO
ALTER TABLE [dbo].[core_word_guess_events] ADD  CONSTRAINT [DF_core_word_guess_events_reward_damage]  DEFAULT ((0)) FOR [reward_damage]
GO
ALTER TABLE [dbo].[core_word_guess_events] ADD  CONSTRAINT [DF_core_word_guess_events_guessed_at]  DEFAULT (sysutcdatetime()) FOR [guessed_at]
GO
ALTER TABLE [dbo].[daily_challenge_tasks] ADD  CONSTRAINT [DF_daily_challenge_tasks_reward_xp]  DEFAULT ((0)) FOR [reward_xp]
GO
ALTER TABLE [dbo].[daily_challenge_tasks] ADD  CONSTRAINT [DF_daily_challenge_tasks_reward_coins]  DEFAULT ((0)) FOR [reward_coins]
GO
ALTER TABLE [dbo].[daily_challenge_tasks] ADD  CONSTRAINT [DF_daily_challenge_tasks_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[daily_challenges] ADD  CONSTRAINT [DF_daily_challenges_status]  DEFAULT (N'ACTIVE') FOR [status]
GO
ALTER TABLE [dbo].[daily_challenges] ADD  CONSTRAINT [DF_daily_challenges_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[daily_challenges] ADD  CONSTRAINT [DF_daily_challenges_updated_at]  DEFAULT (sysutcdatetime()) FOR [updated_at]
GO
ALTER TABLE [dbo].[email_verification_tokens] ADD  CONSTRAINT [DF_email_verification_tokens_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[game_modes] ADD  CONSTRAINT [DF_game_modes_is_ranked]  DEFAULT ((0)) FOR [is_ranked]
GO
ALTER TABLE [dbo].[game_modes] ADD  CONSTRAINT [DF_game_modes_status]  DEFAULT (N'ACTIVE') FOR [status]
GO
ALTER TABLE [dbo].[game_modes] ADD  CONSTRAINT [DF_game_modes_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[game_modes] ADD  CONSTRAINT [DF_game_modes_updated_at]  DEFAULT (sysutcdatetime()) FOR [updated_at]
GO
ALTER TABLE [dbo].[game_sessions] ADD  CONSTRAINT [DF_game_sessions_status]  DEFAULT (N'IN_PROGRESS') FOR [status]
GO
ALTER TABLE [dbo].[game_sessions] ADD  CONSTRAINT [DF_game_sessions_started_at]  DEFAULT (sysutcdatetime()) FOR [started_at]
GO
ALTER TABLE [dbo].[game_sessions] ADD  CONSTRAINT [DF_game_sessions_score_total]  DEFAULT ((0)) FOR [score_total]
GO
ALTER TABLE [dbo].[game_sessions] ADD  CONSTRAINT [DF_game_sessions_xp_earned]  DEFAULT ((0)) FOR [xp_earned]
GO
ALTER TABLE [dbo].[game_sessions] ADD  CONSTRAINT [DF_game_sessions_coins_earned]  DEFAULT ((0)) FOR [coins_earned]
GO
ALTER TABLE [dbo].[game_sessions] ADD  CONSTRAINT [DF_game_sessions_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[games] ADD  CONSTRAINT [DF_games_status]  DEFAULT (N'ACTIVE') FOR [status]
GO
ALTER TABLE [dbo].[games] ADD  CONSTRAINT [DF_games_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[games] ADD  CONSTRAINT [DF_games_updated_at]  DEFAULT (sysutcdatetime()) FOR [updated_at]
GO
ALTER TABLE [dbo].[leaderboard_snapshots] ADD  CONSTRAINT [DF_leaderboard_snapshots_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[level_configs] ADD  CONSTRAINT [DF_level_configs_coin_reward]  DEFAULT ((0)) FOR [coin_reward]
GO
ALTER TABLE [dbo].[level_configs] ADD  CONSTRAINT [DF_level_configs_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[notifications] ADD  CONSTRAINT [DF_notifications_is_read]  DEFAULT ((0)) FOR [is_read]
GO
ALTER TABLE [dbo].[notifications] ADD  CONSTRAINT [DF_notifications_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[password_reset_tokens] ADD  CONSTRAINT [DF_password_reset_tokens_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[player_skills] ADD  CONSTRAINT [DF_player_skills_mana_cost]  DEFAULT ((0)) FOR [mana_cost]
GO
ALTER TABLE [dbo].[player_skills] ADD  CONSTRAINT [DF_player_skills_cooldown_rounds]  DEFAULT ((0)) FOR [cooldown_rounds]
GO
ALTER TABLE [dbo].[player_skills] ADD  CONSTRAINT [DF_player_skills_default_charges]  DEFAULT ((0)) FOR [default_charges]
GO
ALTER TABLE [dbo].[player_skills] ADD  CONSTRAINT [DF_player_skills_is_active]  DEFAULT ((1)) FOR [is_active]
GO
ALTER TABLE [dbo].[player_skills] ADD  CONSTRAINT [DF_player_skills_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[player_skills] ADD  CONSTRAINT [DF_player_skills_updated_at]  DEFAULT (sysutcdatetime()) FOR [updated_at]
GO
ALTER TABLE [dbo].[question_sets] ADD  CONSTRAINT [DF_question_sets_total_questions]  DEFAULT ((0)) FOR [total_questions]
GO
ALTER TABLE [dbo].[question_sets] ADD  CONSTRAINT [DF_question_sets_status]  DEFAULT (N'DRAFT') FOR [status]
GO
ALTER TABLE [dbo].[question_sets] ADD  CONSTRAINT [DF_question_sets_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[question_sets] ADD  CONSTRAINT [DF_question_sets_updated_at]  DEFAULT (sysutcdatetime()) FOR [updated_at]
GO
ALTER TABLE [dbo].[questions] ADD  CONSTRAINT [DF_questions_difficulty]  DEFAULT (N'NORMAL') FOR [difficulty]
GO
ALTER TABLE [dbo].[questions] ADD  CONSTRAINT [DF_questions_points_base]  DEFAULT ((10)) FOR [points_base]
GO
ALTER TABLE [dbo].[questions] ADD  CONSTRAINT [DF_questions_status]  DEFAULT (N'ACTIVE') FOR [status]
GO
ALTER TABLE [dbo].[questions] ADD  CONSTRAINT [DF_questions_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[questions] ADD  CONSTRAINT [DF_questions_updated_at]  DEFAULT (sysutcdatetime()) FOR [updated_at]
GO
ALTER TABLE [dbo].[quiz_attempts] ADD  CONSTRAINT [DF_quiz_attempts_points_earned]  DEFAULT ((0)) FOR [points_earned]
GO
ALTER TABLE [dbo].[quiz_attempts] ADD  CONSTRAINT [DF_quiz_attempts_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[raid_rounds] ADD  CONSTRAINT [DF_raid_rounds_round_status]  DEFAULT (N'OPEN') FOR [round_status]
GO
ALTER TABLE [dbo].[raid_rounds] ADD  CONSTRAINT [DF_raid_rounds_words_submitted_count]  DEFAULT ((0)) FOR [words_submitted_count]
GO
ALTER TABLE [dbo].[raid_rounds] ADD  CONSTRAINT [DF_raid_rounds_damage_dealt]  DEFAULT ((0)) FOR [damage_dealt]
GO
ALTER TABLE [dbo].[raid_rounds] ADD  CONSTRAINT [DF_raid_rounds_damage_taken]  DEFAULT ((0)) FOR [damage_taken]
GO
ALTER TABLE [dbo].[raid_rounds] ADD  CONSTRAINT [DF_raid_rounds_mana_delta]  DEFAULT ((0)) FOR [mana_delta]
GO
ALTER TABLE [dbo].[raid_rounds] ADD  CONSTRAINT [DF_raid_rounds_combo_end_value]  DEFAULT ((0)) FOR [combo_end_value]
GO
ALTER TABLE [dbo].[raid_rounds] ADD  CONSTRAINT [DF_raid_rounds_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[raid_sessions] ADD  CONSTRAINT [DF_raid_sessions_status]  DEFAULT (N'ACTIVE') FOR [status]
GO
ALTER TABLE [dbo].[raid_sessions] ADD  CONSTRAINT [DF_raid_sessions_current_round]  DEFAULT ((1)) FOR [current_round]
GO
ALTER TABLE [dbo].[raid_sessions] ADD  CONSTRAINT [DF_raid_sessions_boss_phase_no]  DEFAULT ((1)) FOR [boss_phase_no]
GO
ALTER TABLE [dbo].[raid_sessions] ADD  CONSTRAINT [DF_raid_sessions_boss_shield_remaining]  DEFAULT ((0)) FOR [boss_shield_remaining]
GO
ALTER TABLE [dbo].[raid_sessions] ADD  CONSTRAINT [DF_raid_sessions_rage_value]  DEFAULT ((0)) FOR [rage_value]
GO
ALTER TABLE [dbo].[raid_sessions] ADD  CONSTRAINT [DF_raid_sessions_combo_count]  DEFAULT ((0)) FOR [combo_count]
GO
ALTER TABLE [dbo].[raid_sessions] ADD  CONSTRAINT [DF_raid_sessions_mana_value]  DEFAULT ((0)) FOR [mana_value]
GO
ALTER TABLE [dbo].[raid_sessions] ADD  CONSTRAINT [DF_raid_sessions_total_score]  DEFAULT ((0)) FOR [total_score]
GO
ALTER TABLE [dbo].[raid_sessions] ADD  CONSTRAINT [DF_raid_sessions_started_at]  DEFAULT (sysutcdatetime()) FOR [started_at]
GO
ALTER TABLE [dbo].[review_attempt_events] ADD  CONSTRAINT [DF_review_attempt_events_mastery_delta]  DEFAULT ((0)) FOR [mastery_delta]
GO
ALTER TABLE [dbo].[review_attempt_events] ADD  CONSTRAINT [DF_review_attempt_events_reward_xp]  DEFAULT ((0)) FOR [reward_xp]
GO
ALTER TABLE [dbo].[review_attempt_events] ADD  CONSTRAINT [DF_review_attempt_events_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[review_question_options] ADD  CONSTRAINT [DF_review_question_options_is_correct]  DEFAULT ((0)) FOR [is_correct]
GO
ALTER TABLE [dbo].[review_question_options] ADD  CONSTRAINT [DF_review_question_options_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[review_questions] ADD  CONSTRAINT [DF_review_questions_difficulty]  DEFAULT (N'NORMAL') FOR [difficulty]
GO
ALTER TABLE [dbo].[review_questions] ADD  CONSTRAINT [DF_review_questions_status]  DEFAULT (N'ACTIVE') FOR [status]
GO
ALTER TABLE [dbo].[review_questions] ADD  CONSTRAINT [DF_review_questions_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[review_questions] ADD  CONSTRAINT [DF_review_questions_updated_at]  DEFAULT (sysutcdatetime()) FOR [updated_at]
GO
ALTER TABLE [dbo].[reward_transactions] ADD  CONSTRAINT [DF_reward_transactions_xp_delta]  DEFAULT ((0)) FOR [xp_delta]
GO
ALTER TABLE [dbo].[reward_transactions] ADD  CONSTRAINT [DF_reward_transactions_coin_delta]  DEFAULT ((0)) FOR [coin_delta]
GO
ALTER TABLE [dbo].[reward_transactions] ADD  CONSTRAINT [DF_reward_transactions_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[roles] ADD  CONSTRAINT [DF_roles_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[scores] ADD  CONSTRAINT [DF_scores_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[skill_use_events] ADD  CONSTRAINT [DF_skill_use_events_mana_cost_paid]  DEFAULT ((0)) FOR [mana_cost_paid]
GO
ALTER TABLE [dbo].[skill_use_events] ADD  CONSTRAINT [DF_skill_use_events_charge_cost]  DEFAULT ((0)) FOR [charge_cost]
GO
ALTER TABLE [dbo].[skill_use_events] ADD  CONSTRAINT [DF_skill_use_events_used_at]  DEFAULT (sysutcdatetime()) FOR [used_at]
GO
ALTER TABLE [dbo].[stage_core_words] ADD  CONSTRAINT [DF_stage_core_words_is_required]  DEFAULT ((1)) FOR [is_required]
GO
ALTER TABLE [dbo].[stage_core_words] ADD  CONSTRAINT [DF_stage_core_words_bonus_damage]  DEFAULT ((0)) FOR [bonus_damage]
GO
ALTER TABLE [dbo].[stage_core_words] ADD  CONSTRAINT [DF_stage_core_words_bonus_xp]  DEFAULT ((0)) FOR [bonus_xp]
GO
ALTER TABLE [dbo].[stage_core_words] ADD  CONSTRAINT [DF_stage_core_words_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[stage_objectives] ADD  CONSTRAINT [DF_stage_objectives_reward_xp]  DEFAULT ((0)) FOR [reward_xp]
GO
ALTER TABLE [dbo].[stage_objectives] ADD  CONSTRAINT [DF_stage_objectives_reward_coins]  DEFAULT ((0)) FOR [reward_coins]
GO
ALTER TABLE [dbo].[stage_objectives] ADD  CONSTRAINT [DF_stage_objectives_is_required]  DEFAULT ((1)) FOR [is_required]
GO
ALTER TABLE [dbo].[stage_objectives] ADD  CONSTRAINT [DF_stage_objectives_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[stage_skills] ADD  CONSTRAINT [DF_stage_skills_initial_charges]  DEFAULT ((0)) FOR [initial_charges]
GO
ALTER TABLE [dbo].[stage_skills] ADD  CONSTRAINT [DF_stage_skills_is_enabled]  DEFAULT ((1)) FOR [is_enabled]
GO
ALTER TABLE [dbo].[stage_skills] ADD  CONSTRAINT [DF_stage_skills_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[stage_tile_rules] ADD  CONSTRAINT [DF_stage_tile_rules_intensity_value]  DEFAULT ((1)) FOR [intensity_value]
GO
ALTER TABLE [dbo].[stage_tile_rules] ADD  CONSTRAINT [DF_stage_tile_rules_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[stages] ADD  CONSTRAINT [DF_stages_board_rows]  DEFAULT ((5)) FOR [board_rows]
GO
ALTER TABLE [dbo].[stages] ADD  CONSTRAINT [DF_stages_board_cols]  DEFAULT ((5)) FOR [board_cols]
GO
ALTER TABLE [dbo].[stages] ADD  CONSTRAINT [DF_stages_difficulty]  DEFAULT (N'NORMAL') FOR [difficulty]
GO
ALTER TABLE [dbo].[stages] ADD  CONSTRAINT [DF_stages_status]  DEFAULT (N'ACTIVE') FOR [status]
GO
ALTER TABLE [dbo].[stages] ADD  CONSTRAINT [DF_stages_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[stages] ADD  CONSTRAINT [DF_stages_updated_at]  DEFAULT (sysutcdatetime()) FOR [updated_at]
GO
ALTER TABLE [dbo].[tile_effect_types] ADD  CONSTRAINT [DF_tile_effect_types_default_duration_rounds]  DEFAULT ((0)) FOR [default_duration_rounds]
GO
ALTER TABLE [dbo].[tile_effect_types] ADD  CONSTRAINT [DF_tile_effect_types_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[tile_status_events] ADD  CONSTRAINT [DF_tile_status_events_duration_rounds]  DEFAULT ((0)) FOR [duration_rounds]
GO
ALTER TABLE [dbo].[tile_status_events] ADD  CONSTRAINT [DF_tile_status_events_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[user_achievements] ADD  CONSTRAINT [DF_user_achievements_progress_value]  DEFAULT ((0)) FOR [progress_value]
GO
ALTER TABLE [dbo].[user_achievements] ADD  CONSTRAINT [DF_user_achievements_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[user_boss_records] ADD  CONSTRAINT [DF_user_boss_records_encounters_count]  DEFAULT ((0)) FOR [encounters_count]
GO
ALTER TABLE [dbo].[user_boss_records] ADD  CONSTRAINT [DF_user_boss_records_defeats_count]  DEFAULT ((0)) FOR [defeats_count]
GO
ALTER TABLE [dbo].[user_boss_records] ADD  CONSTRAINT [DF_user_boss_records_total_damage_dealt]  DEFAULT ((0)) FOR [total_damage_dealt]
GO
ALTER TABLE [dbo].[user_boss_records] ADD  CONSTRAINT [DF_user_boss_records_updated_at]  DEFAULT (sysutcdatetime()) FOR [updated_at]
GO
ALTER TABLE [dbo].[user_daily_challenge_tasks] ADD  CONSTRAINT [DF_user_daily_challenge_tasks_progress_value]  DEFAULT ((0)) FOR [progress_value]
GO
ALTER TABLE [dbo].[user_daily_challenge_tasks] ADD  CONSTRAINT [DF_user_daily_challenge_tasks_is_completed]  DEFAULT ((0)) FOR [is_completed]
GO
ALTER TABLE [dbo].[user_daily_challenge_tasks] ADD  CONSTRAINT [DF_user_daily_challenge_tasks_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[user_daily_challenge_tasks] ADD  CONSTRAINT [DF_user_daily_challenge_tasks_updated_at]  DEFAULT (sysutcdatetime()) FOR [updated_at]
GO
ALTER TABLE [dbo].[user_daily_challenges] ADD  CONSTRAINT [DF_user_daily_challenges_progress_value]  DEFAULT ((0)) FOR [progress_value]
GO
ALTER TABLE [dbo].[user_daily_challenges] ADD  CONSTRAINT [DF_user_daily_challenges_total_reward_xp]  DEFAULT ((0)) FOR [total_reward_xp]
GO
ALTER TABLE [dbo].[user_daily_challenges] ADD  CONSTRAINT [DF_user_daily_challenges_total_reward_coins]  DEFAULT ((0)) FOR [total_reward_coins]
GO
ALTER TABLE [dbo].[user_daily_challenges] ADD  CONSTRAINT [DF_user_daily_challenges_is_completed]  DEFAULT ((0)) FOR [is_completed]
GO
ALTER TABLE [dbo].[user_daily_challenges] ADD  CONSTRAINT [DF_user_daily_challenges_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[user_daily_challenges] ADD  CONSTRAINT [DF_user_daily_challenges_updated_at]  DEFAULT (sysutcdatetime()) FOR [updated_at]
GO
ALTER TABLE [dbo].[user_game_stats] ADD  CONSTRAINT [DF_user_game_stats_total_sessions]  DEFAULT ((0)) FOR [total_sessions]
GO
ALTER TABLE [dbo].[user_game_stats] ADD  CONSTRAINT [DF_user_game_stats_total_wins]  DEFAULT ((0)) FOR [total_wins]
GO
ALTER TABLE [dbo].[user_game_stats] ADD  CONSTRAINT [DF_user_game_stats_total_losses]  DEFAULT ((0)) FOR [total_losses]
GO
ALTER TABLE [dbo].[user_game_stats] ADD  CONSTRAINT [DF_user_game_stats_total_score]  DEFAULT ((0)) FOR [total_score]
GO
ALTER TABLE [dbo].[user_game_stats] ADD  CONSTRAINT [DF_user_game_stats_best_score]  DEFAULT ((0)) FOR [best_score]
GO
ALTER TABLE [dbo].[user_game_stats] ADD  CONSTRAINT [DF_user_game_stats_total_play_time_sec]  DEFAULT ((0)) FOR [total_play_time_sec]
GO
ALTER TABLE [dbo].[user_game_stats] ADD  CONSTRAINT [DF_user_game_stats_updated_at]  DEFAULT (sysutcdatetime()) FOR [updated_at]
GO
ALTER TABLE [dbo].[user_loadouts] ADD  CONSTRAINT [DF_user_loadouts_selected_avatar_key]  DEFAULT (N'avatar-a') FOR [selected_avatar_key]
GO
ALTER TABLE [dbo].[user_loadouts] ADD  CONSTRAINT [DF_user_loadouts_selected_unit_code]  DEFAULT (N'WARRIOR') FOR [selected_unit_code]
GO
ALTER TABLE [dbo].[user_loadouts] ADD  CONSTRAINT [DF_user_loadouts_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[user_loadouts] ADD  CONSTRAINT [DF_user_loadouts_updated_at]  DEFAULT (sysutcdatetime()) FOR [updated_at]
GO
ALTER TABLE [dbo].[user_refresh_tokens] ADD  CONSTRAINT [DF_user_refresh_tokens_issued_at]  DEFAULT (sysutcdatetime()) FOR [issued_at]
GO
ALTER TABLE [dbo].[user_refresh_tokens] ADD  CONSTRAINT [DF_user_refresh_tokens_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[user_settings] ADD  CONSTRAINT [DF_user_settings_language_code]  DEFAULT (N'en') FOR [language_code]
GO
ALTER TABLE [dbo].[user_settings] ADD  CONSTRAINT [DF_user_settings_timezone_name]  DEFAULT (N'UTC') FOR [timezone_name]
GO
ALTER TABLE [dbo].[user_settings] ADD  CONSTRAINT [DF_user_settings_sound_enabled]  DEFAULT ((1)) FOR [sound_enabled]
GO
ALTER TABLE [dbo].[user_settings] ADD  CONSTRAINT [DF_user_settings_music_enabled]  DEFAULT ((1)) FOR [music_enabled]
GO
ALTER TABLE [dbo].[user_settings] ADD  CONSTRAINT [DF_user_settings_email_notifications]  DEFAULT ((1)) FOR [email_notifications]
GO
ALTER TABLE [dbo].[user_settings] ADD  CONSTRAINT [DF_user_settings_theme]  DEFAULT (N'dark') FOR [theme]
GO
ALTER TABLE [dbo].[user_settings] ADD  CONSTRAINT [DF_user_settings_reduced_motion]  DEFAULT ((0)) FOR [reduced_motion]
GO
ALTER TABLE [dbo].[user_settings] ADD  CONSTRAINT [DF_user_settings_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[user_settings] ADD  CONSTRAINT [DF_user_settings_updated_at]  DEFAULT (sysutcdatetime()) FOR [updated_at]
GO
ALTER TABLE [dbo].[user_stage_progress] ADD  CONSTRAINT [DF_user_stage_progress_best_score]  DEFAULT ((0)) FOR [best_score]
GO
ALTER TABLE [dbo].[user_stage_progress] ADD  CONSTRAINT [DF_user_stage_progress_clear_count]  DEFAULT ((0)) FOR [clear_count]
GO
ALTER TABLE [dbo].[user_stage_progress] ADD  CONSTRAINT [DF_user_stage_progress_fail_count]  DEFAULT ((0)) FOR [fail_count]
GO
ALTER TABLE [dbo].[user_stage_progress] ADD  CONSTRAINT [DF_user_stage_progress_stars_earned]  DEFAULT ((0)) FOR [stars_earned]
GO
ALTER TABLE [dbo].[user_stage_progress] ADD  CONSTRAINT [DF_user_stage_progress_highest_combo]  DEFAULT ((0)) FOR [highest_combo]
GO
ALTER TABLE [dbo].[user_stage_progress] ADD  CONSTRAINT [DF_user_stage_progress_total_words_found]  DEFAULT ((0)) FOR [total_words_found]
GO
ALTER TABLE [dbo].[user_stage_progress] ADD  CONSTRAINT [DF_user_stage_progress_total_core_words_guessed]  DEFAULT ((0)) FOR [total_core_words_guessed]
GO
ALTER TABLE [dbo].[user_stage_progress] ADD  CONSTRAINT [DF_user_stage_progress_updated_at]  DEFAULT (sysutcdatetime()) FOR [updated_at]
GO
ALTER TABLE [dbo].[user_word_mastery] ADD  CONSTRAINT [DF_user_word_mastery_times_seen]  DEFAULT ((0)) FOR [times_seen]
GO
ALTER TABLE [dbo].[user_word_mastery] ADD  CONSTRAINT [DF_user_word_mastery_times_found]  DEFAULT ((0)) FOR [times_found]
GO
ALTER TABLE [dbo].[user_word_mastery] ADD  CONSTRAINT [DF_user_word_mastery_times_guessed]  DEFAULT ((0)) FOR [times_guessed]
GO
ALTER TABLE [dbo].[user_word_mastery] ADD  CONSTRAINT [DF_user_word_mastery_times_reviewed]  DEFAULT ((0)) FOR [times_reviewed]
GO
ALTER TABLE [dbo].[user_word_mastery] ADD  CONSTRAINT [DF_user_word_mastery_times_answered_correct]  DEFAULT ((0)) FOR [times_answered_correct]
GO
ALTER TABLE [dbo].[user_word_mastery] ADD  CONSTRAINT [DF_user_word_mastery_mastery_score]  DEFAULT ((0)) FOR [mastery_score]
GO
ALTER TABLE [dbo].[user_word_mastery] ADD  CONSTRAINT [DF_user_word_mastery_mastery_state]  DEFAULT (N'UNSEEN') FOR [mastery_state]
GO
ALTER TABLE [dbo].[user_word_mastery] ADD  CONSTRAINT [DF_user_word_mastery_weakness_score]  DEFAULT ((0)) FOR [weakness_score]
GO
ALTER TABLE [dbo].[user_word_mastery] ADD  CONSTRAINT [DF_user_word_mastery_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[user_word_mastery] ADD  CONSTRAINT [DF_user_word_mastery_updated_at]  DEFAULT (sysutcdatetime()) FOR [updated_at]
GO
ALTER TABLE [dbo].[users] ADD  CONSTRAINT [DF_users_status]  DEFAULT (N'ACTIVE') FOR [status]
GO
ALTER TABLE [dbo].[users] ADD  CONSTRAINT [DF_users_xp_total]  DEFAULT ((0)) FOR [xp_total]
GO
ALTER TABLE [dbo].[users] ADD  CONSTRAINT [DF_users_level_current]  DEFAULT ((1)) FOR [level_current]
GO
ALTER TABLE [dbo].[users] ADD  CONSTRAINT [DF_users_coins]  DEFAULT ((0)) FOR [coins]
GO
ALTER TABLE [dbo].[users] ADD  CONSTRAINT [DF_users_streak_days]  DEFAULT ((0)) FOR [streak_days]
GO
ALTER TABLE [dbo].[users] ADD  CONSTRAINT [DF_users_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[users] ADD  CONSTRAINT [DF_users_updated_at]  DEFAULT (sysutcdatetime()) FOR [updated_at]
GO
ALTER TABLE [dbo].[vocabulary_sets] ADD  CONSTRAINT [DF_vocabulary_sets_language_code]  DEFAULT (N'en') FOR [language_code]
GO
ALTER TABLE [dbo].[vocabulary_sets] ADD  CONSTRAINT [DF_vocabulary_sets_difficulty]  DEFAULT (N'NORMAL') FOR [difficulty]
GO
ALTER TABLE [dbo].[vocabulary_sets] ADD  CONSTRAINT [DF_vocabulary_sets_total_words]  DEFAULT ((0)) FOR [total_words]
GO
ALTER TABLE [dbo].[vocabulary_sets] ADD  CONSTRAINT [DF_vocabulary_sets_is_active]  DEFAULT ((1)) FOR [is_active]
GO
ALTER TABLE [dbo].[vocabulary_sets] ADD  CONSTRAINT [DF_vocabulary_sets_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[vocabulary_sets] ADD  CONSTRAINT [DF_vocabulary_sets_updated_at]  DEFAULT (sysutcdatetime()) FOR [updated_at]
GO
ALTER TABLE [dbo].[vocabulary_topics] ADD  CONSTRAINT [DF_vocabulary_topics_is_active]  DEFAULT ((1)) FOR [is_active]
GO
ALTER TABLE [dbo].[vocabulary_topics] ADD  CONSTRAINT [DF_vocabulary_topics_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[vocabulary_words] ADD  CONSTRAINT [DF_vocabulary_words_difficulty_weight]  DEFAULT ((1)) FOR [difficulty_weight]
GO
ALTER TABLE [dbo].[vocabulary_words] ADD  CONSTRAINT [DF_vocabulary_words_is_target_default]  DEFAULT ((0)) FOR [is_target_default]
GO
ALTER TABLE [dbo].[vocabulary_words] ADD  CONSTRAINT [DF_vocabulary_words_is_active]  DEFAULT ((1)) FOR [is_active]
GO
ALTER TABLE [dbo].[vocabulary_words] ADD  CONSTRAINT [DF_vocabulary_words_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[vocabulary_words] ADD  CONSTRAINT [DF_vocabulary_words_updated_at]  DEFAULT (sysutcdatetime()) FOR [updated_at]
GO
ALTER TABLE [dbo].[word_examples] ADD  CONSTRAINT [DF_word_examples_created_at]  DEFAULT (sysutcdatetime()) FOR [created_at]
GO
ALTER TABLE [dbo].[word_submit_events] ADD  CONSTRAINT [DF_word_submit_events_base_score]  DEFAULT ((0)) FOR [base_score]
GO
ALTER TABLE [dbo].[word_submit_events] ADD  CONSTRAINT [DF_word_submit_events_damage_value]  DEFAULT ((0)) FOR [damage_value]
GO
ALTER TABLE [dbo].[word_submit_events] ADD  CONSTRAINT [DF_word_submit_events_clue_points]  DEFAULT ((0)) FOR [clue_points]
GO
ALTER TABLE [dbo].[word_submit_events] ADD  CONSTRAINT [DF_word_submit_events_mana_gain]  DEFAULT ((0)) FOR [mana_gain]
GO
ALTER TABLE [dbo].[word_submit_events] ADD  CONSTRAINT [DF_word_submit_events_combo_after]  DEFAULT ((0)) FOR [combo_after]
GO
ALTER TABLE [dbo].[word_submit_events] ADD  CONSTRAINT [DF_word_submit_events_submitted_at]  DEFAULT (sysutcdatetime()) FOR [submitted_at]
GO
ALTER TABLE [dbo].[answers]  WITH CHECK ADD  CONSTRAINT [FK_answers_question_id] FOREIGN KEY([question_id])
REFERENCES [dbo].[questions] ([question_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[answers] CHECK CONSTRAINT [FK_answers_question_id]
GO
ALTER TABLE [dbo].[audit_logs]  WITH CHECK ADD  CONSTRAINT [FK_audit_logs_actor_user_id] FOREIGN KEY([actor_user_id])
REFERENCES [dbo].[users] ([user_id])
ON DELETE SET NULL
GO
ALTER TABLE [dbo].[audit_logs] CHECK CONSTRAINT [FK_audit_logs_actor_user_id]
GO
ALTER TABLE [dbo].[board_snapshots]  WITH CHECK ADD  CONSTRAINT [FK_board_snapshots_raid_session_id] FOREIGN KEY([raid_session_id])
REFERENCES [dbo].[raid_sessions] ([raid_session_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[board_snapshots] CHECK CONSTRAINT [FK_board_snapshots_raid_session_id]
GO
ALTER TABLE [dbo].[boss_action_events]  WITH CHECK ADD  CONSTRAINT [FK_boss_action_events_boss_skill_id] FOREIGN KEY([boss_skill_id])
REFERENCES [dbo].[boss_skills] ([boss_skill_id])
GO
ALTER TABLE [dbo].[boss_action_events] CHECK CONSTRAINT [FK_boss_action_events_boss_skill_id]
GO
ALTER TABLE [dbo].[boss_action_events]  WITH CHECK ADD  CONSTRAINT [FK_boss_action_events_raid_session_id] FOREIGN KEY([raid_session_id])
REFERENCES [dbo].[raid_sessions] ([raid_session_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[boss_action_events] CHECK CONSTRAINT [FK_boss_action_events_raid_session_id]
GO
ALTER TABLE [dbo].[boss_phases]  WITH CHECK ADD  CONSTRAINT [FK_boss_phases_boss_id] FOREIGN KEY([boss_id])
REFERENCES [dbo].[bosses] ([boss_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[boss_phases] CHECK CONSTRAINT [FK_boss_phases_boss_id]
GO
ALTER TABLE [dbo].[boss_skills]  WITH CHECK ADD  CONSTRAINT [FK_boss_skills_boss_id] FOREIGN KEY([boss_id])
REFERENCES [dbo].[bosses] ([boss_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[boss_skills] CHECK CONSTRAINT [FK_boss_skills_boss_id]
GO
ALTER TABLE [dbo].[content_packages]  WITH CHECK ADD  CONSTRAINT [FK_content_packages_created_by] FOREIGN KEY([created_by])
REFERENCES [dbo].[users] ([user_id])
ON DELETE SET NULL
GO
ALTER TABLE [dbo].[content_packages] CHECK CONSTRAINT [FK_content_packages_created_by]
GO
ALTER TABLE [dbo].[content_packages]  WITH CHECK ADD  CONSTRAINT [FK_content_packages_game_id] FOREIGN KEY([game_id])
REFERENCES [dbo].[games] ([game_id])
GO
ALTER TABLE [dbo].[content_packages] CHECK CONSTRAINT [FK_content_packages_game_id]
GO
ALTER TABLE [dbo].[core_word_guess_events]  WITH CHECK ADD  CONSTRAINT [FK_core_word_guess_events_raid_session_id] FOREIGN KEY([raid_session_id])
REFERENCES [dbo].[raid_sessions] ([raid_session_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[core_word_guess_events] CHECK CONSTRAINT [FK_core_word_guess_events_raid_session_id]
GO
ALTER TABLE [dbo].[core_word_guess_events]  WITH CHECK ADD  CONSTRAINT [FK_core_word_guess_events_stage_core_word_id] FOREIGN KEY([stage_core_word_id])
REFERENCES [dbo].[stage_core_words] ([stage_core_word_id])
GO
ALTER TABLE [dbo].[core_word_guess_events] CHECK CONSTRAINT [FK_core_word_guess_events_stage_core_word_id]
GO
ALTER TABLE [dbo].[daily_challenge_tasks]  WITH CHECK ADD  CONSTRAINT [FK_daily_challenge_tasks_daily_challenge_id] FOREIGN KEY([daily_challenge_id])
REFERENCES [dbo].[daily_challenges] ([daily_challenge_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[daily_challenge_tasks] CHECK CONSTRAINT [FK_daily_challenge_tasks_daily_challenge_id]
GO
ALTER TABLE [dbo].[daily_challenge_tasks]  WITH CHECK ADD  CONSTRAINT [FK_daily_challenge_tasks_game_id] FOREIGN KEY([game_id])
REFERENCES [dbo].[games] ([game_id])
GO
ALTER TABLE [dbo].[daily_challenge_tasks] CHECK CONSTRAINT [FK_daily_challenge_tasks_game_id]
GO
ALTER TABLE [dbo].[daily_challenge_tasks]  WITH CHECK ADD  CONSTRAINT [FK_daily_challenge_tasks_stage_id] FOREIGN KEY([stage_id])
REFERENCES [dbo].[stages] ([stage_id])
GO
ALTER TABLE [dbo].[daily_challenge_tasks] CHECK CONSTRAINT [FK_daily_challenge_tasks_stage_id]
GO
ALTER TABLE [dbo].[email_verification_tokens]  WITH CHECK ADD  CONSTRAINT [FK_email_verification_tokens_user_id] FOREIGN KEY([user_id])
REFERENCES [dbo].[users] ([user_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[email_verification_tokens] CHECK CONSTRAINT [FK_email_verification_tokens_user_id]
GO
ALTER TABLE [dbo].[game_modes]  WITH CHECK ADD  CONSTRAINT [FK_game_modes_game_id] FOREIGN KEY([game_id])
REFERENCES [dbo].[games] ([game_id])
GO
ALTER TABLE [dbo].[game_modes] CHECK CONSTRAINT [FK_game_modes_game_id]
GO
ALTER TABLE [dbo].[game_sessions]  WITH CHECK ADD  CONSTRAINT [FK_game_sessions_content_package_id] FOREIGN KEY([content_package_id])
REFERENCES [dbo].[content_packages] ([content_package_id])
GO
ALTER TABLE [dbo].[game_sessions] CHECK CONSTRAINT [FK_game_sessions_content_package_id]
GO
ALTER TABLE [dbo].[game_sessions]  WITH CHECK ADD  CONSTRAINT [FK_game_sessions_game_id] FOREIGN KEY([game_id])
REFERENCES [dbo].[games] ([game_id])
GO
ALTER TABLE [dbo].[game_sessions] CHECK CONSTRAINT [FK_game_sessions_game_id]
GO
ALTER TABLE [dbo].[game_sessions]  WITH CHECK ADD  CONSTRAINT [FK_game_sessions_game_mode_id] FOREIGN KEY([game_mode_id])
REFERENCES [dbo].[game_modes] ([game_mode_id])
GO
ALTER TABLE [dbo].[game_sessions] CHECK CONSTRAINT [FK_game_sessions_game_mode_id]
GO
ALTER TABLE [dbo].[game_sessions]  WITH CHECK ADD  CONSTRAINT [FK_game_sessions_user_id] FOREIGN KEY([user_id])
REFERENCES [dbo].[users] ([user_id])
GO
ALTER TABLE [dbo].[game_sessions] CHECK CONSTRAINT [FK_game_sessions_user_id]
GO
ALTER TABLE [dbo].[leaderboard_snapshots]  WITH CHECK ADD  CONSTRAINT [FK_leaderboard_snapshots_game_id] FOREIGN KEY([game_id])
REFERENCES [dbo].[games] ([game_id])
GO
ALTER TABLE [dbo].[leaderboard_snapshots] CHECK CONSTRAINT [FK_leaderboard_snapshots_game_id]
GO
ALTER TABLE [dbo].[leaderboard_snapshots]  WITH CHECK ADD  CONSTRAINT [FK_leaderboard_snapshots_user_id] FOREIGN KEY([user_id])
REFERENCES [dbo].[users] ([user_id])
GO
ALTER TABLE [dbo].[leaderboard_snapshots] CHECK CONSTRAINT [FK_leaderboard_snapshots_user_id]
GO
ALTER TABLE [dbo].[notifications]  WITH CHECK ADD  CONSTRAINT [FK_notifications_user_id] FOREIGN KEY([user_id])
REFERENCES [dbo].[users] ([user_id])
GO
ALTER TABLE [dbo].[notifications] CHECK CONSTRAINT [FK_notifications_user_id]
GO
ALTER TABLE [dbo].[password_reset_tokens]  WITH CHECK ADD  CONSTRAINT [FK_password_reset_tokens_user_id] FOREIGN KEY([user_id])
REFERENCES [dbo].[users] ([user_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[password_reset_tokens] CHECK CONSTRAINT [FK_password_reset_tokens_user_id]
GO
ALTER TABLE [dbo].[question_sets]  WITH CHECK ADD  CONSTRAINT [FK_question_sets_content_package_id] FOREIGN KEY([content_package_id])
REFERENCES [dbo].[content_packages] ([content_package_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[question_sets] CHECK CONSTRAINT [FK_question_sets_content_package_id]
GO
ALTER TABLE [dbo].[questions]  WITH CHECK ADD  CONSTRAINT [FK_questions_question_set_id] FOREIGN KEY([question_set_id])
REFERENCES [dbo].[question_sets] ([question_set_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[questions] CHECK CONSTRAINT [FK_questions_question_set_id]
GO
ALTER TABLE [dbo].[quiz_attempts]  WITH CHECK ADD  CONSTRAINT [FK_quiz_attempts_game_session_id] FOREIGN KEY([game_session_id])
REFERENCES [dbo].[game_sessions] ([game_session_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[quiz_attempts] CHECK CONSTRAINT [FK_quiz_attempts_game_session_id]
GO
ALTER TABLE [dbo].[quiz_attempts]  WITH CHECK ADD  CONSTRAINT [FK_quiz_attempts_question_id] FOREIGN KEY([question_id])
REFERENCES [dbo].[questions] ([question_id])
GO
ALTER TABLE [dbo].[quiz_attempts] CHECK CONSTRAINT [FK_quiz_attempts_question_id]
GO
ALTER TABLE [dbo].[quiz_attempts]  WITH CHECK ADD  CONSTRAINT [FK_quiz_attempts_selected_answer_id] FOREIGN KEY([selected_answer_id])
REFERENCES [dbo].[answers] ([answer_id])
GO
ALTER TABLE [dbo].[quiz_attempts] CHECK CONSTRAINT [FK_quiz_attempts_selected_answer_id]
GO
ALTER TABLE [dbo].[raid_rounds]  WITH CHECK ADD  CONSTRAINT [FK_raid_rounds_raid_session_id] FOREIGN KEY([raid_session_id])
REFERENCES [dbo].[raid_sessions] ([raid_session_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[raid_rounds] CHECK CONSTRAINT [FK_raid_rounds_raid_session_id]
GO
ALTER TABLE [dbo].[raid_sessions]  WITH CHECK ADD  CONSTRAINT [FK_raid_sessions_game_session_id] FOREIGN KEY([game_session_id])
REFERENCES [dbo].[game_sessions] ([game_session_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[raid_sessions] CHECK CONSTRAINT [FK_raid_sessions_game_session_id]
GO
ALTER TABLE [dbo].[raid_sessions]  WITH CHECK ADD  CONSTRAINT [FK_raid_sessions_stage_id] FOREIGN KEY([stage_id])
REFERENCES [dbo].[stages] ([stage_id])
GO
ALTER TABLE [dbo].[raid_sessions] CHECK CONSTRAINT [FK_raid_sessions_stage_id]
GO
ALTER TABLE [dbo].[review_attempt_events]  WITH CHECK ADD  CONSTRAINT [FK_review_attempt_events_game_session_id] FOREIGN KEY([game_session_id])
REFERENCES [dbo].[game_sessions] ([game_session_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[review_attempt_events] CHECK CONSTRAINT [FK_review_attempt_events_game_session_id]
GO
ALTER TABLE [dbo].[review_attempt_events]  WITH CHECK ADD  CONSTRAINT [FK_review_attempt_events_review_question_id] FOREIGN KEY([review_question_id])
REFERENCES [dbo].[review_questions] ([review_question_id])
GO
ALTER TABLE [dbo].[review_attempt_events] CHECK CONSTRAINT [FK_review_attempt_events_review_question_id]
GO
ALTER TABLE [dbo].[review_attempt_events]  WITH CHECK ADD  CONSTRAINT [FK_review_attempt_events_selected_option_id] FOREIGN KEY([selected_option_id])
REFERENCES [dbo].[review_question_options] ([review_question_option_id])
GO
ALTER TABLE [dbo].[review_attempt_events] CHECK CONSTRAINT [FK_review_attempt_events_selected_option_id]
GO
ALTER TABLE [dbo].[review_attempt_events]  WITH CHECK ADD  CONSTRAINT [FK_review_attempt_events_word_id] FOREIGN KEY([word_id])
REFERENCES [dbo].[vocabulary_words] ([word_id])
GO
ALTER TABLE [dbo].[review_attempt_events] CHECK CONSTRAINT [FK_review_attempt_events_word_id]
GO
ALTER TABLE [dbo].[review_question_options]  WITH CHECK ADD  CONSTRAINT [FK_review_question_options_review_question_id] FOREIGN KEY([review_question_id])
REFERENCES [dbo].[review_questions] ([review_question_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[review_question_options] CHECK CONSTRAINT [FK_review_question_options_review_question_id]
GO
ALTER TABLE [dbo].[review_questions]  WITH CHECK ADD  CONSTRAINT [FK_review_questions_word_id] FOREIGN KEY([word_id])
REFERENCES [dbo].[vocabulary_words] ([word_id])
GO
ALTER TABLE [dbo].[review_questions] CHECK CONSTRAINT [FK_review_questions_word_id]
GO
ALTER TABLE [dbo].[reward_transactions]  WITH CHECK ADD  CONSTRAINT [FK_reward_transactions_user_id] FOREIGN KEY([user_id])
REFERENCES [dbo].[users] ([user_id])
GO
ALTER TABLE [dbo].[reward_transactions] CHECK CONSTRAINT [FK_reward_transactions_user_id]
GO
ALTER TABLE [dbo].[scores]  WITH CHECK ADD  CONSTRAINT [FK_scores_game_id] FOREIGN KEY([game_id])
REFERENCES [dbo].[games] ([game_id])
GO
ALTER TABLE [dbo].[scores] CHECK CONSTRAINT [FK_scores_game_id]
GO
ALTER TABLE [dbo].[scores]  WITH CHECK ADD  CONSTRAINT [FK_scores_game_session_id] FOREIGN KEY([game_session_id])
REFERENCES [dbo].[game_sessions] ([game_session_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[scores] CHECK CONSTRAINT [FK_scores_game_session_id]
GO
ALTER TABLE [dbo].[scores]  WITH CHECK ADD  CONSTRAINT [FK_scores_user_id] FOREIGN KEY([user_id])
REFERENCES [dbo].[users] ([user_id])
GO
ALTER TABLE [dbo].[scores] CHECK CONSTRAINT [FK_scores_user_id]
GO
ALTER TABLE [dbo].[skill_use_events]  WITH CHECK ADD  CONSTRAINT [FK_skill_use_events_player_skill_id] FOREIGN KEY([player_skill_id])
REFERENCES [dbo].[player_skills] ([player_skill_id])
GO
ALTER TABLE [dbo].[skill_use_events] CHECK CONSTRAINT [FK_skill_use_events_player_skill_id]
GO
ALTER TABLE [dbo].[skill_use_events]  WITH CHECK ADD  CONSTRAINT [FK_skill_use_events_raid_session_id] FOREIGN KEY([raid_session_id])
REFERENCES [dbo].[raid_sessions] ([raid_session_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[skill_use_events] CHECK CONSTRAINT [FK_skill_use_events_raid_session_id]
GO
ALTER TABLE [dbo].[stage_core_words]  WITH CHECK ADD  CONSTRAINT [FK_stage_core_words_stage_id] FOREIGN KEY([stage_id])
REFERENCES [dbo].[stages] ([stage_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[stage_core_words] CHECK CONSTRAINT [FK_stage_core_words_stage_id]
GO
ALTER TABLE [dbo].[stage_core_words]  WITH CHECK ADD  CONSTRAINT [FK_stage_core_words_word_id] FOREIGN KEY([word_id])
REFERENCES [dbo].[vocabulary_words] ([word_id])
GO
ALTER TABLE [dbo].[stage_core_words] CHECK CONSTRAINT [FK_stage_core_words_word_id]
GO
ALTER TABLE [dbo].[stage_objectives]  WITH CHECK ADD  CONSTRAINT [FK_stage_objectives_stage_id] FOREIGN KEY([stage_id])
REFERENCES [dbo].[stages] ([stage_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[stage_objectives] CHECK CONSTRAINT [FK_stage_objectives_stage_id]
GO
ALTER TABLE [dbo].[stage_skills]  WITH CHECK ADD  CONSTRAINT [FK_stage_skills_player_skill_id] FOREIGN KEY([player_skill_id])
REFERENCES [dbo].[player_skills] ([player_skill_id])
GO
ALTER TABLE [dbo].[stage_skills] CHECK CONSTRAINT [FK_stage_skills_player_skill_id]
GO
ALTER TABLE [dbo].[stage_skills]  WITH CHECK ADD  CONSTRAINT [FK_stage_skills_stage_id] FOREIGN KEY([stage_id])
REFERENCES [dbo].[stages] ([stage_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[stage_skills] CHECK CONSTRAINT [FK_stage_skills_stage_id]
GO
ALTER TABLE [dbo].[stage_tile_rules]  WITH CHECK ADD  CONSTRAINT [FK_stage_tile_rules_stage_id] FOREIGN KEY([stage_id])
REFERENCES [dbo].[stages] ([stage_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[stage_tile_rules] CHECK CONSTRAINT [FK_stage_tile_rules_stage_id]
GO
ALTER TABLE [dbo].[stage_tile_rules]  WITH CHECK ADD  CONSTRAINT [FK_stage_tile_rules_tile_effect_type_id] FOREIGN KEY([tile_effect_type_id])
REFERENCES [dbo].[tile_effect_types] ([tile_effect_type_id])
GO
ALTER TABLE [dbo].[stage_tile_rules] CHECK CONSTRAINT [FK_stage_tile_rules_tile_effect_type_id]
GO
ALTER TABLE [dbo].[stages]  WITH CHECK ADD  CONSTRAINT [FK_stages_boss_id] FOREIGN KEY([boss_id])
REFERENCES [dbo].[bosses] ([boss_id])
GO
ALTER TABLE [dbo].[stages] CHECK CONSTRAINT [FK_stages_boss_id]
GO
ALTER TABLE [dbo].[stages]  WITH CHECK ADD  CONSTRAINT [FK_stages_game_id] FOREIGN KEY([game_id])
REFERENCES [dbo].[games] ([game_id])
GO
ALTER TABLE [dbo].[stages] CHECK CONSTRAINT [FK_stages_game_id]
GO
ALTER TABLE [dbo].[stages]  WITH CHECK ADD  CONSTRAINT [FK_stages_topic_id] FOREIGN KEY([topic_id])
REFERENCES [dbo].[vocabulary_topics] ([topic_id])
GO
ALTER TABLE [dbo].[stages] CHECK CONSTRAINT [FK_stages_topic_id]
GO
ALTER TABLE [dbo].[stages]  WITH CHECK ADD  CONSTRAINT [FK_stages_vocabulary_set_id] FOREIGN KEY([vocabulary_set_id])
REFERENCES [dbo].[vocabulary_sets] ([vocabulary_set_id])
GO
ALTER TABLE [dbo].[stages] CHECK CONSTRAINT [FK_stages_vocabulary_set_id]
GO
ALTER TABLE [dbo].[tile_status_events]  WITH CHECK ADD  CONSTRAINT [FK_tile_status_events_raid_session_id] FOREIGN KEY([raid_session_id])
REFERENCES [dbo].[raid_sessions] ([raid_session_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[tile_status_events] CHECK CONSTRAINT [FK_tile_status_events_raid_session_id]
GO
ALTER TABLE [dbo].[tile_status_events]  WITH CHECK ADD  CONSTRAINT [FK_tile_status_events_tile_effect_type_id] FOREIGN KEY([tile_effect_type_id])
REFERENCES [dbo].[tile_effect_types] ([tile_effect_type_id])
GO
ALTER TABLE [dbo].[tile_status_events] CHECK CONSTRAINT [FK_tile_status_events_tile_effect_type_id]
GO
ALTER TABLE [dbo].[user_achievements]  WITH CHECK ADD  CONSTRAINT [FK_user_achievements_achievement_id] FOREIGN KEY([achievement_id])
REFERENCES [dbo].[achievements] ([achievement_id])
GO
ALTER TABLE [dbo].[user_achievements] CHECK CONSTRAINT [FK_user_achievements_achievement_id]
GO
ALTER TABLE [dbo].[user_achievements]  WITH CHECK ADD  CONSTRAINT [FK_user_achievements_user_id] FOREIGN KEY([user_id])
REFERENCES [dbo].[users] ([user_id])
GO
ALTER TABLE [dbo].[user_achievements] CHECK CONSTRAINT [FK_user_achievements_user_id]
GO
ALTER TABLE [dbo].[user_boss_records]  WITH CHECK ADD  CONSTRAINT [FK_user_boss_records_boss_id] FOREIGN KEY([boss_id])
REFERENCES [dbo].[bosses] ([boss_id])
GO
ALTER TABLE [dbo].[user_boss_records] CHECK CONSTRAINT [FK_user_boss_records_boss_id]
GO
ALTER TABLE [dbo].[user_boss_records]  WITH CHECK ADD  CONSTRAINT [FK_user_boss_records_user_id] FOREIGN KEY([user_id])
REFERENCES [dbo].[users] ([user_id])
GO
ALTER TABLE [dbo].[user_boss_records] CHECK CONSTRAINT [FK_user_boss_records_user_id]
GO
ALTER TABLE [dbo].[user_daily_challenge_tasks]  WITH CHECK ADD  CONSTRAINT [FK_user_daily_challenge_tasks_daily_challenge_task_id] FOREIGN KEY([daily_challenge_task_id])
REFERENCES [dbo].[daily_challenge_tasks] ([daily_challenge_task_id])
GO
ALTER TABLE [dbo].[user_daily_challenge_tasks] CHECK CONSTRAINT [FK_user_daily_challenge_tasks_daily_challenge_task_id]
GO
ALTER TABLE [dbo].[user_daily_challenge_tasks]  WITH CHECK ADD  CONSTRAINT [FK_user_daily_challenge_tasks_user_daily_challenge_id] FOREIGN KEY([user_daily_challenge_id])
REFERENCES [dbo].[user_daily_challenges] ([user_daily_challenge_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[user_daily_challenge_tasks] CHECK CONSTRAINT [FK_user_daily_challenge_tasks_user_daily_challenge_id]
GO
ALTER TABLE [dbo].[user_daily_challenges]  WITH CHECK ADD  CONSTRAINT [FK_user_daily_challenges_daily_challenge_id] FOREIGN KEY([daily_challenge_id])
REFERENCES [dbo].[daily_challenges] ([daily_challenge_id])
GO
ALTER TABLE [dbo].[user_daily_challenges] CHECK CONSTRAINT [FK_user_daily_challenges_daily_challenge_id]
GO
ALTER TABLE [dbo].[user_daily_challenges]  WITH CHECK ADD  CONSTRAINT [FK_user_daily_challenges_user_id] FOREIGN KEY([user_id])
REFERENCES [dbo].[users] ([user_id])
GO
ALTER TABLE [dbo].[user_daily_challenges] CHECK CONSTRAINT [FK_user_daily_challenges_user_id]
GO
ALTER TABLE [dbo].[user_game_stats]  WITH CHECK ADD  CONSTRAINT [FK_user_game_stats_game_id] FOREIGN KEY([game_id])
REFERENCES [dbo].[games] ([game_id])
GO
ALTER TABLE [dbo].[user_game_stats] CHECK CONSTRAINT [FK_user_game_stats_game_id]
GO
ALTER TABLE [dbo].[user_game_stats]  WITH CHECK ADD  CONSTRAINT [FK_user_game_stats_user_id] FOREIGN KEY([user_id])
REFERENCES [dbo].[users] ([user_id])
GO
ALTER TABLE [dbo].[user_game_stats] CHECK CONSTRAINT [FK_user_game_stats_user_id]
GO
ALTER TABLE [dbo].[user_loadouts]  WITH CHECK ADD  CONSTRAINT [FK_user_loadouts_user_id] FOREIGN KEY([user_id])
REFERENCES [dbo].[users] ([user_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[user_loadouts] CHECK CONSTRAINT [FK_user_loadouts_user_id]
GO
ALTER TABLE [dbo].[user_refresh_tokens]  WITH CHECK ADD  CONSTRAINT [FK_user_refresh_tokens_user_id] FOREIGN KEY([user_id])
REFERENCES [dbo].[users] ([user_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[user_refresh_tokens] CHECK CONSTRAINT [FK_user_refresh_tokens_user_id]
GO
ALTER TABLE [dbo].[user_settings]  WITH CHECK ADD  CONSTRAINT [FK_user_settings_user_id] FOREIGN KEY([user_id])
REFERENCES [dbo].[users] ([user_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[user_settings] CHECK CONSTRAINT [FK_user_settings_user_id]
GO
ALTER TABLE [dbo].[user_stage_progress]  WITH CHECK ADD  CONSTRAINT [FK_user_stage_progress_stage_id] FOREIGN KEY([stage_id])
REFERENCES [dbo].[stages] ([stage_id])
GO
ALTER TABLE [dbo].[user_stage_progress] CHECK CONSTRAINT [FK_user_stage_progress_stage_id]
GO
ALTER TABLE [dbo].[user_stage_progress]  WITH CHECK ADD  CONSTRAINT [FK_user_stage_progress_user_id] FOREIGN KEY([user_id])
REFERENCES [dbo].[users] ([user_id])
GO
ALTER TABLE [dbo].[user_stage_progress] CHECK CONSTRAINT [FK_user_stage_progress_user_id]
GO
ALTER TABLE [dbo].[user_word_mastery]  WITH CHECK ADD  CONSTRAINT [FK_user_word_mastery_user_id] FOREIGN KEY([user_id])
REFERENCES [dbo].[users] ([user_id])
GO
ALTER TABLE [dbo].[user_word_mastery] CHECK CONSTRAINT [FK_user_word_mastery_user_id]
GO
ALTER TABLE [dbo].[user_word_mastery]  WITH CHECK ADD  CONSTRAINT [FK_user_word_mastery_word_id] FOREIGN KEY([word_id])
REFERENCES [dbo].[vocabulary_words] ([word_id])
GO
ALTER TABLE [dbo].[user_word_mastery] CHECK CONSTRAINT [FK_user_word_mastery_word_id]
GO
ALTER TABLE [dbo].[users]  WITH CHECK ADD  CONSTRAINT [FK_users_role_id] FOREIGN KEY([role_id])
REFERENCES [dbo].[roles] ([role_id])
GO
ALTER TABLE [dbo].[users] CHECK CONSTRAINT [FK_users_role_id]
GO
ALTER TABLE [dbo].[vocabulary_sets]  WITH CHECK ADD  CONSTRAINT [FK_vocabulary_sets_content_package_id] FOREIGN KEY([content_package_id])
REFERENCES [dbo].[content_packages] ([content_package_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[vocabulary_sets] CHECK CONSTRAINT [FK_vocabulary_sets_content_package_id]
GO
ALTER TABLE [dbo].[vocabulary_sets]  WITH CHECK ADD  CONSTRAINT [FK_vocabulary_sets_topic_id] FOREIGN KEY([topic_id])
REFERENCES [dbo].[vocabulary_topics] ([topic_id])
GO
ALTER TABLE [dbo].[vocabulary_sets] CHECK CONSTRAINT [FK_vocabulary_sets_topic_id]
GO
ALTER TABLE [dbo].[vocabulary_words]  WITH CHECK ADD  CONSTRAINT [FK_vocabulary_words_vocabulary_set_id] FOREIGN KEY([vocabulary_set_id])
REFERENCES [dbo].[vocabulary_sets] ([vocabulary_set_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[vocabulary_words] CHECK CONSTRAINT [FK_vocabulary_words_vocabulary_set_id]
GO
ALTER TABLE [dbo].[word_examples]  WITH CHECK ADD  CONSTRAINT [FK_word_examples_word_id] FOREIGN KEY([word_id])
REFERENCES [dbo].[vocabulary_words] ([word_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[word_examples] CHECK CONSTRAINT [FK_word_examples_word_id]
GO
ALTER TABLE [dbo].[word_submit_events]  WITH CHECK ADD  CONSTRAINT [FK_word_submit_events_raid_session_id] FOREIGN KEY([raid_session_id])
REFERENCES [dbo].[raid_sessions] ([raid_session_id])
ON DELETE CASCADE
GO
ALTER TABLE [dbo].[word_submit_events] CHECK CONSTRAINT [FK_word_submit_events_raid_session_id]
GO
ALTER TABLE [dbo].[word_submit_events]  WITH CHECK ADD  CONSTRAINT [FK_word_submit_events_vocabulary_word_id] FOREIGN KEY([vocabulary_word_id])
REFERENCES [dbo].[vocabulary_words] ([word_id])
GO
ALTER TABLE [dbo].[word_submit_events] CHECK CONSTRAINT [FK_word_submit_events_vocabulary_word_id]
GO
ALTER TABLE [dbo].[achievements]  WITH CHECK ADD  CONSTRAINT [CK_achievements_coin_reward] CHECK  (([coin_reward]>=(0)))
GO
ALTER TABLE [dbo].[achievements] CHECK CONSTRAINT [CK_achievements_coin_reward]
GO
ALTER TABLE [dbo].[achievements]  WITH CHECK ADD  CONSTRAINT [CK_achievements_condition_value_json] CHECK  ((isjson([condition_value_json])=(1)))
GO
ALTER TABLE [dbo].[achievements] CHECK CONSTRAINT [CK_achievements_condition_value_json]
GO
ALTER TABLE [dbo].[achievements]  WITH CHECK ADD  CONSTRAINT [CK_achievements_xp_reward] CHECK  (([xp_reward]>=(0)))
GO
ALTER TABLE [dbo].[achievements] CHECK CONSTRAINT [CK_achievements_xp_reward]
GO
ALTER TABLE [dbo].[audit_logs]  WITH CHECK ADD  CONSTRAINT [CK_audit_logs_payload_json] CHECK  (([payload_json] IS NULL OR isjson([payload_json])=(1)))
GO
ALTER TABLE [dbo].[audit_logs] CHECK CONSTRAINT [CK_audit_logs_payload_json]
GO
ALTER TABLE [dbo].[board_snapshots]  WITH CHECK ADD  CONSTRAINT [CK_board_snapshots_active_tile_effects_json] CHECK  (([active_tile_effects_json] IS NULL OR isjson([active_tile_effects_json])=(1)))
GO
ALTER TABLE [dbo].[board_snapshots] CHECK CONSTRAINT [CK_board_snapshots_active_tile_effects_json]
GO
ALTER TABLE [dbo].[board_snapshots]  WITH CHECK ADD  CONSTRAINT [CK_board_snapshots_board_json] CHECK  ((isjson([board_json])=(1)))
GO
ALTER TABLE [dbo].[board_snapshots] CHECK CONSTRAINT [CK_board_snapshots_board_json]
GO
ALTER TABLE [dbo].[board_snapshots]  WITH CHECK ADD  CONSTRAINT [CK_board_snapshots_reason_code] CHECK  (([reason_code]=N'MANUAL_SAVE' OR [reason_code]=N'POST_BOSS_ACTION' OR [reason_code]=N'POST_REFILL' OR [reason_code]=N'POST_SUBMIT' OR [reason_code]=N'INITIAL'))
GO
ALTER TABLE [dbo].[board_snapshots] CHECK CONSTRAINT [CK_board_snapshots_reason_code]
GO
ALTER TABLE [dbo].[board_snapshots]  WITH CHECK ADD  CONSTRAINT [CK_board_snapshots_refill_queue_json] CHECK  (([refill_queue_json] IS NULL OR isjson([refill_queue_json])=(1)))
GO
ALTER TABLE [dbo].[board_snapshots] CHECK CONSTRAINT [CK_board_snapshots_refill_queue_json]
GO
ALTER TABLE [dbo].[board_snapshots]  WITH CHECK ADD  CONSTRAINT [CK_board_snapshots_selected_path_json] CHECK  (([selected_path_json] IS NULL OR isjson([selected_path_json])=(1)))
GO
ALTER TABLE [dbo].[board_snapshots] CHECK CONSTRAINT [CK_board_snapshots_selected_path_json]
GO
ALTER TABLE [dbo].[board_snapshots]  WITH CHECK ADD  CONSTRAINT [CK_board_snapshots_snapshot_no] CHECK  (([snapshot_no]>=(1)))
GO
ALTER TABLE [dbo].[board_snapshots] CHECK CONSTRAINT [CK_board_snapshots_snapshot_no]
GO
ALTER TABLE [dbo].[boss_action_events]  WITH CHECK ADD  CONSTRAINT [CK_boss_action_events_effect_value] CHECK  (([effect_value]>=(0)))
GO
ALTER TABLE [dbo].[boss_action_events] CHECK CONSTRAINT [CK_boss_action_events_effect_value]
GO
ALTER TABLE [dbo].[boss_action_events]  WITH CHECK ADD  CONSTRAINT [CK_boss_action_events_payload_json] CHECK  (([payload_json] IS NULL OR isjson([payload_json])=(1)))
GO
ALTER TABLE [dbo].[boss_action_events] CHECK CONSTRAINT [CK_boss_action_events_payload_json]
GO
ALTER TABLE [dbo].[boss_action_events]  WITH CHECK ADD  CONSTRAINT [CK_boss_action_events_round_no] CHECK  (([round_no]>=(1)))
GO
ALTER TABLE [dbo].[boss_action_events] CHECK CONSTRAINT [CK_boss_action_events_round_no]
GO
ALTER TABLE [dbo].[boss_phases]  WITH CHECK ADD  CONSTRAINT [CK_boss_phases_end_hp_pct] CHECK  (([end_hp_pct]>=(0) AND [end_hp_pct]<=(100)))
GO
ALTER TABLE [dbo].[boss_phases] CHECK CONSTRAINT [CK_boss_phases_end_hp_pct]
GO
ALTER TABLE [dbo].[boss_phases]  WITH CHECK ADD  CONSTRAINT [CK_boss_phases_phase_rules_json] CHECK  (([phase_rules_json] IS NULL OR isjson([phase_rules_json])=(1)))
GO
ALTER TABLE [dbo].[boss_phases] CHECK CONSTRAINT [CK_boss_phases_phase_rules_json]
GO
ALTER TABLE [dbo].[boss_phases]  WITH CHECK ADD  CONSTRAINT [CK_boss_phases_start_hp_pct] CHECK  (([start_hp_pct]>=(0) AND [start_hp_pct]<=(100)))
GO
ALTER TABLE [dbo].[boss_phases] CHECK CONSTRAINT [CK_boss_phases_start_hp_pct]
GO
ALTER TABLE [dbo].[boss_skills]  WITH CHECK ADD  CONSTRAINT [CK_boss_skills_cooldown_rounds] CHECK  (([cooldown_rounds]>=(0)))
GO
ALTER TABLE [dbo].[boss_skills] CHECK CONSTRAINT [CK_boss_skills_cooldown_rounds]
GO
ALTER TABLE [dbo].[boss_skills]  WITH CHECK ADD  CONSTRAINT [CK_boss_skills_metadata_json] CHECK  (([metadata_json] IS NULL OR isjson([metadata_json])=(1)))
GO
ALTER TABLE [dbo].[boss_skills] CHECK CONSTRAINT [CK_boss_skills_metadata_json]
GO
ALTER TABLE [dbo].[boss_skills]  WITH CHECK ADD  CONSTRAINT [CK_boss_skills_power_value] CHECK  (([power_value]>=(0)))
GO
ALTER TABLE [dbo].[boss_skills] CHECK CONSTRAINT [CK_boss_skills_power_value]
GO
ALTER TABLE [dbo].[bosses]  WITH CHECK ADD  CONSTRAINT [CK_bosses_base_hp] CHECK  (([base_hp]>(0)))
GO
ALTER TABLE [dbo].[bosses] CHECK CONSTRAINT [CK_bosses_base_hp]
GO
ALTER TABLE [dbo].[bosses]  WITH CHECK ADD  CONSTRAINT [CK_bosses_base_shield] CHECK  (([base_shield]>=(0)))
GO
ALTER TABLE [dbo].[bosses] CHECK CONSTRAINT [CK_bosses_base_shield]
GO
ALTER TABLE [dbo].[bosses]  WITH CHECK ADD  CONSTRAINT [CK_bosses_element_type] CHECK  (([element_type]=N'SHADOW' OR [element_type]=N'ICE' OR [element_type]=N'FIRE' OR [element_type]=N'TECH' OR [element_type]=N'VOID' OR [element_type]=N'ARCANE'))
GO
ALTER TABLE [dbo].[bosses] CHECK CONSTRAINT [CK_bosses_element_type]
GO
ALTER TABLE [dbo].[bosses]  WITH CHECK ADD  CONSTRAINT [CK_bosses_rage_threshold] CHECK  (([rage_threshold]>=(0)))
GO
ALTER TABLE [dbo].[bosses] CHECK CONSTRAINT [CK_bosses_rage_threshold]
GO
ALTER TABLE [dbo].[content_packages]  WITH CHECK ADD  CONSTRAINT [CK_content_packages_difficulty] CHECK  (([difficulty]=N'EXPERT' OR [difficulty]=N'HARD' OR [difficulty]=N'NORMAL' OR [difficulty]=N'EASY'))
GO
ALTER TABLE [dbo].[content_packages] CHECK CONSTRAINT [CK_content_packages_difficulty]
GO
ALTER TABLE [dbo].[content_packages]  WITH CHECK ADD  CONSTRAINT [CK_content_packages_package_type] CHECK  (([package_type]=N'LEX_RAID_CAMPAIGN' OR [package_type]=N'MIXED' OR [package_type]=N'VOCAB_SET' OR [package_type]=N'QUIZ_SET'))
GO
ALTER TABLE [dbo].[content_packages] CHECK CONSTRAINT [CK_content_packages_package_type]
GO
ALTER TABLE [dbo].[core_word_guess_events]  WITH CHECK ADD  CONSTRAINT [CK_core_word_guess_events_penalty_value] CHECK  (([penalty_value]>=(0)))
GO
ALTER TABLE [dbo].[core_word_guess_events] CHECK CONSTRAINT [CK_core_word_guess_events_penalty_value]
GO
ALTER TABLE [dbo].[core_word_guess_events]  WITH CHECK ADD  CONSTRAINT [CK_core_word_guess_events_reward_damage] CHECK  (([reward_damage]>=(0)))
GO
ALTER TABLE [dbo].[core_word_guess_events] CHECK CONSTRAINT [CK_core_word_guess_events_reward_damage]
GO
ALTER TABLE [dbo].[core_word_guess_events]  WITH CHECK ADD  CONSTRAINT [CK_core_word_guess_events_round_no] CHECK  (([round_no]>=(1)))
GO
ALTER TABLE [dbo].[core_word_guess_events] CHECK CONSTRAINT [CK_core_word_guess_events_round_no]
GO
ALTER TABLE [dbo].[daily_challenge_tasks]  WITH CHECK ADD  CONSTRAINT [CK_daily_challenge_tasks_payload_json] CHECK  (([payload_json] IS NULL OR isjson([payload_json])=(1)))
GO
ALTER TABLE [dbo].[daily_challenge_tasks] CHECK CONSTRAINT [CK_daily_challenge_tasks_payload_json]
GO
ALTER TABLE [dbo].[daily_challenge_tasks]  WITH CHECK ADD  CONSTRAINT [CK_daily_challenge_tasks_reward_coins] CHECK  (([reward_coins]>=(0)))
GO
ALTER TABLE [dbo].[daily_challenge_tasks] CHECK CONSTRAINT [CK_daily_challenge_tasks_reward_coins]
GO
ALTER TABLE [dbo].[daily_challenge_tasks]  WITH CHECK ADD  CONSTRAINT [CK_daily_challenge_tasks_reward_xp] CHECK  (([reward_xp]>=(0)))
GO
ALTER TABLE [dbo].[daily_challenge_tasks] CHECK CONSTRAINT [CK_daily_challenge_tasks_reward_xp]
GO
ALTER TABLE [dbo].[daily_challenge_tasks]  WITH CHECK ADD  CONSTRAINT [CK_daily_challenge_tasks_target_value] CHECK  (([target_value]>=(0)))
GO
ALTER TABLE [dbo].[daily_challenge_tasks] CHECK CONSTRAINT [CK_daily_challenge_tasks_target_value]
GO
ALTER TABLE [dbo].[daily_challenges]  WITH CHECK ADD  CONSTRAINT [CK_daily_challenges_status] CHECK  (([status]=N'ARCHIVED' OR [status]=N'DRAFT' OR [status]=N'EXPIRED' OR [status]=N'ACTIVE'))
GO
ALTER TABLE [dbo].[daily_challenges] CHECK CONSTRAINT [CK_daily_challenges_status]
GO
ALTER TABLE [dbo].[game_modes]  WITH CHECK ADD  CONSTRAINT [CK_game_modes_status] CHECK  (([status]=N'ARCHIVED' OR [status]=N'HIDDEN' OR [status]=N'ACTIVE'))
GO
ALTER TABLE [dbo].[game_modes] CHECK CONSTRAINT [CK_game_modes_status]
GO
ALTER TABLE [dbo].[game_sessions]  WITH CHECK ADD  CONSTRAINT [CK_game_sessions_coins_earned] CHECK  (([coins_earned]>=(0)))
GO
ALTER TABLE [dbo].[game_sessions] CHECK CONSTRAINT [CK_game_sessions_coins_earned]
GO
ALTER TABLE [dbo].[game_sessions]  WITH CHECK ADD  CONSTRAINT [CK_game_sessions_duration_sec] CHECK  (([duration_sec] IS NULL OR [duration_sec]>=(0)))
GO
ALTER TABLE [dbo].[game_sessions] CHECK CONSTRAINT [CK_game_sessions_duration_sec]
GO
ALTER TABLE [dbo].[game_sessions]  WITH CHECK ADD  CONSTRAINT [CK_game_sessions_metadata_json] CHECK  (([metadata_json] IS NULL OR isjson([metadata_json])=(1)))
GO
ALTER TABLE [dbo].[game_sessions] CHECK CONSTRAINT [CK_game_sessions_metadata_json]
GO
ALTER TABLE [dbo].[game_sessions]  WITH CHECK ADD  CONSTRAINT [CK_game_sessions_result_code] CHECK  (([result_code] IS NULL OR ([result_code]=N'DRAW' OR [result_code]=N'LOST' OR [result_code]=N'WON')))
GO
ALTER TABLE [dbo].[game_sessions] CHECK CONSTRAINT [CK_game_sessions_result_code]
GO
ALTER TABLE [dbo].[game_sessions]  WITH CHECK ADD  CONSTRAINT [CK_game_sessions_score_total] CHECK  (([score_total]>=(0)))
GO
ALTER TABLE [dbo].[game_sessions] CHECK CONSTRAINT [CK_game_sessions_score_total]
GO
ALTER TABLE [dbo].[game_sessions]  WITH CHECK ADD  CONSTRAINT [CK_game_sessions_status] CHECK  (([status]=N'FAILED' OR [status]=N'ABANDONED' OR [status]=N'COMPLETED' OR [status]=N'IN_PROGRESS'))
GO
ALTER TABLE [dbo].[game_sessions] CHECK CONSTRAINT [CK_game_sessions_status]
GO
ALTER TABLE [dbo].[game_sessions]  WITH CHECK ADD  CONSTRAINT [CK_game_sessions_xp_earned] CHECK  (([xp_earned]>=(0)))
GO
ALTER TABLE [dbo].[game_sessions] CHECK CONSTRAINT [CK_game_sessions_xp_earned]
GO
ALTER TABLE [dbo].[games]  WITH CHECK ADD  CONSTRAINT [CK_games_status] CHECK  (([status]=N'ARCHIVED' OR [status]=N'HIDDEN' OR [status]=N'ACTIVE'))
GO
ALTER TABLE [dbo].[games] CHECK CONSTRAINT [CK_games_status]
GO
ALTER TABLE [dbo].[leaderboard_snapshots]  WITH CHECK ADD  CONSTRAINT [CK_leaderboard_snapshots_rank_no] CHECK  (([rank_no]>=(1)))
GO
ALTER TABLE [dbo].[leaderboard_snapshots] CHECK CONSTRAINT [CK_leaderboard_snapshots_rank_no]
GO
ALTER TABLE [dbo].[leaderboard_snapshots]  WITH CHECK ADD  CONSTRAINT [CK_leaderboard_snapshots_scope_type] CHECK  (([scope_type]=N'ALL_TIME' OR [scope_type]=N'MONTHLY' OR [scope_type]=N'WEEKLY' OR [scope_type]=N'DAILY'))
GO
ALTER TABLE [dbo].[leaderboard_snapshots] CHECK CONSTRAINT [CK_leaderboard_snapshots_scope_type]
GO
ALTER TABLE [dbo].[leaderboard_snapshots]  WITH CHECK ADD  CONSTRAINT [CK_leaderboard_snapshots_score_value] CHECK  (([score_value]>=(0)))
GO
ALTER TABLE [dbo].[leaderboard_snapshots] CHECK CONSTRAINT [CK_leaderboard_snapshots_score_value]
GO
ALTER TABLE [dbo].[leaderboard_snapshots]  WITH CHECK ADD  CONSTRAINT [CK_leaderboard_snapshots_xp_value] CHECK  (([xp_value]>=(0)))
GO
ALTER TABLE [dbo].[leaderboard_snapshots] CHECK CONSTRAINT [CK_leaderboard_snapshots_xp_value]
GO
ALTER TABLE [dbo].[level_configs]  WITH CHECK ADD  CONSTRAINT [CK_level_configs_coin_reward] CHECK  (([coin_reward]>=(0)))
GO
ALTER TABLE [dbo].[level_configs] CHECK CONSTRAINT [CK_level_configs_coin_reward]
GO
ALTER TABLE [dbo].[level_configs]  WITH CHECK ADD  CONSTRAINT [CK_level_configs_level_no] CHECK  (([level_no]>=(1)))
GO
ALTER TABLE [dbo].[level_configs] CHECK CONSTRAINT [CK_level_configs_level_no]
GO
ALTER TABLE [dbo].[level_configs]  WITH CHECK ADD  CONSTRAINT [CK_level_configs_xp_required_total] CHECK  (([xp_required_total]>=(0)))
GO
ALTER TABLE [dbo].[level_configs] CHECK CONSTRAINT [CK_level_configs_xp_required_total]
GO
ALTER TABLE [dbo].[player_skills]  WITH CHECK ADD  CONSTRAINT [CK_player_skills_cooldown_rounds] CHECK  (([cooldown_rounds]>=(0)))
GO
ALTER TABLE [dbo].[player_skills] CHECK CONSTRAINT [CK_player_skills_cooldown_rounds]
GO
ALTER TABLE [dbo].[player_skills]  WITH CHECK ADD  CONSTRAINT [CK_player_skills_default_charges] CHECK  (([default_charges]>=(0)))
GO
ALTER TABLE [dbo].[player_skills] CHECK CONSTRAINT [CK_player_skills_default_charges]
GO
ALTER TABLE [dbo].[player_skills]  WITH CHECK ADD  CONSTRAINT [CK_player_skills_effect_json] CHECK  (([effect_json] IS NULL OR isjson([effect_json])=(1)))
GO
ALTER TABLE [dbo].[player_skills] CHECK CONSTRAINT [CK_player_skills_effect_json]
GO
ALTER TABLE [dbo].[player_skills]  WITH CHECK ADD  CONSTRAINT [CK_player_skills_mana_cost] CHECK  (([mana_cost]>=(0)))
GO
ALTER TABLE [dbo].[player_skills] CHECK CONSTRAINT [CK_player_skills_mana_cost]
GO
ALTER TABLE [dbo].[question_sets]  WITH CHECK ADD  CONSTRAINT [CK_question_sets_status] CHECK  (([status]=N'ARCHIVED' OR [status]=N'HIDDEN' OR [status]=N'ACTIVE' OR [status]=N'DRAFT'))
GO
ALTER TABLE [dbo].[question_sets] CHECK CONSTRAINT [CK_question_sets_status]
GO
ALTER TABLE [dbo].[question_sets]  WITH CHECK ADD  CONSTRAINT [CK_question_sets_time_limit_sec] CHECK  (([time_limit_sec] IS NULL OR [time_limit_sec]>(0)))
GO
ALTER TABLE [dbo].[question_sets] CHECK CONSTRAINT [CK_question_sets_time_limit_sec]
GO
ALTER TABLE [dbo].[question_sets]  WITH CHECK ADD  CONSTRAINT [CK_question_sets_total_questions] CHECK  (([total_questions]>=(0)))
GO
ALTER TABLE [dbo].[question_sets] CHECK CONSTRAINT [CK_question_sets_total_questions]
GO
ALTER TABLE [dbo].[questions]  WITH CHECK ADD  CONSTRAINT [CK_questions_difficulty] CHECK  (([difficulty]=N'EXPERT' OR [difficulty]=N'HARD' OR [difficulty]=N'NORMAL' OR [difficulty]=N'EASY'))
GO
ALTER TABLE [dbo].[questions] CHECK CONSTRAINT [CK_questions_difficulty]
GO
ALTER TABLE [dbo].[questions]  WITH CHECK ADD  CONSTRAINT [CK_questions_metadata_json] CHECK  (([metadata_json] IS NULL OR isjson([metadata_json])=(1)))
GO
ALTER TABLE [dbo].[questions] CHECK CONSTRAINT [CK_questions_metadata_json]
GO
ALTER TABLE [dbo].[questions]  WITH CHECK ADD  CONSTRAINT [CK_questions_points_base] CHECK  (([points_base]>=(0)))
GO
ALTER TABLE [dbo].[questions] CHECK CONSTRAINT [CK_questions_points_base]
GO
ALTER TABLE [dbo].[questions]  WITH CHECK ADD  CONSTRAINT [CK_questions_question_type] CHECK  (([question_type]=N'MATCHING' OR [question_type]=N'FILL_BLANK' OR [question_type]=N'TRUE_FALSE' OR [question_type]=N'MULTIPLE_CHOICE'))
GO
ALTER TABLE [dbo].[questions] CHECK CONSTRAINT [CK_questions_question_type]
GO
ALTER TABLE [dbo].[questions]  WITH CHECK ADD  CONSTRAINT [CK_questions_status] CHECK  (([status]=N'ARCHIVED' OR [status]=N'HIDDEN' OR [status]=N'ACTIVE'))
GO
ALTER TABLE [dbo].[questions] CHECK CONSTRAINT [CK_questions_status]
GO
ALTER TABLE [dbo].[questions]  WITH CHECK ADD  CONSTRAINT [CK_questions_time_limit_sec] CHECK  (([time_limit_sec] IS NULL OR [time_limit_sec]>(0)))
GO
ALTER TABLE [dbo].[questions] CHECK CONSTRAINT [CK_questions_time_limit_sec]
GO
ALTER TABLE [dbo].[quiz_attempts]  WITH CHECK ADD  CONSTRAINT [CK_quiz_attempts_points_earned] CHECK  (([points_earned]>=(0)))
GO
ALTER TABLE [dbo].[quiz_attempts] CHECK CONSTRAINT [CK_quiz_attempts_points_earned]
GO
ALTER TABLE [dbo].[quiz_attempts]  WITH CHECK ADD  CONSTRAINT [CK_quiz_attempts_response_time_ms] CHECK  (([response_time_ms] IS NULL OR [response_time_ms]>=(0)))
GO
ALTER TABLE [dbo].[quiz_attempts] CHECK CONSTRAINT [CK_quiz_attempts_response_time_ms]
GO
ALTER TABLE [dbo].[raid_rounds]  WITH CHECK ADD  CONSTRAINT [CK_raid_rounds_combo_end_value] CHECK  (([combo_end_value]>=(0)))
GO
ALTER TABLE [dbo].[raid_rounds] CHECK CONSTRAINT [CK_raid_rounds_combo_end_value]
GO
ALTER TABLE [dbo].[raid_rounds]  WITH CHECK ADD  CONSTRAINT [CK_raid_rounds_damage_dealt] CHECK  (([damage_dealt]>=(0)))
GO
ALTER TABLE [dbo].[raid_rounds] CHECK CONSTRAINT [CK_raid_rounds_damage_dealt]
GO
ALTER TABLE [dbo].[raid_rounds]  WITH CHECK ADD  CONSTRAINT [CK_raid_rounds_damage_taken] CHECK  (([damage_taken]>=(0)))
GO
ALTER TABLE [dbo].[raid_rounds] CHECK CONSTRAINT [CK_raid_rounds_damage_taken]
GO
ALTER TABLE [dbo].[raid_rounds]  WITH CHECK ADD  CONSTRAINT [CK_raid_rounds_notes_json] CHECK  (([notes_json] IS NULL OR isjson([notes_json])=(1)))
GO
ALTER TABLE [dbo].[raid_rounds] CHECK CONSTRAINT [CK_raid_rounds_notes_json]
GO
ALTER TABLE [dbo].[raid_rounds]  WITH CHECK ADD  CONSTRAINT [CK_raid_rounds_round_no] CHECK  (([round_no]>=(1)))
GO
ALTER TABLE [dbo].[raid_rounds] CHECK CONSTRAINT [CK_raid_rounds_round_no]
GO
ALTER TABLE [dbo].[raid_rounds]  WITH CHECK ADD  CONSTRAINT [CK_raid_rounds_round_status] CHECK  (([round_status]=N'FINISHED' OR [round_status]=N'BOSS_ACTION' OR [round_status]=N'TIMEOUT' OR [round_status]=N'RESOLVED' OR [round_status]=N'OPEN'))
GO
ALTER TABLE [dbo].[raid_rounds] CHECK CONSTRAINT [CK_raid_rounds_round_status]
GO
ALTER TABLE [dbo].[raid_rounds]  WITH CHECK ADD  CONSTRAINT [CK_raid_rounds_words_submitted_count] CHECK  (([words_submitted_count]>=(0)))
GO
ALTER TABLE [dbo].[raid_rounds] CHECK CONSTRAINT [CK_raid_rounds_words_submitted_count]
GO
ALTER TABLE [dbo].[raid_sessions]  WITH CHECK ADD  CONSTRAINT [CK_raid_sessions_boss_hp_remaining] CHECK  (([boss_hp_remaining]>=(0)))
GO
ALTER TABLE [dbo].[raid_sessions] CHECK CONSTRAINT [CK_raid_sessions_boss_hp_remaining]
GO
ALTER TABLE [dbo].[raid_sessions]  WITH CHECK ADD  CONSTRAINT [CK_raid_sessions_boss_phase_no] CHECK  (([boss_phase_no]>=(1)))
GO
ALTER TABLE [dbo].[raid_sessions] CHECK CONSTRAINT [CK_raid_sessions_boss_phase_no]
GO
ALTER TABLE [dbo].[raid_sessions]  WITH CHECK ADD  CONSTRAINT [CK_raid_sessions_boss_shield_remaining] CHECK  (([boss_shield_remaining]>=(0)))
GO
ALTER TABLE [dbo].[raid_sessions] CHECK CONSTRAINT [CK_raid_sessions_boss_shield_remaining]
GO
ALTER TABLE [dbo].[raid_sessions]  WITH CHECK ADD  CONSTRAINT [CK_raid_sessions_clue_progress_json] CHECK  (([clue_progress_json] IS NULL OR isjson([clue_progress_json])=(1)))
GO
ALTER TABLE [dbo].[raid_sessions] CHECK CONSTRAINT [CK_raid_sessions_clue_progress_json]
GO
ALTER TABLE [dbo].[raid_sessions]  WITH CHECK ADD  CONSTRAINT [CK_raid_sessions_combo_count] CHECK  (([combo_count]>=(0)))
GO
ALTER TABLE [dbo].[raid_sessions] CHECK CONSTRAINT [CK_raid_sessions_combo_count]
GO
ALTER TABLE [dbo].[raid_sessions]  WITH CHECK ADD  CONSTRAINT [CK_raid_sessions_current_round] CHECK  (([current_round]>=(1)))
GO
ALTER TABLE [dbo].[raid_sessions] CHECK CONSTRAINT [CK_raid_sessions_current_round]
GO
ALTER TABLE [dbo].[raid_sessions]  WITH CHECK ADD  CONSTRAINT [CK_raid_sessions_mana_value] CHECK  (([mana_value]>=(0)))
GO
ALTER TABLE [dbo].[raid_sessions] CHECK CONSTRAINT [CK_raid_sessions_mana_value]
GO
ALTER TABLE [dbo].[raid_sessions]  WITH CHECK ADD  CONSTRAINT [CK_raid_sessions_rage_value] CHECK  (([rage_value]>=(0)))
GO
ALTER TABLE [dbo].[raid_sessions] CHECK CONSTRAINT [CK_raid_sessions_rage_value]
GO
ALTER TABLE [dbo].[raid_sessions]  WITH CHECK ADD  CONSTRAINT [CK_raid_sessions_status] CHECK  (([status]=N'ABANDONED' OR [status]=N'LOST' OR [status]=N'WON' OR [status]=N'ACTIVE'))
GO
ALTER TABLE [dbo].[raid_sessions] CHECK CONSTRAINT [CK_raid_sessions_status]
GO
ALTER TABLE [dbo].[raid_sessions]  WITH CHECK ADD  CONSTRAINT [CK_raid_sessions_total_score] CHECK  (([total_score]>=(0)))
GO
ALTER TABLE [dbo].[raid_sessions] CHECK CONSTRAINT [CK_raid_sessions_total_score]
GO
ALTER TABLE [dbo].[review_attempt_events]  WITH CHECK ADD  CONSTRAINT [CK_review_attempt_events_reward_xp] CHECK  (([reward_xp]>=(0)))
GO
ALTER TABLE [dbo].[review_attempt_events] CHECK CONSTRAINT [CK_review_attempt_events_reward_xp]
GO
ALTER TABLE [dbo].[review_questions]  WITH CHECK ADD  CONSTRAINT [CK_review_questions_difficulty] CHECK  (([difficulty]=N'EXPERT' OR [difficulty]=N'HARD' OR [difficulty]=N'NORMAL' OR [difficulty]=N'EASY'))
GO
ALTER TABLE [dbo].[review_questions] CHECK CONSTRAINT [CK_review_questions_difficulty]
GO
ALTER TABLE [dbo].[review_questions]  WITH CHECK ADD  CONSTRAINT [CK_review_questions_metadata_json] CHECK  (([metadata_json] IS NULL OR isjson([metadata_json])=(1)))
GO
ALTER TABLE [dbo].[review_questions] CHECK CONSTRAINT [CK_review_questions_metadata_json]
GO
ALTER TABLE [dbo].[review_questions]  WITH CHECK ADD  CONSTRAINT [CK_review_questions_question_type] CHECK  (([question_type]=N'USAGE_CHECK' OR [question_type]=N'MEANING_MATCH' OR [question_type]=N'FILL_BLANK' OR [question_type]=N'MULTIPLE_CHOICE'))
GO
ALTER TABLE [dbo].[review_questions] CHECK CONSTRAINT [CK_review_questions_question_type]
GO
ALTER TABLE [dbo].[review_questions]  WITH CHECK ADD  CONSTRAINT [CK_review_questions_status] CHECK  (([status]=N'ARCHIVED' OR [status]=N'HIDDEN' OR [status]=N'ACTIVE'))
GO
ALTER TABLE [dbo].[review_questions] CHECK CONSTRAINT [CK_review_questions_status]
GO
ALTER TABLE [dbo].[scores]  WITH CHECK ADD  CONSTRAINT [CK_scores_rank_scope] CHECK  (([rank_scope]=N'ALL_TIME' OR [rank_scope]=N'MONTHLY' OR [rank_scope]=N'WEEKLY' OR [rank_scope]=N'DAILY'))
GO
ALTER TABLE [dbo].[scores] CHECK CONSTRAINT [CK_scores_rank_scope]
GO
ALTER TABLE [dbo].[scores]  WITH CHECK ADD  CONSTRAINT [CK_scores_score_value] CHECK  (([score_value]>=(0)))
GO
ALTER TABLE [dbo].[scores] CHECK CONSTRAINT [CK_scores_score_value]
GO
ALTER TABLE [dbo].[skill_use_events]  WITH CHECK ADD  CONSTRAINT [CK_skill_use_events_charge_cost] CHECK  (([charge_cost]>=(0)))
GO
ALTER TABLE [dbo].[skill_use_events] CHECK CONSTRAINT [CK_skill_use_events_charge_cost]
GO
ALTER TABLE [dbo].[skill_use_events]  WITH CHECK ADD  CONSTRAINT [CK_skill_use_events_mana_cost_paid] CHECK  (([mana_cost_paid]>=(0)))
GO
ALTER TABLE [dbo].[skill_use_events] CHECK CONSTRAINT [CK_skill_use_events_mana_cost_paid]
GO
ALTER TABLE [dbo].[skill_use_events]  WITH CHECK ADD  CONSTRAINT [CK_skill_use_events_result_json] CHECK  (([result_json] IS NULL OR isjson([result_json])=(1)))
GO
ALTER TABLE [dbo].[skill_use_events] CHECK CONSTRAINT [CK_skill_use_events_result_json]
GO
ALTER TABLE [dbo].[skill_use_events]  WITH CHECK ADD  CONSTRAINT [CK_skill_use_events_round_no] CHECK  (([round_no]>=(1)))
GO
ALTER TABLE [dbo].[skill_use_events] CHECK CONSTRAINT [CK_skill_use_events_round_no]
GO
ALTER TABLE [dbo].[stage_core_words]  WITH CHECK ADD  CONSTRAINT [CK_stage_core_words_bonus_damage] CHECK  (([bonus_damage]>=(0)))
GO
ALTER TABLE [dbo].[stage_core_words] CHECK CONSTRAINT [CK_stage_core_words_bonus_damage]
GO
ALTER TABLE [dbo].[stage_core_words]  WITH CHECK ADD  CONSTRAINT [CK_stage_core_words_bonus_xp] CHECK  (([bonus_xp]>=(0)))
GO
ALTER TABLE [dbo].[stage_core_words] CHECK CONSTRAINT [CK_stage_core_words_bonus_xp]
GO
ALTER TABLE [dbo].[stage_core_words]  WITH CHECK ADD  CONSTRAINT [CK_stage_core_words_reveal_order] CHECK  (([reveal_order]>=(1)))
GO
ALTER TABLE [dbo].[stage_core_words] CHECK CONSTRAINT [CK_stage_core_words_reveal_order]
GO
ALTER TABLE [dbo].[stage_objectives]  WITH CHECK ADD  CONSTRAINT [CK_stage_objectives_metadata_json] CHECK  (([metadata_json] IS NULL OR isjson([metadata_json])=(1)))
GO
ALTER TABLE [dbo].[stage_objectives] CHECK CONSTRAINT [CK_stage_objectives_metadata_json]
GO
ALTER TABLE [dbo].[stage_objectives]  WITH CHECK ADD  CONSTRAINT [CK_stage_objectives_reward_coins] CHECK  (([reward_coins]>=(0)))
GO
ALTER TABLE [dbo].[stage_objectives] CHECK CONSTRAINT [CK_stage_objectives_reward_coins]
GO
ALTER TABLE [dbo].[stage_objectives]  WITH CHECK ADD  CONSTRAINT [CK_stage_objectives_reward_xp] CHECK  (([reward_xp]>=(0)))
GO
ALTER TABLE [dbo].[stage_objectives] CHECK CONSTRAINT [CK_stage_objectives_reward_xp]
GO
ALTER TABLE [dbo].[stage_objectives]  WITH CHECK ADD  CONSTRAINT [CK_stage_objectives_target_value] CHECK  (([target_value]>=(0)))
GO
ALTER TABLE [dbo].[stage_objectives] CHECK CONSTRAINT [CK_stage_objectives_target_value]
GO
ALTER TABLE [dbo].[stage_skills]  WITH CHECK ADD  CONSTRAINT [CK_stage_skills_initial_charges] CHECK  (([initial_charges]>=(0)))
GO
ALTER TABLE [dbo].[stage_skills] CHECK CONSTRAINT [CK_stage_skills_initial_charges]
GO
ALTER TABLE [dbo].[stage_skills]  WITH CHECK ADD  CONSTRAINT [CK_stage_skills_unlocked_at_round] CHECK  (([unlocked_at_round] IS NULL OR [unlocked_at_round]>=(1)))
GO
ALTER TABLE [dbo].[stage_skills] CHECK CONSTRAINT [CK_stage_skills_unlocked_at_round]
GO
ALTER TABLE [dbo].[stage_tile_rules]  WITH CHECK ADD  CONSTRAINT [CK_stage_tile_rules_intensity_value] CHECK  (([intensity_value]>=(0)))
GO
ALTER TABLE [dbo].[stage_tile_rules] CHECK CONSTRAINT [CK_stage_tile_rules_intensity_value]
GO
ALTER TABLE [dbo].[stage_tile_rules]  WITH CHECK ADD  CONSTRAINT [CK_stage_tile_rules_max_active_tiles] CHECK  (([max_active_tiles] IS NULL OR [max_active_tiles]>=(0)))
GO
ALTER TABLE [dbo].[stage_tile_rules] CHECK CONSTRAINT [CK_stage_tile_rules_max_active_tiles]
GO
ALTER TABLE [dbo].[stage_tile_rules]  WITH CHECK ADD  CONSTRAINT [CK_stage_tile_rules_metadata_json] CHECK  (([metadata_json] IS NULL OR isjson([metadata_json])=(1)))
GO
ALTER TABLE [dbo].[stage_tile_rules] CHECK CONSTRAINT [CK_stage_tile_rules_metadata_json]
GO
ALTER TABLE [dbo].[stage_tile_rules]  WITH CHECK ADD  CONSTRAINT [CK_stage_tile_rules_trigger_every_rounds] CHECK  (([trigger_every_rounds] IS NULL OR [trigger_every_rounds]>(0)))
GO
ALTER TABLE [dbo].[stage_tile_rules] CHECK CONSTRAINT [CK_stage_tile_rules_trigger_every_rounds]
GO
ALTER TABLE [dbo].[stages]  WITH CHECK ADD  CONSTRAINT [CK_stages_board_cols] CHECK  (([board_cols]>=(3)))
GO
ALTER TABLE [dbo].[stages] CHECK CONSTRAINT [CK_stages_board_cols]
GO
ALTER TABLE [dbo].[stages]  WITH CHECK ADD  CONSTRAINT [CK_stages_board_rows] CHECK  (([board_rows]>=(3)))
GO
ALTER TABLE [dbo].[stages] CHECK CONSTRAINT [CK_stages_board_rows]
GO
ALTER TABLE [dbo].[stages]  WITH CHECK ADD  CONSTRAINT [CK_stages_difficulty] CHECK  (([difficulty]=N'EXPERT' OR [difficulty]=N'HARD' OR [difficulty]=N'NORMAL' OR [difficulty]=N'EASY'))
GO
ALTER TABLE [dbo].[stages] CHECK CONSTRAINT [CK_stages_difficulty]
GO
ALTER TABLE [dbo].[stages]  WITH CHECK ADD  CONSTRAINT [CK_stages_status] CHECK  (([status]=N'ARCHIVED' OR [status]=N'HIDDEN' OR [status]=N'ACTIVE'))
GO
ALTER TABLE [dbo].[stages] CHECK CONSTRAINT [CK_stages_status]
GO
ALTER TABLE [dbo].[stages]  WITH CHECK ADD  CONSTRAINT [CK_stages_time_per_round_sec] CHECK  (([time_per_round_sec]>(0)))
GO
ALTER TABLE [dbo].[stages] CHECK CONSTRAINT [CK_stages_time_per_round_sec]
GO
ALTER TABLE [dbo].[stages]  WITH CHECK ADD  CONSTRAINT [CK_stages_turn_limit] CHECK  (([turn_limit]>(0)))
GO
ALTER TABLE [dbo].[stages] CHECK CONSTRAINT [CK_stages_turn_limit]
GO
ALTER TABLE [dbo].[tile_effect_types]  WITH CHECK ADD  CONSTRAINT [CK_tile_effect_types_default_duration_rounds] CHECK  (([default_duration_rounds]>=(0)))
GO
ALTER TABLE [dbo].[tile_effect_types] CHECK CONSTRAINT [CK_tile_effect_types_default_duration_rounds]
GO
ALTER TABLE [dbo].[tile_effect_types]  WITH CHECK ADD  CONSTRAINT [CK_tile_effect_types_metadata_json] CHECK  (([metadata_json] IS NULL OR isjson([metadata_json])=(1)))
GO
ALTER TABLE [dbo].[tile_effect_types] CHECK CONSTRAINT [CK_tile_effect_types_metadata_json]
GO
ALTER TABLE [dbo].[tile_status_events]  WITH CHECK ADD  CONSTRAINT [CK_tile_status_events_action_type] CHECK  (([action_type]=N'EXPIRE' OR [action_type]=N'TRIGGER' OR [action_type]=N'REMOVE' OR [action_type]=N'APPLY'))
GO
ALTER TABLE [dbo].[tile_status_events] CHECK CONSTRAINT [CK_tile_status_events_action_type]
GO
ALTER TABLE [dbo].[tile_status_events]  WITH CHECK ADD  CONSTRAINT [CK_tile_status_events_duration_rounds] CHECK  (([duration_rounds]>=(0)))
GO
ALTER TABLE [dbo].[tile_status_events] CHECK CONSTRAINT [CK_tile_status_events_duration_rounds]
GO
ALTER TABLE [dbo].[tile_status_events]  WITH CHECK ADD  CONSTRAINT [CK_tile_status_events_payload_json] CHECK  (([payload_json] IS NULL OR isjson([payload_json])=(1)))
GO
ALTER TABLE [dbo].[tile_status_events] CHECK CONSTRAINT [CK_tile_status_events_payload_json]
GO
ALTER TABLE [dbo].[tile_status_events]  WITH CHECK ADD  CONSTRAINT [CK_tile_status_events_round_no] CHECK  (([round_no]>=(1)))
GO
ALTER TABLE [dbo].[tile_status_events] CHECK CONSTRAINT [CK_tile_status_events_round_no]
GO
ALTER TABLE [dbo].[tile_status_events]  WITH CHECK ADD  CONSTRAINT [CK_tile_status_events_tile_col] CHECK  (([tile_col]>=(0)))
GO
ALTER TABLE [dbo].[tile_status_events] CHECK CONSTRAINT [CK_tile_status_events_tile_col]
GO
ALTER TABLE [dbo].[tile_status_events]  WITH CHECK ADD  CONSTRAINT [CK_tile_status_events_tile_row] CHECK  (([tile_row]>=(0)))
GO
ALTER TABLE [dbo].[tile_status_events] CHECK CONSTRAINT [CK_tile_status_events_tile_row]
GO
ALTER TABLE [dbo].[user_boss_records]  WITH CHECK ADD  CONSTRAINT [CK_user_boss_records_defeats_count] CHECK  (([defeats_count]>=(0)))
GO
ALTER TABLE [dbo].[user_boss_records] CHECK CONSTRAINT [CK_user_boss_records_defeats_count]
GO
ALTER TABLE [dbo].[user_boss_records]  WITH CHECK ADD  CONSTRAINT [CK_user_boss_records_encounters_count] CHECK  (([encounters_count]>=(0)))
GO
ALTER TABLE [dbo].[user_boss_records] CHECK CONSTRAINT [CK_user_boss_records_encounters_count]
GO
ALTER TABLE [dbo].[user_boss_records]  WITH CHECK ADD  CONSTRAINT [CK_user_boss_records_fastest_clear_time_sec] CHECK  (([fastest_clear_time_sec] IS NULL OR [fastest_clear_time_sec]>=(0)))
GO
ALTER TABLE [dbo].[user_boss_records] CHECK CONSTRAINT [CK_user_boss_records_fastest_clear_time_sec]
GO
ALTER TABLE [dbo].[user_boss_records]  WITH CHECK ADD  CONSTRAINT [CK_user_boss_records_total_damage_dealt] CHECK  (([total_damage_dealt]>=(0)))
GO
ALTER TABLE [dbo].[user_boss_records] CHECK CONSTRAINT [CK_user_boss_records_total_damage_dealt]
GO
ALTER TABLE [dbo].[user_daily_challenge_tasks]  WITH CHECK ADD  CONSTRAINT [CK_user_daily_challenge_tasks_progress_value] CHECK  (([progress_value]>=(0)))
GO
ALTER TABLE [dbo].[user_daily_challenge_tasks] CHECK CONSTRAINT [CK_user_daily_challenge_tasks_progress_value]
GO
ALTER TABLE [dbo].[user_daily_challenges]  WITH CHECK ADD  CONSTRAINT [CK_user_daily_challenges_progress_value] CHECK  (([progress_value]>=(0)))
GO
ALTER TABLE [dbo].[user_daily_challenges] CHECK CONSTRAINT [CK_user_daily_challenges_progress_value]
GO
ALTER TABLE [dbo].[user_daily_challenges]  WITH CHECK ADD  CONSTRAINT [CK_user_daily_challenges_total_reward_coins] CHECK  (([total_reward_coins]>=(0)))
GO
ALTER TABLE [dbo].[user_daily_challenges] CHECK CONSTRAINT [CK_user_daily_challenges_total_reward_coins]
GO
ALTER TABLE [dbo].[user_daily_challenges]  WITH CHECK ADD  CONSTRAINT [CK_user_daily_challenges_total_reward_xp] CHECK  (([total_reward_xp]>=(0)))
GO
ALTER TABLE [dbo].[user_daily_challenges] CHECK CONSTRAINT [CK_user_daily_challenges_total_reward_xp]
GO
ALTER TABLE [dbo].[user_game_stats]  WITH CHECK ADD  CONSTRAINT [CK_user_game_stats_best_score] CHECK  (([best_score]>=(0)))
GO
ALTER TABLE [dbo].[user_game_stats] CHECK CONSTRAINT [CK_user_game_stats_best_score]
GO
ALTER TABLE [dbo].[user_game_stats]  WITH CHECK ADD  CONSTRAINT [CK_user_game_stats_total_losses] CHECK  (([total_losses]>=(0)))
GO
ALTER TABLE [dbo].[user_game_stats] CHECK CONSTRAINT [CK_user_game_stats_total_losses]
GO
ALTER TABLE [dbo].[user_game_stats]  WITH CHECK ADD  CONSTRAINT [CK_user_game_stats_total_play_time_sec] CHECK  (([total_play_time_sec]>=(0)))
GO
ALTER TABLE [dbo].[user_game_stats] CHECK CONSTRAINT [CK_user_game_stats_total_play_time_sec]
GO
ALTER TABLE [dbo].[user_game_stats]  WITH CHECK ADD  CONSTRAINT [CK_user_game_stats_total_score] CHECK  (([total_score]>=(0)))
GO
ALTER TABLE [dbo].[user_game_stats] CHECK CONSTRAINT [CK_user_game_stats_total_score]
GO
ALTER TABLE [dbo].[user_game_stats]  WITH CHECK ADD  CONSTRAINT [CK_user_game_stats_total_sessions] CHECK  (([total_sessions]>=(0)))
GO
ALTER TABLE [dbo].[user_game_stats] CHECK CONSTRAINT [CK_user_game_stats_total_sessions]
GO
ALTER TABLE [dbo].[user_game_stats]  WITH CHECK ADD  CONSTRAINT [CK_user_game_stats_total_wins] CHECK  (([total_wins]>=(0)))
GO
ALTER TABLE [dbo].[user_game_stats] CHECK CONSTRAINT [CK_user_game_stats_total_wins]
GO
ALTER TABLE [dbo].[user_loadouts]  WITH CHECK ADD  CONSTRAINT [CK_user_loadouts_avatar] CHECK  (([selected_avatar_key]=N'avatar-c' OR [selected_avatar_key]=N'avatar-b' OR [selected_avatar_key]=N'avatar-a'))
GO
ALTER TABLE [dbo].[user_loadouts] CHECK CONSTRAINT [CK_user_loadouts_avatar]
GO
ALTER TABLE [dbo].[user_loadouts]  WITH CHECK ADD  CONSTRAINT [CK_user_loadouts_unit] CHECK  (([selected_unit_code]=N'ARCHER' OR [selected_unit_code]=N'LANCER' OR [selected_unit_code]=N'WARRIOR'))
GO
ALTER TABLE [dbo].[user_loadouts] CHECK CONSTRAINT [CK_user_loadouts_unit]
GO
ALTER TABLE [dbo].[user_settings]  WITH CHECK ADD  CONSTRAINT [CK_user_settings_theme] CHECK  (([theme]=N'system' OR [theme]=N'dark' OR [theme]=N'light'))
GO
ALTER TABLE [dbo].[user_settings] CHECK CONSTRAINT [CK_user_settings_theme]
GO
ALTER TABLE [dbo].[user_stage_progress]  WITH CHECK ADD  CONSTRAINT [CK_user_stage_progress_best_clear_time_sec] CHECK  (([best_clear_time_sec] IS NULL OR [best_clear_time_sec]>=(0)))
GO
ALTER TABLE [dbo].[user_stage_progress] CHECK CONSTRAINT [CK_user_stage_progress_best_clear_time_sec]
GO
ALTER TABLE [dbo].[user_stage_progress]  WITH CHECK ADD  CONSTRAINT [CK_user_stage_progress_best_score] CHECK  (([best_score]>=(0)))
GO
ALTER TABLE [dbo].[user_stage_progress] CHECK CONSTRAINT [CK_user_stage_progress_best_score]
GO
ALTER TABLE [dbo].[user_stage_progress]  WITH CHECK ADD  CONSTRAINT [CK_user_stage_progress_clear_count] CHECK  (([clear_count]>=(0)))
GO
ALTER TABLE [dbo].[user_stage_progress] CHECK CONSTRAINT [CK_user_stage_progress_clear_count]
GO
ALTER TABLE [dbo].[user_stage_progress]  WITH CHECK ADD  CONSTRAINT [CK_user_stage_progress_fail_count] CHECK  (([fail_count]>=(0)))
GO
ALTER TABLE [dbo].[user_stage_progress] CHECK CONSTRAINT [CK_user_stage_progress_fail_count]
GO
ALTER TABLE [dbo].[user_stage_progress]  WITH CHECK ADD  CONSTRAINT [CK_user_stage_progress_highest_combo] CHECK  (([highest_combo]>=(0)))
GO
ALTER TABLE [dbo].[user_stage_progress] CHECK CONSTRAINT [CK_user_stage_progress_highest_combo]
GO
ALTER TABLE [dbo].[user_stage_progress]  WITH CHECK ADD  CONSTRAINT [CK_user_stage_progress_last_result] CHECK  (([last_result] IS NULL OR ([last_result]=N'LOST' OR [last_result]=N'WON')))
GO
ALTER TABLE [dbo].[user_stage_progress] CHECK CONSTRAINT [CK_user_stage_progress_last_result]
GO
ALTER TABLE [dbo].[user_stage_progress]  WITH CHECK ADD  CONSTRAINT [CK_user_stage_progress_stars_earned] CHECK  (([stars_earned]>=(0) AND [stars_earned]<=(3)))
GO
ALTER TABLE [dbo].[user_stage_progress] CHECK CONSTRAINT [CK_user_stage_progress_stars_earned]
GO
ALTER TABLE [dbo].[user_stage_progress]  WITH CHECK ADD  CONSTRAINT [CK_user_stage_progress_total_core_words_guessed] CHECK  (([total_core_words_guessed]>=(0)))
GO
ALTER TABLE [dbo].[user_stage_progress] CHECK CONSTRAINT [CK_user_stage_progress_total_core_words_guessed]
GO
ALTER TABLE [dbo].[user_stage_progress]  WITH CHECK ADD  CONSTRAINT [CK_user_stage_progress_total_words_found] CHECK  (([total_words_found]>=(0)))
GO
ALTER TABLE [dbo].[user_stage_progress] CHECK CONSTRAINT [CK_user_stage_progress_total_words_found]
GO
ALTER TABLE [dbo].[user_word_mastery]  WITH CHECK ADD  CONSTRAINT [CK_user_word_mastery_mastery_state] CHECK  (([mastery_state]=N'MASTERED' OR [mastery_state]=N'REVIEWED_CORRECT' OR [mastery_state]=N'GUESSED' OR [mastery_state]=N'FOUND' OR [mastery_state]=N'SEEN' OR [mastery_state]=N'UNSEEN'))
GO
ALTER TABLE [dbo].[user_word_mastery] CHECK CONSTRAINT [CK_user_word_mastery_mastery_state]
GO
ALTER TABLE [dbo].[user_word_mastery]  WITH CHECK ADD  CONSTRAINT [CK_user_word_mastery_times_answered_correct] CHECK  (([times_answered_correct]>=(0)))
GO
ALTER TABLE [dbo].[user_word_mastery] CHECK CONSTRAINT [CK_user_word_mastery_times_answered_correct]
GO
ALTER TABLE [dbo].[user_word_mastery]  WITH CHECK ADD  CONSTRAINT [CK_user_word_mastery_times_found] CHECK  (([times_found]>=(0)))
GO
ALTER TABLE [dbo].[user_word_mastery] CHECK CONSTRAINT [CK_user_word_mastery_times_found]
GO
ALTER TABLE [dbo].[user_word_mastery]  WITH CHECK ADD  CONSTRAINT [CK_user_word_mastery_times_guessed] CHECK  (([times_guessed]>=(0)))
GO
ALTER TABLE [dbo].[user_word_mastery] CHECK CONSTRAINT [CK_user_word_mastery_times_guessed]
GO
ALTER TABLE [dbo].[user_word_mastery]  WITH CHECK ADD  CONSTRAINT [CK_user_word_mastery_times_reviewed] CHECK  (([times_reviewed]>=(0)))
GO
ALTER TABLE [dbo].[user_word_mastery] CHECK CONSTRAINT [CK_user_word_mastery_times_reviewed]
GO
ALTER TABLE [dbo].[user_word_mastery]  WITH CHECK ADD  CONSTRAINT [CK_user_word_mastery_times_seen] CHECK  (([times_seen]>=(0)))
GO
ALTER TABLE [dbo].[user_word_mastery] CHECK CONSTRAINT [CK_user_word_mastery_times_seen]
GO
ALTER TABLE [dbo].[user_word_mastery]  WITH CHECK ADD  CONSTRAINT [CK_user_word_mastery_weakness_score] CHECK  (([weakness_score]>=(0)))
GO
ALTER TABLE [dbo].[user_word_mastery] CHECK CONSTRAINT [CK_user_word_mastery_weakness_score]
GO
ALTER TABLE [dbo].[users]  WITH CHECK ADD  CONSTRAINT [CK_users_coins] CHECK  (([coins]>=(0)))
GO
ALTER TABLE [dbo].[users] CHECK CONSTRAINT [CK_users_coins]
GO
ALTER TABLE [dbo].[users]  WITH CHECK ADD  CONSTRAINT [CK_users_level_current] CHECK  (([level_current]>=(1)))
GO
ALTER TABLE [dbo].[users] CHECK CONSTRAINT [CK_users_level_current]
GO
ALTER TABLE [dbo].[users]  WITH CHECK ADD  CONSTRAINT [CK_users_status] CHECK  (([status]=N'PENDING_VERIFICATION' OR [status]=N'BANNED' OR [status]=N'INACTIVE' OR [status]=N'ACTIVE'))
GO
ALTER TABLE [dbo].[users] CHECK CONSTRAINT [CK_users_status]
GO
ALTER TABLE [dbo].[users]  WITH CHECK ADD  CONSTRAINT [CK_users_streak_days] CHECK  (([streak_days]>=(0)))
GO
ALTER TABLE [dbo].[users] CHECK CONSTRAINT [CK_users_streak_days]
GO
ALTER TABLE [dbo].[users]  WITH CHECK ADD  CONSTRAINT [CK_users_xp_total] CHECK  (([xp_total]>=(0)))
GO
ALTER TABLE [dbo].[users] CHECK CONSTRAINT [CK_users_xp_total]
GO
ALTER TABLE [dbo].[vocabulary_sets]  WITH CHECK ADD  CONSTRAINT [CK_vocabulary_sets_difficulty] CHECK  (([difficulty]=N'EXPERT' OR [difficulty]=N'HARD' OR [difficulty]=N'NORMAL' OR [difficulty]=N'EASY'))
GO
ALTER TABLE [dbo].[vocabulary_sets] CHECK CONSTRAINT [CK_vocabulary_sets_difficulty]
GO
ALTER TABLE [dbo].[vocabulary_sets]  WITH CHECK ADD  CONSTRAINT [CK_vocabulary_sets_total_words] CHECK  (([total_words]>=(0)))
GO
ALTER TABLE [dbo].[vocabulary_sets] CHECK CONSTRAINT [CK_vocabulary_sets_total_words]
GO
ALTER TABLE [dbo].[vocabulary_words]  WITH CHECK ADD  CONSTRAINT [CK_vocabulary_words_difficulty_weight] CHECK  (([difficulty_weight]>=(1)))
GO
ALTER TABLE [dbo].[vocabulary_words] CHECK CONSTRAINT [CK_vocabulary_words_difficulty_weight]
GO
ALTER TABLE [dbo].[vocabulary_words]  WITH CHECK ADD  CONSTRAINT [CK_vocabulary_words_frequency_rank] CHECK  (([frequency_rank] IS NULL OR [frequency_rank]>=(1)))
GO
ALTER TABLE [dbo].[vocabulary_words] CHECK CONSTRAINT [CK_vocabulary_words_frequency_rank]
GO
ALTER TABLE [dbo].[word_submit_events]  WITH CHECK ADD  CONSTRAINT [CK_word_submit_events_base_score] CHECK  (([base_score]>=(0)))
GO
ALTER TABLE [dbo].[word_submit_events] CHECK CONSTRAINT [CK_word_submit_events_base_score]
GO
ALTER TABLE [dbo].[word_submit_events]  WITH CHECK ADD  CONSTRAINT [CK_word_submit_events_clue_points] CHECK  (([clue_points]>=(0)))
GO
ALTER TABLE [dbo].[word_submit_events] CHECK CONSTRAINT [CK_word_submit_events_clue_points]
GO
ALTER TABLE [dbo].[word_submit_events]  WITH CHECK ADD  CONSTRAINT [CK_word_submit_events_combo_after] CHECK  (([combo_after]>=(0)))
GO
ALTER TABLE [dbo].[word_submit_events] CHECK CONSTRAINT [CK_word_submit_events_combo_after]
GO
ALTER TABLE [dbo].[word_submit_events]  WITH CHECK ADD  CONSTRAINT [CK_word_submit_events_damage_value] CHECK  (([damage_value]>=(0)))
GO
ALTER TABLE [dbo].[word_submit_events] CHECK CONSTRAINT [CK_word_submit_events_damage_value]
GO
ALTER TABLE [dbo].[word_submit_events]  WITH CHECK ADD  CONSTRAINT [CK_word_submit_events_length_value] CHECK  (([length_value]>=(1)))
GO
ALTER TABLE [dbo].[word_submit_events] CHECK CONSTRAINT [CK_word_submit_events_length_value]
GO
ALTER TABLE [dbo].[word_submit_events]  WITH CHECK ADD  CONSTRAINT [CK_word_submit_events_path_json] CHECK  ((isjson([path_json])=(1)))
GO
ALTER TABLE [dbo].[word_submit_events] CHECK CONSTRAINT [CK_word_submit_events_path_json]
GO
ALTER TABLE [dbo].[word_submit_events]  WITH CHECK ADD  CONSTRAINT [CK_word_submit_events_round_no] CHECK  (([round_no]>=(1)))
GO
ALTER TABLE [dbo].[word_submit_events] CHECK CONSTRAINT [CK_word_submit_events_round_no]
GO
ALTER TABLE [dbo].[word_submit_events]  WITH CHECK ADD  CONSTRAINT [CK_word_submit_events_word_type] CHECK  (([word_type]=N'INVALID' OR [word_type]=N'REVIEW' OR [word_type]=N'CORE' OR [word_type]=N'TOPIC' OR [word_type]=N'NORMAL'))
GO
ALTER TABLE [dbo].[word_submit_events] CHECK CONSTRAINT [CK_word_submit_events_word_type]
GO
USE [master]
GO
ALTER DATABASE [GamifiedLearningPlatform] SET  READ_WRITE 
GO
