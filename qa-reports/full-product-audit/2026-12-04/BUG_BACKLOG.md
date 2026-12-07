# Lex Raid — Prioritized Bug Backlog (2026-12-04)

> Toàn bộ lỗi dưới đây đều được tái hiện và quan sát trực tiếp trong quá trình audit. Tuyệt đối **chưa tự ý sửa source** trong đợt kiểm thử READ-ONLY này.
> Phân loại ưu tiên sửa: **Fix ngay** | **Fix trước P3** | **Fix trước Production** | **Roadmap**.

---

## P1 — Critical Business Logic, Security & Functional Defects

### BUG-001 — Toàn bộ Skill Bar & Phép Nguyên Tố bị khóa cứng (`BACKEND_LOCKED`) trong trận Lex Raid thật
- **Severity:** `P1` (**Fix ngay / Fix trước P3**)
- **Module:** Lex Raid Core Combat (`minigame.js`)
- **URL/Route:** `/app/minigame` (`/ui/src/pages/minigame.html`)
- **Browser / Viewport:** Chrome 158 / Edge 158 · `1366x860` & `390x844`
- **Preconditions:** Đăng nhập tài khoản SQL Server hợp lệ (`user_id=51`), bắt đầu trận Lex Raid Campaign Stage 1.
- **Steps to reproduce:**
  1. Đăng nhập tại `/app/auth`.
  2. Điều hướng sang `/app/minigame`.
  3. Quan sát Skill Bar bên dưới canvas và nhấn nút chuyển deck `Phép (4)`.
- **Expected result:** Các kỹ năng hero (`Quick Shot`, `Piercing Arrow`, `Triple Shot`, `Sacred Recovery` hoặc bộ Knight/Lancer) và 4 phép nguyên tố khả dụng khi đủ MP, gửi lệnh `POST /api/v1/lex-raid/sessions/{id}/cast-skill` tới server.
- **Actual result:** Thanh kỹ năng hiện badge cam **`Backend · Skill Off`**, toàn bộ 4 nút kỹ năng & 4 phép nguyên tố bị khóa chữ **`LOCK`** (`disabled=true`).
- **Screenshot / Video:** [`screenshots/minigame_backend_combat_1366.png`](screenshots/minigame_backend_combat_1366.png)
- **Trace / Console / Network:** [`traces/minigame_load.json`](traces/minigame_load.json); `0` request gửi tới `/cast-skill`.
- **Backend / SQL Evidence:** `LexRaidController.java:94-101` (`@PostMapping("/{raidSessionId}/cast-skill")`) và `LexRaidServiceImpl.java:603-838` đã triển khai đầy đủ; nguyên nhân nằm ở `minigame.js:2076-2080` (`if (state.raidSessionId) return { ok: false, code: 'BACKEND_LOCKED', ... }`).
- **Reproducibility:** 100% (mọi user đã đăng nhập).
- **Suggested fix:** Gỡ guard `BACKEND_LOCKED` trong `getStaticSkillEligibility` & `renderSkillBar` ở `minigame.js`, đồng bộ cooldown/MP từ DTO trả về của `startRaidSession` & `castSkill` và kết nối hoàn chỉnh hàm `castRaidSkill` (`minigame.js:2345`).
- **Regression test recommendation:** Playwright/CDP E2E test bấm 1 hero skill & 1 shared spell khi `raidSessionId != null`, xác nhận `POST .../cast-skill` trả `200`, trừ MP & gây sát thương/hiệu ứng đồng bộ DB `skill_cast_events`.

### BUG-002 — `ViewController` làm rơi Query Parameters khi 302 Redirect + Frontend khóa cứng Stage 6 (`STAGE_SCI_01`)
- **Severity:** `P1` (**Fix ngay / Fix trước P3**)
- **Module:** Routing & Lex Raid Stage Selection (`ViewController.java`, `minigame.js`)
- **URL/Route:** `/app/minigame?stageId=6`, `/app/minigame?mode=practice`, `/app/minigame?renderer=canvas`
- **Browser / Viewport:** HTTP Client + Chrome 158 (`1366x860`)
- **Preconditions:** Chạy Spring Boot backend.
- **Steps to reproduce:**
  1. Gửi `GET /app/minigame?qa=1&stageId=6&mode=practice` (không tự follow hoặc follow trên trình duyệt).
  2. Thử truy cập thẳng `/ui/src/pages/minigame.html?qa=1&stageId=6`.
