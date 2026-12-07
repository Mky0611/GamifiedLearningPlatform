# Lex Raid — P3 Change Control & File Inventory (2026-12-04)

> **Git Baseline:** Branch `feature/p4b3-rpg-combat-learning`, remote HEAD `7c797a8fcee1b0270553ab49666aabc25b500132`. Toàn bộ 12 modified files + untracked P2 baseline được bảo tồn nguyên vẹn.

---

## 1. File mã nguồn mới thêm trong đợt P3 (Backend, SQL Migration, Tests)

| File | Mục đích | Liên quan Bug |
|---|---|---|
| [`docs/sql/P3_SECURITY_MIGRATION_UP.sql`](../../../docs/sql/P3_SECURITY_MIGRATION_UP.sql) | Tạo bảng `dbo.revoked_jwt_tokens` (idempotent, transactional) lưu `jti`, `user_id`, `expires_at`, `revoked_at`, `reason` | `BUG-003` |
| [`docs/sql/P3_SECURITY_MIGRATION_ROLLBACK.sql`](../../../docs/sql/P3_SECURITY_MIGRATION_ROLLBACK.sql) | Rollback đối xứng (`DROP TABLE IF EXISTS dbo.revoked_jwt_tokens`) | `BUG-003` |
| [`src/main/java/org/example/entity/RevokedJwtToken.java`](../../../src/main/java/org/example/entity/RevokedJwtToken.java) | Entity JPA ánh xạ bảng `dbo.revoked_jwt_tokens` (múi giờ UTC) | `BUG-003` |
| [`src/main/java/org/example/repository/RevokedJwtTokenRepository.java`](../../../src/main/java/org/example/repository/RevokedJwtTokenRepository.java) | Repository truy vấn `existsById(jti)` & dọn token hết hạn `deleteExpiredTokens(...)` | `BUG-003` |
| [`src/test/java/org/example/security/P3SecurityUnitTest.java`](../../../src/test/java/org/example/security/P3SecurityUnitTest.java) | Unit test cho `jti`, persist logout revocation, filter `401`/`403` & chặn login non-`ACTIVE` | `BUG-003`, `BUG-004` |
| [`src/test/java/org/example/P3SecurityIntegrationTest.java`](../../../src/test/java/org/example/P3SecurityIntegrationTest.java) | SQL Server Integration Test xác minh logout persistence & `BANNED` login/mid-session ban | `BUG-003`, `BUG-004` |
| [`src/test/java/org/example/P3RpgIntegrationTest.java`](../../../src/test/java/org/example/P3RpgIntegrationTest.java) | SQL Server Integration Test cho `ViewController` `302` query string, Stage 6 Practice, `/cast-skill` & `guess-core-word` | `BUG-001`, `BUG-002`, `BUG-007` |

---

## 2. File được sửa trong đợt P3

| File | Phạm vi chỉnh sửa | Liên quan Bug |
|---|---|---|
| [`src/main/java/org/example/security/JwtTokenService.java`](../../../src/main/java/org/example/security/JwtTokenService.java) | Thêm `"jti"` UUID vào JWT payload; bổ sung `ParsedJwtToken` & `parseTokenDetails()` | `BUG-003` |
| [`src/main/java/org/example/repository/UserRepository.java`](../../../src/main/java/org/example/repository/UserRepository.java) | Bổ sung `findStatusByUserId(userId)` phục vụ kiểm tra trạng thái real-time ở Security Filter | `BUG-004` |
| [`src/main/java/org/example/service/AuthService.java`](../../../src/main/java/org/example/service/AuthService.java) | Khai báo `logout(String authorizationHeader)` | `BUG-003` |
| [`src/main/java/org/example/service/AuthServiceImpl.java`](../../../src/main/java/org/example/service/AuthServiceImpl.java) | Enforce `ensureActiveAccount(user)` tại `login()` & `getCurrentSession()`; triển khai `logout()` lưu `jti` vào `revoked_jwt_tokens` | `BUG-003`, `BUG-004` |
| [`src/main/java/org/example/controller/AuthController.java`](../../../src/main/java/org/example/controller/AuthController.java) | Nối `@RequestHeader("Authorization")` vào `/logout`; bổ sung `@ExceptionHandler(SecurityException.class)` trả `403` | `BUG-003`, `BUG-004` |
| [`src/main/java/org/example/security/JwtAuthenticationFilter.java`](../../../src/main/java/org/example/security/JwtAuthenticationFilter.java) | Kiểm tra `revokedJwtTokenRepository` (`401`) & `userRepository.findStatusByUserId` (`403 ACCOUNT_INACTIVE`), giữ constructor 2 tham số cho unit test cũ | `BUG-003`, `BUG-004` |
| [`src/main/java/org/example/controller/ViewController.java`](../../../src/main/java/org/example/controller/ViewController.java) | Thêm `redirectWithQuery()` giữ nguyên raw query string và parameter map trên mọi route `/` và `/app/*` | `BUG-002` |
| [`src/test/java/org/example/P61SqlServerIntegrationTest.java`](../../../src/test/java/org/example/P61SqlServerIntegrationTest.java) | Cập nhật assertion sau `/logout` kiểm tra replay `401` + re-login lấy token mới cho các bước sau | `BUG-003` |
| [`src/main/resources/FrontEnd/assets/js/api.js`](../../../src/main/resources/FrontEnd/assets/js/api.js) | Gửi `Authorization: Bearer` tại `performLogout()`; auto clear auth & phát `glp:auth-changed` khi gặp `401` hoặc `403 ACCOUNT_INACTIVE` | `BUG-003`, `BUG-004` |
| [`src/main/resources/FrontEnd/assets/js/raid-registry.js`](../../../src/main/resources/FrontEnd/assets/js/raid-registry.js) | Bổ sung Stage 6 (`Lab Abyss`) vào `CHAPTER_STAGES` | `BUG-002` |
| [`src/main/resources/FrontEnd/assets/js/progression-store.js`](../../../src/main/resources/FrontEnd/assets/js/progression-store.js) | Khởi tạo key stage `6` trong default `chapterProgress` | `BUG-002` |
| [`src/main/resources/FrontEnd/assets/js/account.js`](../../../src/main/resources/FrontEnd/assets/js/account.js) | Dùng `?stageId=` chuẩn & bổ sung nút `Luyện tập` (`mode=practice`) trên Chapter Map cho stage khóa | `BUG-002` |
| [`src/main/resources/FrontEnd/assets/js/minigame.js`](../../../src/main/resources/FrontEnd/assets/js/minigame.js) | Đọc `mode=practice` khi boot, fetch `/stages` động, bỏ `[5,4,3,2,1]`, mở khóa Skill Bar nối `/cast-skill`, sửa `finishGame` → `triggerBossDeathAndVictory()`, re-render skill bar ở `finally`, chỉ tăng `coreGuess` khi đoán đúng | `BUG-001`, `BUG-002`, `BUG-007` |
| [`src/main/resources/FrontEnd/assets/js/games-lite.js`](../../../src/main/resources/FrontEnd/assets/js/games-lite.js) | Sửa `mountMemory()` nối đủ `matchesId`, `timerId`, `stateId`, `resetBtnId` + dọn timer/timeout; sửa `startBackendSession()` đưa `renderIntro()` vào `finally` sau `startingBusy = false` | `BUG-005`, `BUG-006` |

*(Toàn bộ file P2 đang modified trước P3 như `volcard.*`, `quiz.html`, `home.js`, `auth.js`, `application*.properties` đều được giữ nguyên tương thích 100%.)*
