# Lex Raid — Database Migration & SQL Evidence (`GamifiedLearningPlatform_P6_Test`)

## 1. Safety Boundary Verification
- **Database kiểm thử duy nhất:** `GamifiedLearningPlatform_P6_Test`
- **Database gốc `GamifiedLearningPlatform`:** Đã kiểm tra trực tiếp bằng truy vấn read-only:
  ```sql
  SELECT DB_NAME() AS original_db, OBJECT_ID('dbo.revoked_jwt_tokens','U') AS revoked_table_should_be_null;
  -- Ket qua quan sat duoc: original_db = 'GamifiedLearningPlatform', revoked_table_should_be_null = NULL
  ```

---

## 2. P3 Security Migration Verification (`UP -> ROLLBACK -> UP` trên `GamifiedLearningPlatform_P6_Test`)
- `docs/sql/P3_SECURITY_MIGRATION_UP.sql`: Tạo bảng `dbo.revoked_jwt_tokens` (`jti VARCHAR(64) PK`, `user_id BIGINT FK`, `expires_at DATETIME2`, `revoked_at DATETIME2`, `reason VARCHAR(32) CHECK IN ('LOGOUT','BANNED','REVOKED')`) + 2 non-clustered indexes (`IX_revoked_jwt_tokens_user_exp`, `IX_revoked_jwt_tokens_expires`).
- Thực thi thực tế qua `sqlcmd -S localhost -E -d GamifiedLearningPlatform_P6_Test`:
  1. `UP`: `OBJECT_ID('dbo.revoked_jwt_tokens','U')` = `1120723045`.
  2. `ROLLBACK`: `OBJECT_ID('dbo.revoked_jwt_tokens','U')` = `NULL`.
  3. `UP`: Đầy đủ 5 cột `jti`, `user_id`, `expires_at`, `revoked_at`, `reason` (`IS_NULLABLE = NO`).

---

## 3. Runtime SQL Persistence Evidence (Từ Chrome E2E `run_p3_browser_qa.ps1`)
Truy vấn trực tiếp trên `GamifiedLearningPlatform_P6_Test` sau phiên chạy E2E:

1. **Accounts (`dbo.users`):**
   - `user_id = 78` (`ACTIVE`, user test chính thực hiện logout + re-login + volcard + quiz + Stage 6 Practice).
   - `user_id = 79` (`BANNED`, bị từ chối login `403` & token cũ `403 ACCOUNT_INACTIVE`).
2. **Revoked JWT (`dbo.revoked_jwt_tokens`):**
   - `user_id = 78`, `reason = 'LOGOUT'`, `revoked_rows = 1` (tồn tại bền vững qua Boot restart PID `22104 -> 31096`).
3. **Quiz Completion (`dbo.game_sessions`):**
   - `game_session_id = 230`, `status = 'COMPLETED'`, `score_total = 30`, `xp_earned = 15`, `coins_earned = 6`.
4. **Stage 6 Practice Raid Session (`dbo.raid_sessions`):**
   - `raid_session_id = 203`, `stage_id = 6` (`Lab Abyss`), `play_mode = 'PRACTICE'`, `hero_code = 'warrior'`, `mana_value = 2`, `boss_hp_remaining = 21`, `boss_shield_remaining = 0`, `clue_progress_json = '[]'`.
5. **Skill Cast Audit (`dbo.skill_cast_events`):**
   - `skill_cast_event_id = 17`: `skill_code = 'heavy_slash'`, `mana_cost = 2`, `damage_dealt = 17`, `heal_value = 0`, `action_id = 'skill-1796383376175-itsip'`.
   - `skill_cast_event_id = 18`: `skill_code = 'sacred_recovery'`, `mana_cost = 2`, `damage_dealt = 0`, `heal_value = 0` (full HP), `action_id = 'skill-1796383377139-pewl8'`.
6. **Core Word Guess Audit (`dbo.core_word_guess_events`):**
   - Verified trong lần chạy kiểm thử trước (`raid_session_id = 201`: `core_word_guess_event_id = 9`, `guessed_word = 'ID'`, `is_correct = 0`, `penalty_value = 5`, `reward_damage = 0`) và được xác nhận lại ở lần chạy cuối (`BUG-007-WRONG-CORE`: `coreGuessValue="0"`, `bossShieldAfterPenalty=5`) cũng như `P3RpgIntegrationTest`.
