# Lex Raid — Full Product Audit Report (2026-12-04)

> **Vai trò thực thi:** Independent Senior QA Automation Architect, Product Auditor, UX/UI Reviewer, Business Logic Analyst & Security Tester.
> **Môi trường:** Local branch `feature/p4b3-rpg-combat-learning` (Base HEAD `7c797a8fcee1b0270553ab49666aabc25b500132` + 12 P2 modified files + 3 P2 untracked Java/test files) kết nối trực tiếp tới **`GamifiedLearningPlatform_P6_Test`** (`127.0.0.1:18090`). Tuyệt đối **không chạm DB gốc `GamifiedLearningPlatform`**, **không sửa source code**.

---

## 1. Tool Discovery & Limitations Report

| Tool | Đã có? | Được sử dụng? | Mục đích | Hạn chế & Giải pháp thay thế |
|---|---|---|---|---|
| **Playwright (`@playwright/test`)** | Không (`node_modules` & Python `playwright` không cài sẵn) | Không | Browser E2E đa engine | Thay thế bằng **Node.js v24 + Google Chrome 158.0.8127.89 (`--remote-debugging-pipe` Chrome DevTools Protocol)** và spot-check **Edge 158**. Firefox `153.0.3` / WebKit & quay Video `.webm` **BLOCKED**. |
| **`axe-core` (`@axe-core/playwright`)** | Không | Không | Automated WCAG 2.1 AA | Thay thế bằng CDP `Accessibility.getFullAXTree` + DOM WCAG audit (`dupIds`, unnamed buttons, unlabeled inputs, heading sequence, `alt`, `prefers-reduced-motion`) + bàn phím thật + `audit_contrast_chromium.js`. Chưa đủ phủ ~90 rules của axe-core. |
| **Lighthouse CLI** | Không | Không | Web Quality & CWV | Thay thế bằng CDP `Performance.getMetrics` + `PerformanceObserver` (`LCP`, `CLS`, `longtask`, Resource Timing) + Chrome Traces (`traces/*.json`). Đo trên desktop loopback không throttling — **không tương đương điểm Lighthouse 4G mobile**. |
| **Visual Regression Diff** | Một phần (chụp ảnh) | Có | Screenshot comparison | Chụp **55 PNG** đa viewport/theme/state và kiểm tra trực quan toàn bộ bằng `read_file`. Không có mockup thiết kế gốc nên lập baseline mới + audit trực quan thủ công, không tuyên bố pixel-diff PASS tự động. |
| **Chrome DevTools Protocol** | **Có** (Chrome 158 + Edge 158) | **Có** | Runtime, DOM, Network, Fetch fault-injection, Tracing | Hoạt động đầy đủ: `Fetch.enable` (offline, 500, race pending), `Emulation` (8 viewports + reduced-motion), `Input` click/key thật, Console/Exception capture. |

---

## 2. Preflight & Fresh Verification Suites (Executed from Scratch)

| Kiểm tra | Kết quả | Chi tiết & Bằng chứng |
|---|---|---|
| **Git State** | **VERIFIED** | Branch `feature/p4b3-rpg-combat-learning`, HEAD == `origin` == `7c797a8fcee1b0270553ab49666aabc25b500132`; 12 P2 tracked files đang modified uncommitted + 3 P2 new Java/test files + 2 tài liệu untracked gốc. |
| **Static Verification (`test_p4b_verification.py`)** | **43/43 PASS** | Exit `0` — sprite alignment, asset weight, page compliance, design token contrast (`5.36:1` – `17.14:1`). |
| **Asset Case Sensitivity (`check_case_sensitivity.py`)** | **PASS** | `544` files trên đĩa, `134` Phaser URLs, `0` missing, `0` mismatch (exit `0`). |
| **Smoke Check (`smoke_check.py`)** | **FAIL (Exit 1)** | `0` JS syntax errors; `3` cảnh báo ID tạo động trong `minigame.js` (`#raidSoundBtn`, `#skillDeckToggle`, `#wordTtsBtn`) + `1` template-literal path trong `account.js`. |
| **SEO (`verify_seo.js`) & Contrast (`audit_contrast_chromium.js`)** | **PASS** | SEO `11` routes + sitemap/robots/404/JSON-LD PASS; Contrast `34` states (Daylight/Moonlight/Combat) `0` issues (nhưng chưa bắt được `:hover` của `#volcardRecallBtn`). |
| **Secrets Scan** | **PASS** | `test_security_scanner.py` `13/13 PASS`; quét working tree `0` secret thật (`5` regex false positives). |
| **Java 21 Unit & Security Suite** | **44/44 PASS** | Exit `0` qua 10 class test (`DatasourceSafetyTest: 2`, `JwtSecurityTest: 3`, `AccountProfileServiceTest: 3`, `LexRaidGlobalLexiconTest: 8`, `LexRaidP6CombatTest: 3`, `LexRaidProgressionTest: 4`, `MasteryServiceTest: 2`, `ProgressionServiceTest: 5`, `QuizProgressionTest: 5`, `RpgProgressionServiceTest: 9`). |
| **SQL Integration (`GamifiedLearningPlatform_P6_Test`)** | **3/3 PASS** | Exit `0`: `MainTests` (1), `P2VolcardQuizIntegrationTest` (1), `P61SqlServerIntegrationTest` (1). Hibernate xác nhận `Default catalog/schema: GamifiedLearningPlatform_P6_Test/dbo`. |
| **Vercel Production Probe (`probe_deployment.py`)** | **16/16 GET 200** | Chỉ xác nhận Vercel đang phục vụ **`demo-static`** (`https://gamified-learning-platform-sandy.vercel.app`). **Thay đổi P1/P2 CHƯA có mặt trên Production.** |