- **Expected result:** Redirect giữ nguyên `?stageId=6&mode=practice`; Stage 6 (`STAGE_SCI_01 · Lab Abyss`) tải đúng boss và bảng từ vựng tương ứng (hoặc mở Practice mode).
- **Actual result:** Spring Boot trả `302 Location: /ui/src/pages/minigame.html` (**mất toàn bộ query string**); ngay cả khi truy cập trực tiếp `/ui/src/pages/minigame.html?qa=1&stageId=6`, `minigame.js:2418` hardcode danh sách `[5,4,3,2,1]` nên đá người chơi về Stage 1 `"Compiler Gate"`.
- **Screenshot / Video / Logs:** [`playwright-report/followup_verify.json`](playwright-report/followup_verify.json) (`FU-ROUTE-QUERY-DROP`, `FU-RAID-DIRECT-HOOKS-AND-STAGE6`).
- **Trace / Console / Network:** `routes_http.json`; SQL `game_session_id=208` / `raid_session_id=186` bị tạo nhầm với `stage_id=1`.
- **Backend / SQL Evidence:** `dbo.stages` có `stage_id = 6` (`STAGE_SCI_01 · Lab Abyss`) ở trạng thái `ACTIVE`, cộng thêm `14` bản ghi `STAGE_TEST_07..20`.
- **Reproducibility:** 100%.
- **Suggested fix:** Cập nhật `ViewController.java` nối `request.getQueryString()` khi redirect (`ServletUriComponentsBuilder.fromCurrentRequest()`); bỏ hardcode `[5,4,3,2,1]` ở `minigame.js` để đọc danh sách stage động từ API `/api/v1/lex-raid/stages`.
- **Regression test recommendation:** Test HTTP 302 `Location` bảo toàn query string trên tất cả `/app/*` routes và E2E chọn Practice / Stage 2..6 từ Account Chapter Map.

### BUG-003 — `SEC-001`: JWT cũ vẫn hợp lệ `200 OK` sau khi Logout
- **Severity:** `P1` (**Fix trước Production**)
- **Module:** Authentication & Security (`AuthController.java`, `JwtAuthenticationFilter.java`)
- **URL/Route:** `POST /api/v1/auth/logout`, `GET /api/v1/auth/me`, `GET /api/v1/progression`
- **Browser / Viewport:** HTTP API / Chrome 158
- **Preconditions:** Người dùng đã đăng nhập và lấy JWT hợp lệ.
- **Steps to reproduce:**
  1. Gọi `POST /api/v1/auth/logout` với header `Authorization: Bearer <token>`.
  2. Dùng lại chính `<token>` đó gọi `GET /api/v1/auth/me` và `GET /api/v1/progression`.
- **Expected result:** Token sau khi logout bị vô hiệu hóa (`401 Unauthorized`).
- **Actual result:** `/logout` trả `200`, nhưng token cũ gọi `/auth/me` và `/progression` vẫn trả **`200 OK`** cho tới hết TTL.
- **Evidence:** [`playwright-report/followup_verify.json`](playwright-report/followup_verify.json) (`FU-SEC-001-REAL`).
- **Backend / SQL Evidence:** `AuthController.java:57-64` không lưu token revocation list hay tăng `tokenVersion`.
- **Reproducibility:** 100%.
- **Suggested fix:** Lưu `jti` vào bảng/cache thu hồi (denylist) hoặc thêm cột `token_version` trong `dbo.users`, kiểm tra trong `JwtAuthenticationFilter` và tăng version khi logout / đổi mật khẩu / ban.
- **Regression test recommendation:** Bổ sung assertion vào `JwtSecurityTest` kiểm tra token bị từ chối `401` ngay sau `/auth/logout`.

