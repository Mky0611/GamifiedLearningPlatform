# Lex Raid — Complete Website & Function Inventory (2026-12-04)

> Audit Mode: READ-ONLY trên bản local branch `feature/p4b3-rpg-combat-learning` (HEAD `7c797a8fcee1b0270553ab49666aabc25b500132` + 12 P2 modified tracked files + 3 P2 untracked files) chạy cùng `GamifiedLearningPlatform_P6_Test`.
> Nhãn trạng thái: `Tested` | `Broken` | `Blocked` | `Not implemented` | `Not tested` | `Out of scope`.

---

## 1. Web Routes & Static Endpoints

| Route | Spring Boot Runtime (`127.0.0.1:18090`) | Vercel `vercel.json` Static Probe | Trạng thái | Ghi chú / Bằng chứng |
|---|---|---|---|---|
| `/` | `302` → `/app/home` (`200`) | `200` | Tested | Redirect đúng về Home |
| `/app/home` | `302` → `/ui/src/pages/home.html` (`200`) | `200` | Tested | Tải đủ hero, stage card, 3 chế độ |
| `/app/auth` | `302` → `/ui/src/pages/auth.html` (`200`) | `200` | Tested | Login / Register tabs hoạt động |
| `/app/account` | `302` → `/ui/src/pages/account.html` (`200`) | `200` | Tested | 6 tabs Character Hall |
| `/app/volcard` | `302` → `/ui/src/pages/volcard.html` (`200`) | `200` | Tested | Topics, sets, flashcard, SQL Recall |
| `/app/quiz` | `302` → `/ui/src/pages/quiz.html` (`200`) | `200` | Tested | Chỉ có 1 quiz set seeded trong DB |
| `/app/memory` | `302` → `/ui/src/pages/memory.html` (`200`) | `200` | Broken (Partial) | Trang mở được 200, nhưng nút `CHƠI LẠI` & Timer bị liệt |
| `/app/speed-math` | `302` → `/ui/src/pages/speed-math.html` (`200`) | `200` | Tested | Pure frontend 45s (không lưu SQL XP) |
| `/app/code-puzzle` | `302` → `/ui/src/pages/code-puzzle.html` (`200`) | `200` | Tested | Hardcoded 3 câu lặp vô hạn (không lưu SQL XP) |
| `/app/minigame` | `302` → `/ui/src/pages/minigame.html` (`200`) | `200` | Broken (Partial) | `ViewController` làm rơi query string (`?stageId`, `?mode`, `?qa`) khi redirect 302; Skill Bar khóa toàn bộ trong backend mode |
| `/app/typography` | `404` | Có trong `vercel.json` | Broken | `ViewController` thiếu mapping `/app/typography` |
| `/robots.txt` | `404` ở root (`/ui/robots.txt` tĩnh) | `200` (static root) | Broken | SEO runtime trên Spring Boot root trả `404` |
| `/sitemap.xml` | `404` ở root (`/ui/sitemap.xml` tĩnh) | `200` (static root) | Broken | SEO runtime trên Spring Boot root trả `404` |
| `/404.html` | `401` khi chưa đăng nhập | `200` | Broken | `SecurityConfig` chưa `permitAll()` cho `/404.html` |
| `/app/unknown-audit-route` | `404` (`whitelabel=false`) | N/A | Tested | Không lộ Whitelabel, xử lý 404 |

---

## 2. Backend REST API Inventory