---

## 3. End-to-End Journeys & Automated Execution Summary (`141` Checks trong `TEST_MATRIX.csv`)

> Tổng hợp ma trận tự động: **141 checks** (`108` PASS, `29` raw FAIL, `4` BLOCKED).
> *(Minh bạch kỹ thuật: trong 29 FAIL thô, có 3 script-artifact ban đầu ở `audit_suite_part1`/`part2` — `KBD-HOME-MODAL-ESC` tìm sai ID modal, `JRN-A-LOADOUT` & `JRN-A-QUIZ-XP` đọc sai tên trường JSON `unitCode`/`xpTotal` trong script — đã được kiểm chứng lại trực tiếp bằng `followup_verify.json` và SQL `SELECT` trên `user_id=51` cho thấy Quick Auth ESC + Loadout SQL + Quiz SQL XP hoạt động PASS; các FAIL còn lại là **24 lỗi thật** được lập ticket từ `BUG-001` đến `BUG-024`)*.

- **Journey A — New User (`user_id=51`, `qa_a_1796367918443`):**
  - Register validation (`PASS` chặn weak/mismatch pwd) → Register với XSS payload `displayName` → **Accepted raw HTML by backend** nhưng **Escaped an toàn** ở mọi UI → Account Loadout (`archer`, `avatar-b`) **lưu SQL thành công** → Volcard Search/Filter/Flip/Recall SQL (`volcard_recall_xp_toast.png`) **PASS & hiện XP Toast SQL** → Quiz 5/5 câu + double-click guard (`1` req) **ghi `+15 XP, +6 Coins`, `game_sessions #206 COMPLETED/WON`, `5 quiz_attempts` trong `P6_Test`** (`reward_transactions`: `0` rows!) → Lex Raid Stage 1 Wave 1→2 (`score=190`, `nextCore=NETWORK`) chạy backend nhưng **toàn bộ Skill Bar khóa `BACKEND_LOCKED`** (`BUG-001`) và đoán sai Core Word vẫn tick xanh objective `1/1` (`BUG-007`) → Memory `CHƠI LẠI`/Timer liệt (`BUG-005`).
- **Journey B — Returning User (`user_id=51`):**
  - Logout → Đăng nhập lại tại `/app/auth` → Tải lại `/app/account`: Loadout (`archer`, `avatar-b`), XP (`15`), Coins (`6`), Level (`1`) khớp SQL `P6_Test`.
- **Journey C — Error Conditions (`Fetch` fault injection):**
  - Offline Volcard (`/topics` aborted): Chuyển đúng sang Demo offline + hiện nút `Thử lại`, **không báo đồng bộ giả** (`error_volcard_offline.png`).
  - Quiz Start `500`: Báo lỗi `"Injected QA 500 Error"`, **không tạo phiên giả**, nhưng **kẹt cứng nút `"ĐANG KHỞI TẠO..."`** (`BUG-006`, `error_quiz_500.png`).
  - Tampered JWT `401`: Tự xóa token hỏng khi tải lại `/app/account`.
- **Journey D — Account Switching Pending Request (`journeyd_verify.json`):**
  - Tài khoản `Account` không reset/re-render sidebar khi `logout()` chạy lúc request đang bay: navbar đã chuyển thành `"Đăng nhập"` nhưng thẻ hồ sơ bên trái vẫn giữ tên `"Switch A 6651"` (`leakedAToB: true`, `BUG-014`).
- **Journey E — Long Session:**
  - 11 lượt chuyển trang liên tiếp giữa Home/Volcard/Quiz/Account/Minigame/Memory: `0` uncaught exceptions, JS Heap ổn định `0.81–6.67 MB` (trả về `3.36 MB`), `0` duplicate toast DOM nodes.

---

## 4. Website Completeness Scorecard (Thang 0–5)