### BUG-004 — `SEC-005`: Tài khoản `status = 'BANNED'` vẫn Login và gọi toàn bộ API được (`200 OK`)
- **Severity:** `P1` (**Fix ngay / Fix trước Production**)
- **Module:** Authentication & Authorization (`AuthServiceImpl.java`, `JwtAuthenticationFilter.java`)
- **URL/Route:** `POST /api/v1/auth/login`, `GET /api/v1/auth/me`, `POST /api/v1/quiz/sessions/start`
- **Browser / Viewport:** HTTP API + SQL Server `GamifiedLearningPlatform_P6_Test`
- **Preconditions:** Tài khoản test QA `user_id=53` có `status = 'BANNED'` trong `dbo.users`.
- **Steps to reproduce:**
  1. Đặt `UPDATE dbo.users SET status = 'BANNED' WHERE user_id = 53` trên DB test.
  2. Gọi `POST /api/v1/auth/login` với mật khẩu đúng của user 53.
  3. Dùng JWT mới (hoặc JWT cũ trước khi ban) gọi `/api/v1/auth/me` và `/api/v1/quiz/sessions/start`.
- **Expected result:** Login bị từ chối (`403 Forbidden` hoặc `401`), mọi request từ JWT của user `BANNED` bị chặn.
- **Actual result:** Tất cả request trên đều trả **`200 OK`**.
- **Evidence:** [`playwright-report/followup_verify.json`](playwright-report/followup_verify.json) (`FU-SEC-005-BANNED-USER`).
- **Backend / SQL Evidence:** `AuthServiceImpl.java:69-90` (`login`, `getCurrentSession`) không kiểm tra `user.getStatus()`.
- **Reproducibility:** 100%.
- **Suggested fix:** Bắt buộc kiểm tra `"ACTIVE".equalsIgnoreCase(user.getStatus())` tại `AuthServiceImpl.login()` và trong `JwtAuthenticationFilter` (hoặc cache user status) trước khi cấp `Authentication`.
- **Regression test recommendation:** Integration test mới trong `P61SqlServerIntegrationTest` hoặc `JwtSecurityTest` xác nhận tài khoản `BANNED` nhận `403` cả khi login lẫn khi replay JWT cũ.

### BUG-005 — Memory Mini-game hỏng Reset, Timer, State và Matches counter
- **Severity:** `P1` (**Fix ngay / Fix trước P3**)
- **Module:** Mini-game Memory (`games-lite.js`, `memory.html`)
- **URL/Route:** `/app/memory`
- **Browser / Viewport:** Chrome 158 (`1366x860` & `320x568`)
- **Preconditions:** Mở trang `/app/memory`.
- **Steps to reproduce:**
  1. Quan sát `Thời gian: 00:00`, `Trạng thái: Đang chờ`.
  2. Lật 2 thẻ bất kỳ (`Số lượt lật` tăng lên `1`). Chờ 2 giây.
  3. Nhấn nút **`CHƠI LẠI`** (`#memoryResetBtn`).
- **Expected result:** Timer đếm thời gian, `Trạng thái` đổi sang Đang chơi / Hoàn thành, bấm `CHƠI LẠI` đưa lượt về `0` và xáo trộn deck mới.
- **Actual result:** `Thời gian` chết cứng ở `00:00`, `Trạng thái` luôn `"Đang chờ"`, bấm `CHƠI LẠI` không có tác dụng (`Số lượt lật` vẫn giữ `1`).
- **Screenshot / Video:** [`screenshots/memory_1366.png`](screenshots/memory_1366.png)
- **Code Evidence:** `games-lite.js:549-606` (`mountMemory`) chỉ dùng `movesId`, `pairsId`, `noteId` và bỏ qua hoàn toàn `matchesId`, `timerId`, `stateId`, `resetBtnId` do `memory.html` truyền vào.
- **Reproducibility:** 100%.
- **Suggested fix:** Cập nhật `mountMemory` để gắn listener cho `config.resetBtnId`, chạy `setInterval` cho `config.timerId` (dọn sạch interval khi reset/win), đồng bộ `config.matchesId` và `config.stateId`.
- **Regression test recommendation:** E2E test chơi 1 lượt, kiểm tra timer > 0, bấm `#memoryResetBtn` và assert lượt = `0`, board reset sạch.