| Controller | Endpoint | Auth | Trạng thái | Ghi chú |
|---|---|---|---|---|
| `HealthController` | `GET /api/health` | Public | Tested | Trả trạng thái healthy + xác nhận live |
| `AuthController` | `POST /api/v1/auth/register` | Public | Tested | Tạo user + `201 Created`, cấp JWT (`P6_Test`); chấp nhận HTML raw trong `displayName` |
| `AuthController` | `POST /api/v1/auth/login` | Public | Tested (`Broken` cho `BANNED`) | Trả JWT `200 OK`, không kiểm tra `status = 'BANNED'` (`SEC-005`) |
| `AuthController` | `GET /api/v1/auth/me` | JWT | Tested (`SEC-001` FAIL) | Trả session + stats; vẫn trả `200 OK` sau `/logout` và với user `BANNED` |
| `AuthController` | `POST /api/v1/auth/logout` | Public/JWT | Broken | Trả `200 OK` tĩnh, không thu hồi JWT (`SEC-001`) |
| `HomeController` | `GET /api/v1/home/overview` | Public | Tested | Trả featured stage, leaderboard, overview |
| `GameController` | `GET /api/v1/games`, `GET /api/v1/games/featured` | Public | Tested (via Home) | Trả danh mục game |
| `AccountController` | `GET /api/v1/account/options` | Public | Tested | Options hero/avatar |
| `AccountController` | `GET /api/v1/account/profile`, `GET/PUT /api/v1/account/loadout` | JWT | Tested (`403` OK) | Loadout `archer` + `avatar-b` ghi/đọc SQL thành công; chặn cross-user `403` |
| `ProgressionController` | `GET /api/v1/progression{,/heroes,/skills}` | JWT | Tested | Trả đủ progression + 20 stages từ `dbo.stages` (gồm 14 `STAGE_TEST_*`) |
| `ProgressionController` | `POST /api/v1/progression/skills/{learn,upgrade}`, `PUT /loadout` | JWT | Tested (UI + Unit/IT) | Chống spam & prereq qua Unit Test (`9/9`); trên trình duyệt mới verify tab Skill Tree + Loadout (learn/upgrade click trên UI chưa tự động hóa riêng từng nhánh) |
| `VolcardController` | `GET /api/v1/volcard/{topics,topics/{id}/sets,sets/{id}/cards}` | Public | Tested | 9 topics, 17 sets, 2,098 words; SQL/Unit/Browser PASS |
| `MasteryController` | `GET /api/v1/mastery`, `POST /api/v1/mastery/{recall-challenge,recall}` | JWT | Tested | Flow Recall SQL & XP Toast + cập nhật `REVIEWED_CORRECT` PASS |
| `QuizController` | `GET /api/v1/quiz/sets{,/{id}}`, `POST .../sessions/{start,{id}/submit}` | Public list / JWT play | Tested | Chỉ có `1` set (5 câu); double-click guard `1` request; SQL `xp_total=15, coins=6` |
| `LexRaidController` | `GET /api/v1/lex-raid/stages{,/recommended,/{id},/{id}/runtime}` | Public | Tested | Stage 6+ bị chặn về Stage 1 trên frontend; `toStageCardDto` random đè boss của stage |
| `LexRaidController` | `POST /api/v1/lex-raid/sessions/{start,{id}/submit-word,{id}/guess-core-word,{id}/finish}` | JWT | Tested | Start, word attack, core word advance Wave 2, finish đều ghi SQL `game_sessions`/`raid_sessions` |
| `LexRaidController` | `POST /api/v1/lex-raid/sessions/{id}/cast-skill` | JWT | Broken in UI (Unit PASS) | API tồn tại & có unit test, nhưng frontend khóa cứng mọi skill (`BACKEND_LOCKED`) khi có `raidSessionId` |
| `LexRaidController` | `GET /api/v1/lex-raid/sessions/{id}`, `POST /api/v1/lex-raid/sessions/{id}/sync` | JWT | Not tested | Endpoint tồn tại trong controller; chưa gọi trực tiếp trong luồng browser E2E |

---

## 3. UI & Functional Inventory theo Module (Tính Coverage thực tế)