| Nhóm tiêu chí | Điểm | Giải thích dựa trên bằng chứng |
|---|---:|---|
| **1. Product & UX** | **3.0 / 5** | Value proposition & UI Pixel RPG rõ ràng trên Home, Volcard, Quiz (`audit_contrast_chromium` 34 views PASS). Trừ điểm vì **Memory** hỏng (`BUG-005`), **Quiz** kẹt nút khi lỗi 500 (`BUG-006`), mobile `320–430px` cắt chip/skill (`BUG-010`), trộn ngôn ngữ Anh–Việt & chuỗi test `"Basic quiz questions for testing."`. |
| **2. Core Business Logic** | **2.5 / 5** | Volcard Recall & Quiz 5/5 có Backend/SQL authority chuẩn + chống double submit. Nhưng bị kéo mạnh bởi: **toàn bộ Skill Bar Lex Raid bị khóa `BACKEND_LOCKED`** (`BUG-001`), **Stage 6 & query string rơi khi redirect** (`BUG-002`), objective đoán sai core word tick xanh (`BUG-007`), DB chỉ có 1 Quiz set + 14 `STAGE_TEST_*` active (`BUG-008`), `reward_transactions` trống (`BUG-013`), 3 mini-games không nối XP/Progression. |
| **3. UI Quality** | **3.3 / 5** | Thẩm mỹ Pixel RPG nổi bật, Phaser 60.2 FPS, RPG XP Toast & lật thẻ mượt (`prefers-reduced-motion` PASS). Trừ điểm vì `#volcardRecallBtn:hover` trắng trên vàng (`BUG-009`), mobile clipping `home/minigame`, `39` small touch targets, checkerboard skill icons, A11y modal Escape & labels (`BUG-017`). |
| **4. Technical Quality** | **2.7 / 5** | Unit `44/44`, SQL IT `3/3`, max API local `424ms`, `0` console/uncaught errors qua 8,683 requests. Trừ điểm vì **`SEC-001` (JWT sống sau logout)**, **`SEC-005` (`BANNED` vẫn login & gọi API 200)**, **`CLS = 0.2847`** trên Minigame, `2.33 MB` tải thừa Phaser ở Account, `/app/typography` + `/robots.txt` + `/sitemap.xml` lỗi 404 trên Spring Boot (`BUG-016`). |
| **5. Production Readiness** | **1.8 / 5** | Chỉ mạnh ở lớp bảo vệ test DB (`DatasourceSafetyPostProcessor`) và secrets scan (`0` leak). **Chưa sẵn sàng Production:** Vercel đang là `demo-static` khác hoàn toàn bản P2 backend; còn lỗ hổng `SEC-001`/`SEC-005`; chưa rate-limit, chưa backup/monitoring/alerting, chưa có trang Privacy/Terms, còn `14` `STAGE_TEST_*` active trong DB. |
| **ĐIỂM TỔNG QUAN** | **2.66 / 5** | Nền tảng đầy tiềm năng về trải nghiệm RPG & kiến trúc Java/SQL vững ở từng mảnh rời, nhưng còn nhiều **đứt gãy tích hợp P1** giữa frontend, routing và DB trước khi có thể phát hành. |

---

## 5. Coverage Summary theo Chức năng Kiểm kê (Không đánh đồng lớp test)

Từ **94 đầu mục chức năng thực tế** trong [`FUNCTION_INVENTORY.md`](FUNCTION_INVENTORY.md):
- **Tested (Pass):** `58` (`61.7%`)
- **Broken (Fail):** `31` (`33.0%`)
- **Blocked (Thiếu Playwright/Firefox/axe/Lighthouse/Video):** `3` (`3.2%`)
- **Not tested đầy đủ trong Browser E2E (Skill Upgrade SP click, Quiz 60s timeout, `/lex-raid/sessions/{id}/sync`):** `2` (`2.1%`)

Phân tách minh bạch các tầng kiểm chứng:
- **Local QA (Browser CDP Chrome + Edge trên `127.0.0.1:18090`):** **EXECUTED — PHÁT HIỆN 24 BUGS (7 P1, 10 P2, 7 P3)**.
- **Unit PASS:** **44/44 PASS** (Java 21 JUnit).
- **SQL Integration PASS:** **3/3 PASS** (`GamifiedLearningPlatform_P6_Test`).
- **Browser E2E PASS:** **PARTIAL / FAIL** — Chặng Học & Quiz SQL & Recall Toast PASS; Chặng Mini-game Memory, Lex Raid Skill Combat & Error-Recovery Retry FAIL.
- **Visual QA PASS:** **PARTIAL / FAIL** — Đẹp ở Desktop Home/Quiz/Volcard default; FAIL ở Mobile clipping `320–390px`, Hover `#volcardRecallBtn` contrast, Long-name navbar overflow.
- **Production Verified:** **NOT VERIFIED / KHÔNG TỒN TẠI BẢN P2 TRÊN PROD** (`Vercel` hiện chỉ chạy `demo-static`).
- **NOT TESTED / BLOCKED:** Firefox 153 E2E, WebKit, `@axe-core/playwright` full ruleset, `lighthouse` CLI 4G Mobile score, Video `.webm` capture.