### BUG-006 — Quiz kẹt vĩnh viễn ở nút `"ĐANG KHỞI TẠO..."` (Busy Lock) khi API Start lỗi 500
- **Severity:** `P1` (**Fix ngay / Fix trước P3**)
- **Module:** Quiz (`games-lite.js`)
- **URL/Route:** `/app/quiz`
- **Browser / Viewport:** Chrome 158 (`1366x860`)
- **Preconditions:** Đăng nhập SQL Server, mạng hoặc server gặp lỗi HTTP 500 tại `POST /api/v1/quiz/sessions/start`.
- **Steps to reproduce:**
  1. Đăng nhập và mở `/app/quiz`.
  2. Chặn/trả về `500` cho `POST /api/v1/quiz/sessions/start`.
  3. Bấm `"BẮT ĐẦU KHẢO HẠCH"`.
- **Expected result:** Hiện thông báo lỗi và trả nút về trạng thái kích hoạt (`"BẮT ĐẦU KHẢO HẠCH"` / `"Thử lại"`) để user bấm lại được.
- **Actual result:** Thanh thông báo đỏ hiện lỗi, nhưng nút chính bị kẹt ở trạng thái `disabled` với nhãn `"ĐANG KHỞI TẠO..."` — không thể bấm lại nếu không tải lại trang.
- **Screenshot / Video:** [`screenshots/error_quiz_500.png`](screenshots/error_quiz_500.png)
- **Reproducibility:** 100%.
- **Suggested fix:** Đưa logic reset cờ loading & khôi phục text/enabled của nút start vào block `finally` khi `startQuizSession` thất bại.
- **Regression test recommendation:** Test Playwright/CDP giả lập `500` ở lần start 1, `200` ở lần bấm thử lại 2 -> quiz bắt đầu bình thường.

### BUG-007 — Đoán sai Core Word trong Lex Raid lại đánh dấu hoàn thành Objective `"Đoán đúng core word để kết liễu boss (1/1)"`
- **Severity:** `P1` (**Fix trước P3**)
- **Module:** Lex Raid Core Word Objectives (`minigame.js` / `LexRaidServiceImpl`)
- **URL/Route:** `/app/minigame`
- **Browser / Viewport:** Chrome 158 (`1366x860`)
- **Preconditions:** Đang trong trận Lex Raid Stage 1 Wave 1.
- **Steps to reproduce:**
  1. Nhấn `#guessCoreBtn` (`ĐOÁN TỪ KHÓA`) với từ chưa đúng core word (hoặc chưa chọn đủ từ khớp core word).
  2. Quan sát dòng status và khung `OBJECTIVES`.
- **Expected result:** Status báo `"Đoán sai core word, boss phản công."`, mục tiêu `"Đoán đúng core word để kết liễu boss"` vẫn là `0/1` chưa hoàn thành.
- **Actual result:** Status báo `"Đoán sai core word, boss phản công."`, nhưng bên phải mục tiêu `"Đoán đúng core word để kết liễu boss"` lập tức chuyển màu xanh lá **`1/1`** và modal kết thúc vẫn hiện `Core guesses 1`, thưởng `1 sao`.
- **Screenshot / Video:** [`screenshots/minigame_after_word_attack.png`](screenshots/minigame_after_word_attack.png), [`screenshots/minigame_finish_modal.png`](screenshots/minigame_finish_modal.png)
- **Reproducibility:** 100% (tái hiện cả khi đang kết nối SQL session thật).
- **Suggested fix:** Tách biến đếm `coreGuessesAttempted` khỏi `coreWordsSolved`; chỉ đánh dấu objective `CORE_GUESS_COUNT` hoàn thành khi `correct == true`.
- **Regression test recommendation:** E2E test gửi 1 core guess sai, assert status sai và objective vẫn `0/1` không dấu tích xanh.

