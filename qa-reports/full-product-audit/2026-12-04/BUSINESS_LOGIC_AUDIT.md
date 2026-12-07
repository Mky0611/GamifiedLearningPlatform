# Lex Raid — Business Logic & Lifecycle Audit Report (2026-12-04)

> Thực hiện đối chiếu 3 lớp: Frontend JS → Spring Boot Service/Controller → SQL Server `GamifiedLearningPlatform_P6_Test`.

---

## 1. Learning Lifecycle Audit: `Learn → Practice → Evaluate → Record Progress → Reward → Continue`

| Giai đoạn | Module | Đánh giá nghiệp vụ | Bằng chứng thực nghiệm |
|---|---|---|---|
| **1. Learn (Học từ)** | **Volcard** (`/app/volcard`) | **Đạt cơ bản** — 9 topics, 17 sets, 2,098 từ vựng. Hỗ trợ tìm kiếm, phân trang, lọc CEFR, lật thẻ 3D + phím tắt `Space`/`Arrow`. | Nhưng trong data thật của `P6_Test` còn topic `Japanese Basic Vocabulary` lạc ngữ cảnh nền tảng học tiếng Anh/IT, và nhiều từ ở Lesson 1 mang nhãn `CEFR: Chưa gán`. |
| **2. Evaluate (Kiểm tra ghi nhớ)** | **Volcard SQL Recall** & **Quiz** (`/app/quiz`) | **Đúng authority SQL Server khi đã đăng nhập** — Volcard Recall gọi `/api/v1/mastery/recall-challenge` & `/recall` cập nhật `REVIEWED_CORRECT`; Quiz chấm 5/5 câu trên `QuizServiceImpl` (`doubleSubmitReqs=1`). | **Lỗ hổng:** DB `GamifiedLearningPlatform_P6_Test` chỉ có **đúng 1 bộ Quiz (`Quiz Starter Pack`, 5 câu)** với mô tả test `"Basic quiz questions for testing."`; người dùng không có bộ quiz theo chuyên đề (Tech/IELTS/Business). Khi API `/quiz/sessions/start` lỗi HTTP 500, UI **kẹt cứng nút `"ĐANG KHỞI TẠO..."`** (`error_quiz_500.png`) không bấm lại được. |
| **3. Record Progress & Reward** | **Account / SQL DB** | **Đồng bộ XP/Coins/Loadout** — `user_id=51` nhận `+15 XP`, `+6 Coins` trên SQL Server (`dbo.users`, `dbo.game_sessions #206`, `dbo.quiz_attempts = 5`), hiển thị RPG XP Toast & cập nhật navbar (`Lv 1 · 15 XP`), lưu `user_loadouts (archer, avatar-b)` bền vững sau reload & re-login. | **Thiếu hụt:** `dbo.reward_transactions` có **`0` dòng** cho `user_id=51` dù vừa nhận `+15 XP / +6 Xu` từ Quiz; hệ thống không ghi ledger giao dịch thưởng và chưa có trang xem lịch sử XP/Xu. |
| **4. Continue / Retention** | **Home / Account / Mini-games** | **Chưa khép kín hoàn chỉnh** — Người học mới biết XP tổng & Level hiện tại, nhưng chưa thấy lộ trình gợi ý "Bước tiếp theo", chưa có Daily Challenge/Streak quest hoạt động thực tế (dù bảng `daily_challenges`, `achievements`, `leaderboard_snapshots` đã có trong schema DB). | 3 mini-game phụ (`Memory`, `Speed Math`, `Code Puzzle`) hoàn toàn **rời rạc offline JS**, không cấp XP, không lưu lịch sử vào `game_sessions`. |

---

## 2. Game Lifecycle Audit: `Ready → Playing → Win/Lose/Timeout → Result → Reward → Progression`

