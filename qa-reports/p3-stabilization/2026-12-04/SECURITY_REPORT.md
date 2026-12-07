# Lex Raid — Security Verification Report Post-P3 (2026-12-04)

> Kiểm thử độc lập bằng Unit Test (`P3SecurityUnitTest`, `JwtSecurityTest`, `DatasourceSafetyTest`), SQL Integration Test (`P3SecurityIntegrationTest`, `P61SqlServerIntegrationTest`), và Real Chrome CDP + Backend Process Restart trên `GamifiedLearningPlatform_P6_Test`.

---

## 1. Kiến trúc Thu hồi Token & Kiểm tra Trạng thái Tài khoản

- **Phương án được chọn cho `BUG-003` (`SEC-001`):** **Persistent JWT Denylist theo `jti` trong SQL Server (`dbo.revoked_jwt_tokens`)** kết hợp giữ nguyên cơ chế stateless HMAC-SHA256 cho token hợp lệ chưa thu hồi.
  - **Lý do kỹ thuật:** Đáp ứng bắt buộc tính bền vững qua quá trình restart backend / multi-instance mà không phát sinh breaking change cho bảng `dbo.users` hiện có.
  - **Cơ chế:**
    1. `JwtTokenService.generateTokenWithTtl()` gắn claim `"jti"` là `UUID.randomUUID()` duy nhất cho mọi JWT phát hành.
    2. `JwtTokenService.parseTokenDetails()` xác thực chữ ký HS256 & `exp`, trả về `ParsedJwtToken(principal, jti, expiresAt)`.
    3. `AuthController.logout(@RequestHeader("Authorization"))` -> `AuthServiceImpl.logout()` ghi `(jti, user_id, expires_at, revoked_at, reason='LOGOUT')` vào `dbo.revoked_jwt_tokens` (tính múi giờ UTC khớp `hibernate.jdbc.time_zone=UTC`), đồng thời dọn bản ghi hết hạn quá 5 phút.
    4. `JwtAuthenticationFilter` truy vấn `revokedJwtTokenRepository.existsById(jti)` -> nếu có (hoặc thiếu `jti`) trả **HTTP `401 Unauthorized`**.
    5. Frontend `api.js:performLogout()` gửi `Authorization: Bearer <accessToken>` tới `POST /api/v1/auth/logout`, xóa `localStorage`, cập nhật navbar và phát event `glp:auth-changed`.

- **Cơ chế cho `BUG-004` (`SEC-005`):**
  1. `AuthServiceImpl.login()` kiểm tra mật khẩu trước (tránh user-status enumeration khi sai mật khẩu), sau đó kiểm tra `"ACTIVE".equalsIgnoreCase(user.getStatus())`; tài khoản `BANNED`, `INACTIVE`, `PENDING_VERIFICATION` nhận **HTTP `403 Forbidden`** và **không được cấp JWT / không cập nhật `lastLoginAt`**.
  2. `AuthServiceImpl.getCurrentSession()` và `JwtAuthenticationFilter` truy vấn live status `userRepository.findStatusByUserId(userId)` — nếu tài khoản bị chuyển sang `BANNED` giữa chừng khi đang giữ JWT còn hạn, `JwtAuthenticationFilter` xóa `SecurityContextHolder` và trả **HTTP `403 Forbidden`** kèm JSON `{"success":false,"errorCode":"ACCOUNT_INACTIVE",...}`.
  3. Frontend `api.js` tự động đăng xuất local & báo toast khi nhận `401` hoặc `403` có `errorCode === 'ACCOUNT_INACTIVE'`.

---

## 2. Bảng kết quả Security hậu P3

| Check ID | Hạng mục | Baseline (04/12 trước) | Sau P3 | Bằng chứng xác minh |
|---|---|---|---|---|
| **SEC-001 (`BUG-003`)** | JWT invalidation on logout + restart persistence | FAIL (`200 OK`) | **PASS (`401`)** | `P3SecurityUnitTest`, `P3SecurityIntegrationTest.logoutRevokesTokenPersistentlyInSqlServerAndBlocksReplay`, `BUG-003-PRE-RESTART`, **`BUG-003-POST-RESTART` (`me=401, progression=401` sau restart Boot PID 22104 → 31096)**, SQL `dbo.revoked_jwt_tokens` (`user_id=78, reason='LOGOUT'`). |
| **SEC-005 (`BUG-004`)** | `BANNED` / Non-ACTIVE account enforcement | FAIL (`200 OK`) | **PASS (`403`)** | `P3SecurityUnitTest`, `P3SecurityIntegrationTest.bannedAndNonActiveAccountsBlockedOnLoginAndMidSessionJwtRequests`, `BUG-004-BANNED-UI` (SQL `user_id=79 BANNED`, `preBanCheck status=403 errorCode=ACCOUNT_INACTIVE`, UI Login không lưu token). |
| **SEC-002** | Open Redirect (`returnTo`) | PASS | **PASS** | `auth.js:sanitizeReturnUrl()` giữ nguyên bảo vệ `//`, `%2f`, backslash, cross-origin. |
| **SEC-403** | Cross-user Ownership (IDOR) | PASS | **PASS** | `P61SqlServerIntegrationTest` (cross-user `progression` & `cast-skill` trả `403`), `P2VolcardQuizIntegrationTest`. |
| **SEC-DB-GUARD** | Guard DB non-test | PASS | **PASS** | `DatasourceSafetyTest` (2/2 PASS); DB gốc `GamifiedLearningPlatform` kiểm tra trực tiếp không có bảng `revoked_jwt_tokens`. |
| **SEC-SECRET-HYGIENE** | Zero leaked credentials | PASS | **PASS** | `test_security_scanner.py` (13/13 PASS); `logs/session_state.json` di chuyển ra `%TEMP%` & tự xóa; không lưu password/JWT thật trong repo. |
| **SEC-LS-JWT / RATE-LIMIT / XSS-LEN** | JWT in `localStorage`, no rate limiter, long displayName | WARNING / P2 / P3 | **OPEN (Out of P1 scope)** | Thuộc backlog P2/P3 nâng cao (`HttpOnly` cookie, WAF/Bucket4j, max length `RegisterRequest`). |