---

## P2 — Important UX/UI, Hygiene, Accessibility & Performance Defects

### BUG-008 — Dữ liệu `GamifiedLearningPlatform_P6_Test` chứa 14 stage test rác (`STAGE_TEST_07..20`), chỉ 1 Quiz Set (`"Basic quiz questions for testing."`) và topic `Japanese`
- **Severity:** `P2` (**Fix trước P3 / Fix trước Production**)
- **Module:** Curriculum Data & DB Seed (`dbo.stages`, `dbo.question_sets`, `dbo.vocabulary_topics`)
- **URL/Route:** `/app/quiz`, `/app/volcard`, `/api/v1/progression`
- **Evidence:** SQL `SELECT` trên `P6_Test` (20 stages gồm `STAGE_TEST_07..20` ở trạng thái `ACTIVE`, `qsets_cnt=1`, `questions_cnt=5`); [`screenshots/quiz_1366_daylight.png`](screenshots/quiz_1366_daylight.png); [`screenshots/volcard_1366_daylight.png`](screenshots/volcard_1366_daylight.png).
- **Suggested fix:** Đổi trạng thái `STAGE_TEST_*` sang `INACTIVE` hoặc dọn seed; chuẩn bị thêm tối thiểu 5–8 bộ Quiz theo chủ đề/CEFR với mô tả tiếng Việt chuẩn; làm sạch nhãn CEFR cho từ `"Chưa gán"` và quyết định rõ phạm vi ngôn ngữ cho topic `Japanese`.

### BUG-009 — Mất tương phản khi Hover trên nút `#volcardRecallBtn` (`#ffffff` trên nền `#f6c344`)
- **Severity:** `P2` (**Fix trước P3**)
- **Module:** Volcard CSS (`volcard.css` / `pixel-rpg.css`)
- **URL/Route:** `/app/volcard` (khi đã đăng nhập SQL và chọn bộ có từ hợp lệ)
- **Screenshot:** [`screenshots/journeyA_volcard_desktop.png`](screenshots/journeyA_volcard_desktop.png), [`screenshots/volcard_recall_xp_toast.png`](screenshots/volcard_recall_xp_toast.png)
- **Actual result:** Mặc định nút màu xanh `rgb(27, 109, 50)` chữ trắng; khi rê chuột hover, nền chuyển sang vàng chanh sáng mà chữ vẫn là `#ffffff` (không đọc nổi).
- **Suggested fix:** Ghi đè rule `:hover` của `.pixel-btn--emerald` giữ nền xanh ngọc đậm hơn (`#155727`) hoặc đổi màu chữ hover sang ink tối `#140e0a`.

### BUG-010 — Clipping giao diện Mobile (`320px / 360px / 390px / 430px`) trên `Home` và `Minigame` + Touch Target quá nhỏ
- **Severity:** `P2` (**Fix trước P3**)
- **Module:** Responsive CSS (`home.css`, `pixel-rpg.css`)
- **Viewport:** `320x568`, `360x800`, `390x844`, `430x932`
- **Screenshot:** [`screenshots/home_390x844_daylight.png`](screenshots/home_390x844_daylight.png), [`screenshots/minigame_390x844_daylight.png`](screenshots/minigame_390x844_daylight.png), [`screenshots/minigame_320x568_daylight.png`](screenshots/minigame_320x568_daylight.png)
- **Actual result:** Chip chọn Hero (`Lancer`/`Mage`) & text gợi ý trên Home bị cắt ngang ở mép card phải; Skill Bar trên `minigame` cắt mất các nút skill cuối; `minigame` có `39` vùng bấm `< 40x40px`.
- **Suggested fix:** Cho `.hero-class-strip` & `.skill-bar` xuống dòng (`flex-wrap: wrap`) hoặc cuộn ngang có visual mask & mũi tên; nâng `min-height: 44px` / padding chạm trên breakpoint mobile.

