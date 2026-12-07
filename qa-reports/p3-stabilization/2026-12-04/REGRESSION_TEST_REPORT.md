# Lex Raid — P3 Regression Execution Report (2026-12-04)

> Mọi kết luận PASS/FAIL dưới đây phân tách rạch ròi theo từng lớp kiểm thử và chỉ ghi nhận kết quả từ lệnh thực thi thực tế sau lần chỉnh sửa code cuối cùng.

---

## 1. Local Static & Tool Verification
- **JS Syntax (`node --check`):** `0` errors trên `api.js`, `minigame.js`, `progression-store.js`, `raid-registry.js`, `account.js`, `games-lite.js`.
- **Static P4-B Suite (`python src/main/resources/tools/test_p4b_verification.py`):** **43/43 PASS** (exit `0`).
- **Case Sensitivity & Assets (`python src/main/resources/tools/check_case_sensitivity.py`):** **544 files indexed, 134 Phaser URLs, 0 missing, 0 case mismatches** (exit `0`).
- **Security Scanner Unit Tests (`python src/main/resources/tools/test_security_scanner.py`):** **13/13 OK** (exit `0`).
- **SEO Check (`node src/main/resources/tools/verify_seo.js`):** **PASS** (11 routes + sitemap + robots + 404 + JSON-LD + og:image, exit `0`).
- **Chromium Contrast Audit (`node src/main/resources/tools/audit_contrast_chromium.js`):** **34/34 views `issues=0`** (`home`, `volcard`, `quiz`, `memory`, `speed-math`, `code-puzzle`, `account` 5 tabs, `auth`, `minigame`, exit `0`).
- **Smoke Check (`python src/main/resources/tools/smoke_check.py`):** exit `1` (`0` JS syntax errors; giữ nguyên 4 cảnh báo parser tĩnh đã biết từ P2 về dynamic ID template trong `minigame.js` & `account.js`).

---

## 2. Java 21 Unit & SQL Server Integration (`mvn -B test`, `RUN_P61_SQL_IT=true`)
- **Kết nối DB kiểm thử:** `GamifiedLearningPlatform_P6_Test` (bảo vệ bởi `DatasourceSafetyPostProcessor`, `APP_ALLOW_NON_TEST_DB=false`).
- **Tổng hợp kết quả Maven:** **53/53 PASS, Failures: 0, Errors: 0, Skipped: 0** (Exit `0`, thời gian chạy: `16.060 s`):
  - **Unit Tests (47/47):** `DatasourceSafetyTest` (2), `JwtSecurityTest` (3), `P3SecurityUnitTest` (3), `AccountProfileServiceTest` (3), `LexRaidGlobalLexiconTest` (8), `LexRaidP6CombatTest` (3), `LexRaidProgressionTest` (4), `MasteryServiceTest` (2), `ProgressionServiceTest` (5), `QuizProgressionTest` (5), `RpgProgressionServiceTest` (9).
  - **SQL Integration Tests (6/6):** `MainTests` (1), `P2VolcardQuizIntegrationTest` (1), `P3RpgIntegrationTest` (1), `P3SecurityIntegrationTest` (2), `P61SqlServerIntegrationTest` (1).

---

## 3. Real Browser E2E + Restart Persistence (`run_p3_browser_qa.ps1`)
- **Môi trường:** Spring Boot live `http://127.0.0.1:18090` (Instance #1 `PID 22104` → shutdown → DB update `BANNED` → Instance #2 `PID 31096` cùng ephemeral `APP_JWT_SECRET`).
- **Kết quả tổng (`logs/p3_browser_report.json`):** **13/13 PASS**, `800` HTTP requests, `0` unexpected 5xx, `0` unexpected console errors, `0` uncaught JS exceptions:
  1. `E2E-REG-HOME` — PASS (`user_id=78`, navbar sync).
  2. `BUG-003-PRE-RESTART` — PASS (`POST /logout` mang `Authorization: Bearer`, replay `/auth/me` & `/progression` = `401`).
  3. `BUG-003-POST-RESTART` — PASS (sau restart Boot PID 31096, replay token cũ vẫn `401` trên `/auth/me` & `/progression`).
  4. `BUG-004-BANNED-UI` — PASS (`user_id=79` `BANNED`: token pre-ban `403 ACCOUNT_INACTIVE`, UI login chặn với thông báo rõ & không lưu JWT).
  5. `P2-VOLCARD-REGRESSION` — PASS (tải thẻ SQL, lật thẻ, không tràn ngang desktop).
  6. `BUG-006-QUIZ-RECOVERY` — PASS (giả lập `500` tại `/quiz/sessions/start`, nút mở khóa `"Bắt đầu Khảo Hạch"` không kẹt `"Đang khởi tạo..."`).
  7. `P2-QUIZ-COMPLETE-SQL` — PASS (bấm thử lại không reload, hoàn thành `5/5` câu lưu SQL `game_session_id=230`, `+15 XP · +6 Xu`).
  8. `BUG-005-MEMORY` — PASS (`00:00 → 00:02 → 00:00`, `moves 0 → 1 → 0`, `Đang chờ → Đang chơi → Đang chờ`).
  9. `BUG-002-CAMPAIGN-GUARD` — PASS (`/app/minigame?qa=1&stageId=6` giữ query, chuyển an toàn Stage 1 kèm nút `Chơi Practice Stage 6`).
  10. `BUG-002-STAGE6-PRACTICE` — PASS (`/app/minigame?qa=1&stageId=6&mode=practice` giữ query sau `302`, mở `Lab Abyss` `Practice` gắn SQL session `203`).
  11. `BUG-007-WRONG-CORE` — PASS (`coreGuessValue=0`, `CORE_GUESS_COUNT 0/1` chưa done, `bossShield=5`).
  12. `BUG-001-SKILL-BAR` — PASS (`heavy_slash` `200 OK` 97ms MP `6→4`, `sacred_recovery` `200 OK` 98ms MP `4→2`, cooldown synced).
  13. `CROSS-BROWSER-EDGE` — PASS (`Lab Abyss` trên Microsoft Edge headless, `0` console errors, `0` page exceptions).

---

## 4. Production Verification
- **Vercel Production (`demo-static`):** **KHÔNG DEPLOY / KHÔNG XÁC MINH** trong đợt P3. Các sửa đổi P1/P2/P3 hiện chỉ mới xác minh trên môi trường local + `GamifiedLearningPlatform_P6_Test`.
