-- script_GPL_v2.sql DDL Part 1/2 AT 2d65b2158a99444b2437f03f21aa45e542423dcd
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