### BUG-011 — `CLS = 0.2847` (Poor) trên `/app/minigame` + nạp thừa `1.2MB Phaser` ở `/app/account`
- **Severity:** `P2` (**Fix trước P3**)
- **Module:** Performance (`minigame.html`, `account.html`)
- **Evidence:** [`lighthouse/performance_metrics.json`](lighthouse/performance_metrics.json), [`traces/minigame_load.json`](traces/minigame_load.json).
- **Suggested fix:** Khai báo `min-height` & `aspect-ratio` trước cho `#raidPhaserMount` và board 5×5 trên `minigame.html`; chuyển script `phaser.min.js` sang dynamic import khi người dùng bấm mở Training Dummy ở `account.html`.

### BUG-012 — `Speed Math` cho phép nộp ô trống (`Number("") === 0`) ăn điểm câu `X - X = 0` + thiếu nút Chơi lại không F5
- **Severity:** `P2` (**Fix trước P3**)
- **Module:** Mini-game Speed Math (`games-lite.js:658-690`)
- **Actual result:** Nhấn Enter / Submit khi input rỗng biến `""` thành `0`; nếu biểu thức là `12 - 12`, user nhận `+15` điểm mà không nhập số nào; hết 45s bắt buộc reload trang.
- **Suggested fix:** Trim input và kiểm tra `if (raw === '' || !Number.isFinite(Number(raw))) return;` trước khi chấm; thêm nút `"Chơi lại"` khi `left <= 0`.

### BUG-013 — `dbo.reward_transactions` không ghi nhận giao dịch khi nhận thưởng Quiz (thiếu Audit Ledger lịch sử XP/Xu)
- **Severity:** `P2` (**Fix trước Production**)
- **Module:** Progression / Rewards Backend (`QuizServiceImpl.java`)
- **Evidence:** SQL check `user_id=51` trên `P6_Test`: `users.xp_total = 15, coins = 6`, `game_sessions #206` có `xp_earned=15, coins_earned=6`, nhưng `dbo.reward_transactions` có `0` rows.
- **Suggested fix:** Bổ sung `RewardTransactionRepository.save(...)` đồng nhất tại `QuizServiceImpl` (và kiểm tra `LexRaidServiceImpl`/`MasteryServiceImpl`) mỗi khi thay đổi XP/Xu.

### BUG-014 — `Account` giữ nguyên DOM tên User cũ sau `logout()` & kẹt badge `"Demo Progression"` khi đã đăng nhập SQL
- **Severity:** `P2` (**Fix trước P3**)
- **Module:** Account UI (`account.html`, `account.js`)
- **Evidence:** [`playwright-report/journeyd_verify.json`](playwright-report/journeyd_verify.json) (`navPill="Đăng nhập"` nhưng `leftCardName` vẫn hiện `"Switch A 6651"`); [`screenshots/account_chapter_map_1366.png`](screenshots/account_chapter_map_1366.png).
- **Suggested fix:** Lắng nghe sự kiện `glp:auth-changed` trên `account.js` để reset/re-hydrate toàn bộ sidebar + tab ngay khi logout/đổi user; cập nhật subtitle header `"Demo Progression"` thành `"SQL Server Đồng Bộ Trực Tuyến"` khi đã đăng nhập.

### BUG-015 — `displayName` quá dài làm văng nút `"Đăng xuất"` khỏi màn hình Desktop `1366px` + không validate độ dài/ký tự HTML
- **Severity:** `P2` (**Fix trước Production**)
- **Module:** Navbar CSS & `AuthController` (`pixel-rpg.css`, `RegisterRequest`)
- **Screenshot:** [`screenshots/account_chapter_map_1366.png`](screenshots/account_chapter_map_1366.png), [`screenshots/volcard_recall_xp_toast.png`](screenshots/volcard_recall_xp_toast.png)
- **Suggested fix:** Thêm `max-width: 190px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;` cho `.nav-auth-pill` và giới hạn `@Size(max = 40)` + chặn `< >` ở `RegisterRequest`.