| Game Module | Vòng đời thực tế quan sát được | Sai lệch / Lỗ hổng nghiệp vụ |
|---|---|---|
| **Lex Raid** (`/app/minigame`) | **Vận hành được vòng lặp cốt lõi ở Stage 1** — Start session backend (`raid_sessions`), chọn tile, tấn công từ, đoán Core Word `COMPILE` chuyển Wave 1/3 → Wave 2/3 (`score=190`, `bossHp=120`, `nextCore=NETWORK`), kết thúc trận ghi `COMPLETED/LOST` vào `game_sessions` & `raid_sessions`. | 1. **UI tự khóa toàn bộ Skill Bar (`BACKEND_LOCKED`)** ở `minigame.js:2076-2080`, vô hiệu hóa 4 kỹ năng + 4 phép nguyên tố dù `POST /api/v1/lex-raid/sessions/{id}/cast-skill` đã có trên server (`LexRaidController.java:94`).<br>2. **`ViewController` cắt mất query string** (`?stageId=6`, `?mode=practice`, `?renderer=canvas`, `?qa=1`) khi 302 redirect sang `/ui/src/pages/minigame.html`, **cộng thêm** `minigame.js:2418` hardcode danh sách `[5,4,3,2,1]`, làm Stage 6 (`STAGE_SCI_01`) và chế độ Practice từ link đều rớt về Stage 1 Campaign (`Compiler Gate`).<br>3. **Objective đếm sai ở Core Word:** Khi đoán sai core word (`minigame_after_word_attack.png` → `"Đoán sai core word, boss phản công."`), bảng Objectives bên phải vẫn bật tích xanh `Đoán đúng core word để kết liễu boss (1/1)` và màn hình kết thúc thưởng `1 sao`.<br>4. **`toStageCardDto` random đè Boss (`LexRaidServiceImpl.java:1485-1488`)** làm boss trên Home card/stage list có thể lệch boss thiết kế gốc.<br>5. **`finishBattle()`** (`minigame.js:1628-1635`) thiếu `SEC-003` epoch check và không gọi `showXpRewardToast`. |
| **Memory** (`/app/memory`) | **Broken** — Board 12 thẻ lật được cặp, tăng `Số lượt lật`. | **Vỡ hợp đồng DOM (`games-lite.js:549-606` vs `memory.html`):** Bấm `CHƠI LẠI` (`#memoryResetBtn`) không làm mới game; `Thời gian` kẹt `00:00`; `Trạng thái` kẹt `Đang chờ`; `matches` không bind đúng; tab nav đánh dấu nhầm `Quiz`; không lưu điểm/XP. |
| **Speed Math** (`/app/speed-math`) | **Demo Frontend 45 giây** — Đồng hồ đếm lùi, trả lời đúng `+15`, combo streak tăng. | `Number("") === 0` (`games-lite.js:659`) cho phép bấm Enter rỗng vẫn tính đúng `15 điểm` mọi câu phép trừ có hiệu `0` (`a - a = 0`); hết giờ phải F5 mới chơi lại; nav đánh dấu nhầm `Quiz`; không cấp XP/SQL. |
| **Code Puzzle** (`/app/code-puzzle`) | **Demo Frontend vòng lặp** — Đáp án hiện giải thích, cộng `+25 điểm`. | Chỉ có **3 câu hardcoded**, giải xong câu 3 tự xoay lại `1/3` vô hạn (không có trạng thái Win/Finish); nav đánh dấu nhầm `Quiz`; không cấp XP/SQL. |

---

## 3. Business Logic Gap Analysis (Phân loại theo chuẩn sản phẩm)

| Nghiệp vụ | Đang có | Đúng? | Bằng chứng | Còn thiếu & Phân loại |
|---|---|---|---|---|
| **Đăng ký / Đăng nhập / Profile JWT** | Register, Login, `/auth/me`, lưu loadout & stats SQL | **Một phần** | `users.id=51`, `user_loadouts` khớp SQL `P6_Test`; `SEC-403` PASS | **Required by spec:** Chặn login/token khi `status = 'BANNED'` (`SEC-005`) và thu hồi JWT khi `/logout` (`SEC-001`). |
| **Học & Ôn tập Từ vựng (Volcard)** | 9 topics, 17 sets, 2,098 từ, CEFR filter, Search, TTS, SQL Recall + Toast | **Đúng** | `volcard_recall_xp_toast.png`, `MASTER_HANDOVER` P2 | **Required for completeness:** Dọn topic `Japanese` khỏi app tiếng Anh hoặc tách ngôn ngữ; gán CEFR đầy đủ thay vì `Chưa gán`; ghi nhận `Reviewed` ngay cả từ quiz/raid. |
| **Trắc nghiệm (Quiz)** | 1 set (5 câu), chống double submit, chấm điểm + `+XP/+Coins` SQL + Toast | **Đúng** (cơ chế), **Thiếu** (nội dung & error retry) | `quiz_completed_xp_toast_1366.png`, `error_quiz_500.png` | **Required for completeness:** Thêm nhiều Quiz Sets theo từng topic; sửa nút kẹt `"ĐANG KHỞI TẠO..."` khi HTTP 500. |
| **Chiến đấu Từ vựng (Lex Raid Combat)** | Stage 1 Wave 1→2, Global/Topic word check, Boss HP/Rage, Finish SQL | **Chưa đúng đủ** | `minigame_backend_combat_1366.png`, `followup_verify.json` | **Required by spec:** Mở khóa Skill Bar kết nối `/cast-skill`; giữ query string trên `ViewController`; sửa bug objective đoán sai core word; dọn 14 `STAGE_TEST_*` khỏi `dbo.stages` và đưa đủ Stage 1–6 lên Chapter Map. |
| **Mini-games (Memory/Math/Code)** | UI 3 game trên 3 route riêng | **Sai/Thiếu** | `memory_1366.png`, `games-lite.js:549-775` | **Required by spec:** Sửa hoàn chỉnh `Memory` (Reset/Timer/State/Matches) & sửa nav active. **Should-have / Completeness:** Gắn kết thúc màn + đồng bộ điểm/XP hoặc gắn mác rõ "Luyện tập giải trí (không tính EXP)". |
| **Hệ thống Thưởng, Ledger & Giữ chân** | `xp_total`, `level_current`, `coins`, `Skill Points`, Hero/Skill unlock | **Một phần** | `dbo.reward_transactions` trống khi ăn Quiz XP; các bảng `daily_challenges`/`achievements` mới ở schema | **Required for completeness:** Ghi `reward_transactions` ở mọi nguồn cấp XP/Xu (Quiz/Raid/Mastery); ẩn/cập nhật đúng nhãn `"Demo Progression"` khi đã login. **Optional / Roadmap:** Daily Challenge, Streak bảo toàn, Leaderboard mùa giải. |
