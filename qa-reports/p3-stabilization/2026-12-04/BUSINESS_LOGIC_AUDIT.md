# Lex Raid — Business Logic Verification Post-P3 (2026-12-04)

## 1. Tính đúng đắn của các nghiệp vụ đã sửa trong P3

1. **Token Lifecycle & Account Access Control (`BUG-003`, `BUG-004`):**
   - Mỗi JWT chứa claim `jti` duy nhất (`UUID.randomUUID()`).
   - Khi người dùng bấm đăng xuất (`POST /api/v1/auth/logout`), `api.js` đính kèm `Authorization: Bearer <token>`, `AuthServiceImpl` persist `jti` vào `dbo.revoked_jwt_tokens`. Bất kỳ request kế tiếp nào mang token đó đều bị `JwtAuthenticationFilter` từ chối `401 Unauthorized`, kể cả sau khi khởi động lại toàn bộ tiến trình Spring Boot.
   - Tài khoản có `status` khác `ACTIVE` (`BANNED`, `INACTIVE`, `PENDING_VERIFICATION`) không thể đăng nhập (`403 Forbidden`, không phát hành JWT) và token đang giữ từ trước sẽ lập tức bị chặn (`403`, `errorCode: ACCOUNT_INACTIVE`) trong lần gọi API kế tiếp.

2. **Lex Raid Stage Selection, Practice Mode & Progression Integrity (`BUG-002`):**
   - Campaign Mode bảo toàn khóa tiến trình: khi truy cập URL `/app/minigame?stageId=6` mà chưa mở Stage 6 trong `user_stage_progress`, hệ thống chặn hợp lý về `highestUnlocked` được tính động từ DB/Progression (bỏ hardcode `[5,4,3,2,1]`), hiển thị cảnh báo kèm link một click sang `Practice Mode Stage 6`.
   - Practice Mode (`/app/minigame?stageId=6&mode=practice`) giữ nguyên query string qua `ViewController`, đồng bộ `state.playMode = 'practice'`, tải `Lab Abyss` từ backend và mở `raid_sessions` (`play_mode = 'PRACTICE'`). Practice chiến thắng tiếp tục không làm tăng Campaign `clear_count` (xác nhận ở `P61SqlServerIntegrationTest`).

3. **Server-Authoritative Skill Bar Combat (`BUG-001`):**
   - Client (`minigame.js`) không còn tự động khóa Skill Bar hay tự cộng/trừ máu boss độc lập trong chế độ Backend; thay vào đó gọi `POST /api/v1/lex-raid/sessions/{id}/cast-skill` trước khi cập nhật HP, Shield, MP, Cooldowns, Wave & VFX.
   - `LexRaidServiceImpl.castSkill()` kiểm tra ownership (`SecurityPrincipalUtils` + `userId`), hero ownership, learned level, active loadout / shared elemental spellbook (`fire_blade`, `frost_seal`, `thunder_strike`, `sacred_recovery`), mana cost, cooldowns, `MAX_ZERO_MANA_CASTS_PER_TURN = 2`, idempotency theo `actionId`, và lưu `dbo.skill_cast_events`.
   - Sửa lỗi gọi nhầm `finishGame(true)` (ReferenceError) sang `triggerBossDeathAndVictory()` khi skill kết liễu boss cuối, và sửa lỗi `isSubmitting` khóa nút vĩnh viễn sau `bossTurn()`.

4. **Core Word Guess & Objective Accounting (`BUG-007`):**
   - `state.coreGuess` và tiến độ `CORE_GUESS_COUNT` (`0/1` → `1/1`) chỉ tăng khi `backendResult.accepted === true` (hoặc khớp `target` ở Demo mode).
   - Khi đoán sai, backend áp dụng phạt khiên (`+5 shield`, lưu `dbo.core_word_guess_events` với `is_correct = 0`), client cập nhật `bossShield`, xóa đường chọn lỗi, giữ objective `0/1` chưa hoàn thành và cho boss phản công trung thực.

5. **Quiz Error Recovery & Memory Mechanics (`BUG-005`, `BUG-006`):**
   - Lỗi khởi tạo Quiz (`HTTP 500`, offline, `401/403`) không còn làm treo cờ `startingBusy`; người dùng thử lại được ngay không mất trang và phiên kế tiếp vẫn lưu điểm + `+15 XP/+6 Xu` xuống SQL Server.
   - Memory Game đồng bộ bộ đếm lượt, cặp ghép `x/6`, đồng hồ `MM:SS`, trạng thái `Đang chờ / Đang chơi / Hoàn thành` và nút `CHƠI LẠI` hủy `setTimeout`/`setInterval` cũ tránh race condition khi reset giữa ván.

---

## 2. Giới hạn nghiệp vụ còn lại (P2 Backlog giữ nguyên)
- `Memory`, `Speed Math`, `Code Puzzle` là mini-game luyện phản xạ client-side chưa đồng bộ phiên chơi / thưởng XP xuống SQL Server.
- `dbo.reward_transactions` chưa ghi nhận giao dịch lịch sử cho lượt hoàn thành Quiz (`BUG-013`).
- `GamifiedLearningPlatform_P6_Test` vẫn giữ seed 14 stage test `STAGE_TEST_07..20` ở trạng thái `ACTIVE` (`BUG-008`).