### BUG-016 — Lỗi Route runtime trên Spring Boot (`/app/typography` 404, `/robots.txt` & `/sitemap.xml` 404 ở root, `/404.html` 401)
- **Severity:** `P2` (**Fix trước Production**)
- **Module:** Spring MVC & Security Config (`ViewController.java`, `SecurityConfig.java`)
- **Evidence:** [`console-logs/routes_http.json`](console-logs/routes_http.json).
- **Suggested fix:** Bổ sung route `/app/typography` (hoặc gỡ khỏi sitemap), forward `/robots.txt` → `/ui/robots.txt`, `/sitemap.xml` → `/ui/sitemap.xml`, và `permitAll()` cho `/404.html` + `/error`.

### BUG-017 — Lỗi Accessibility (`KBD-BOSS-MODAL-ESC`, `.password-toggle` unnamed, `#mathAnswer` unlabeled, heading order)
- **Severity:** `P2` (**Fix trước P3**)
- **Module:** Auth, Speed Math, Volcard, Minigame (`axe/a11y_audit.json`)
- **Actual result:** Modal `#bossInfoModal` không đóng bằng phím `Escape`; `.password-toggle` thiếu `aria-label`; `#mathAnswer` thiếu `<label>`/`aria-label`; `minigame` nhảy `<h1> -> <h3>`; `volcard` đặt `<h2>` trước `<h1>`.
- **Suggested fix:** Gắn `keydown Escape` & focus return cho `#bossInfoModal`; thêm `aria-label="Hiện/ẩn mật khẩu"` cho `.password-toggle`; thêm `aria-label="Nhập đáp án phép tính"` cho `#mathAnswer`; chuẩn hóa bậc heading `h1 -> h2 -> h3`.

---

## P3 — Polish, Content, Architecture & Nice-to-Have

### BUG-018 — `Memory`, `Speed Math` và `Code Puzzle` tô sáng nhầm tab `"Quiz"` trên Navbar + thiếu kết thúc/lưu XP
- **Severity:** `P3` (`Fix trước P3` phần Active Nav; `Roadmap` phần gamification XP)
- **URL/Route:** `/app/memory`, `/app/speed-math`, `/app/code-puzzle` (`screenshots/memory_1366.png`)

### BUG-019 — `LexRaidServiceImpl.toStageCardDto` random đè boss hiển thị của stage + UI Chapter Map ẩn mất Stage 6 (`Lab Abyss`)
- **Severity:** `P3` (`Fix trước P3`)
- **Evidence:** `LexRaidServiceImpl.java:1485-1488`, `account_chapter_map_1366.png` (`Đường Huyền Thoại · Stage 1–5`).

### BUG-020 — Icon Skill Tree `Quick Shot` / `Piercing Arrow` dùng nền ô caro xám (checkerboard asset) + lẫn chữ Anh/Việt trên UI
- **Severity:** `P3`
- **Screenshot:** [`screenshots/account_skill_tree_1366.png`](screenshots/account_skill_tree_1366.png)

### BUG-021 — `/app/minigame` vẫn hiện nút Toggle `Sun`/`Moon` dù khóa cứng `combat` theme; nút `"TỪ KHÓA CỐT LÕI"` nằm sát đáy `860px`
- **Severity:** `P3`
- **Screenshot:** [`screenshots/minigame_1366_moonlight.png`](screenshots/minigame_1366_moonlight.png)

### BUG-022 — Tải trùng lặp `/ui/assets/imgs/logo-mark.png` 2 lần mỗi trang & chữ `LOCKED` trong pixel font dễ nhìn nhầm thành `LOOKED`
- **Severity:** `P3`
- **Evidence:** `performance_metrics.json`, `account_chapter_map_1366.png`.

### BUG-023 — `Code Puzzle` chỉ có 3 câu hardcoded lặp vô tận không màn tổng kết
- **Severity:** `P3`
- **Evidence:** `games-lite.js:704-775`, `audit_suite_part2.mjs`.

### BUG-024 — `finishBattle()` trên `minigame.js` thiếu `SEC-003` epoch guard & không kích hoạt `showXpRewardToast`
- **Severity:** `P3` (`Fix trước P3`)
- **Evidence:** `minigame.js:1628-1635`, `minigame_finish_modal.png`.