| Module | Tổng chức năng kiểm kê | Tested (Pass) | Broken (Fail) | Blocked | Not tested | Chi tiết trạng thái |
|---|---:|---:|---:|---:|---:|---|
| **Public / Home** | 9 | 8 | 1 | 0 | 0 | **Broken:** Chip chọn class `Knight/Archer/Lancer/Mage` & phụ đề hero card bị cắt xén ở `320/360/390px`. Quick Auth modal, Escape, CTA, overview, mobile drawer đều Tested PASS. |
| **Auth & Security** | 12 | 9 | 3 | 0 | 0 | **Broken:** `SEC-001` JWT không vô hiệu sau logout; `SEC-005` `BANNED` user vẫn login/gọi API `200`; Nút `.password-toggle` thiếu `aria-label`. Register, login, weak pwd validation, tamper recovery, open redirect, cross-user 403, long displayName XSS escape Tested PASS (dù displayName dài đẩy nút Đăng xuất tràn phải). |
| **Account & Progression** | 11 | 8 | 2 | 0 | 1 | **Broken:** `account.html` vẫn hiển thị badge `"Demo Progression (chưa đồng bộ SQL Server)"` khi đã đăng nhập SQL; Chapter Map UI chỉ hiển thị Stage 1–5 (thiếu Stage 6 `STAGE_SCI_01`) trong khi API trả luôn 14 `STAGE_TEST_*`. Tabs, Heroes/Avatar, Save Loadout SQL, Skill Tree view, Mastery tab Tested PASS; click Upgrade skill point & Training Dummy animation trực tiếp trên tab `Account`: Tested phần hiển thị, chưa bấm nút nâng cấp SP thực tế trên E2E (`Not tested` 1 phần). |
| **Volcard** | 10 | 9 | 1 | 0 | 0 | **Broken:** Hovered `#volcardRecallBtn` dùng chữ trắng `#fff` trên nền vàng `#f6c344` (mất tương phản nghiêm trọng); `<h2>` đứng trước `<h1>` (`[2, 1]`). Topics, sets, pagination, search, CEFR filter, flip anim/keyboard, TTS button click (Web Speech API không kiểm âm thanh thực tế ở headless), SQL Mastery Recall + XP Toast Tested PASS. |
| **Quiz** | 9 | 7 | 2 | 0 | 0 | **Broken:** Khi `POST /quiz/sessions/start` lỗi HTTP 500, nút bị kẹt cứng `"ĐANG KHỞI TẠO..."` (disabled, không retry được); seed chỉ có 1 set `"Basic quiz questions for testing."`. Quiz start, select/confirm 5/5, double-click guard, XP Toast, reload, SQL `game_sessions`+`quiz_attempts`+`users` sync Tested PASS (`Not tested`: hết giờ 60s tự động timeout trên browser thực). |
| **Mini-game: Memory** | 6 | 1 | 5 | 0 | 0 | **Broken (5/6):** Nút `#memoryResetBtn` ("CHƠI LẠI") không hoạt động; `#memoryTimer` kẹt `00:00`; `#memoryState` kẹt `"Đang chờ"`; `#memoryMatches` thiếu cập nhật từ `games-lite.js`; thanh nav active sai vào `"Quiz"`; không có XP/SQL persistence. |
| **Mini-game: Speed Math** | 6 | 3 | 3 | 0 | 0 | **Broken:** `#mathAnswer` thiếu accessible label (`A11y`); input rỗng `""` ép kiểu `Number("") === 0` ăn gian được phép trừ `x - x = 0`; thanh nav active sai `"Quiz"`. Timer đếm ngược, cộng điểm `+15`, streak Tested PASS (không có XP/SQL persistence theo hiện trạng pure-JS). |
| **Mini-game: Code Puzzle** | 5 | 3 | 2 | 0 | 0 | **Broken:** Chỉ có 3 câu hardcoded lặp vô tận không có màn hình kết thúc/XP; nav active sai `"Quiz"`. Chọn đáp án, giải thích, cộng điểm `+25` Tested PASS. |
| **Lex Raid (`/app/minigame`)** | 14 | 7 | 7 | 0 | 0 | **Broken (7/14):** (1) Skill Bar & Phép khóa cứng `BACKEND_LOCKED` dù server có `/cast-skill`; (2) `ViewController` làm rơi query string (`?stageId`, `?mode=practice`, `?renderer=canvas`); (3) Stage 6+ luôn fallback ép về Stage 1 `"Compiler Gate"`; (4) Đoán sai Core Word lại đánh dấu xanh objective `"Đoán đúng core word để kết liễu boss 1/1"`; (5) Mobile `320/390/430px` skill bar bị cắt xén + 39 touch targets `< 40px`; (6) `#bossInfoModal` không đóng bằng phím `Escape` + nhảy heading `h1->h3`; (7) CLS `0.2847` (Poor) + `#themeToggleBtn` vô hiệu trên combat theme. Board render WebGL 60.2 FPS & Canvas fallback, tile selection, word submit, valid core guess `COMPILE` tiến Wave 2 & Finish modal Tested PASS. |
| **Rewards Ledger (`reward_transactions`)** | 2 | 0 | 1 | 0 | 1 | **Broken:** Thắng Quiz (`+15 XP`, `+6 Coins`) không ghi dòng lịch sử nào vào `dbo.reward_transactions`; chưa có UI xem lịch sử thưởng. |
| **Routing & SEO Runtime** | 6 | 2 | 4 | 0 | 0 | **Broken:** `/app/typography` `404`, `/robots.txt` `404`, `/sitemap.xml` `404`, `/404.html` `401` trên Spring Boot runtime. `/` & 9 `/app/*` routes chính Tested PASS. |
| **Cross-Browser / Tooling** | 4 | 1 | 0 | 3 | 0 | Edge Chromium PASS; **Blocked (3):** Firefox E2E, `@axe-core/playwright`, `lighthouse` CLI + Video capture do thiếu Playwright/Lighthouse packages trong môi trường audit read-only. |
| **TỔNG HỢP** | **94** | **58 (61.7%)** | **31 (33.0%)** | **3 (3.2%)** | **2 (2.1%)** | Dựa trên 94 đầu mục chức năng kiểm kê thực tế. *(Chú ý: Không tính gộp các bài unit/static rời vào tỷ lệ phủ chức năng người dùng này).* |
