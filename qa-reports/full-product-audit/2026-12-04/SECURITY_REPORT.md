# Lex Raid — Security & Reliability Audit Report (2026-12-04)

> Thực hiện: Automated HTTP/CDP Security Checks + Java 21 `JwtSecurityTest`/`DatasourceSafetyTest` + Code/SQL Inspection trên `GamifiedLearningPlatform_P6_Test`. Zero secrets logged.

---

## 1. Bảng tổng hợp kết quả kiểm thử Security

| Check ID | Hạng mục | Kết quả | Mức độ | Bằng chứng thực nghiệm |
|---|---|---|---|---|
| **SEC-001** | JWT Invalidation after Logout | **FAIL** | **P1** | `audit_followup_verify.mjs` (`FU-SEC-001-REAL`): Sau `POST /api/v1/auth/logout` (`200 OK`), dùng lại đúng token cũ gọi `GET /api/v1/auth/me` → **`200 OK`**, `GET /api/v1/progression` → **`200 OK`**. `AuthController.logout()` chỉ trả phản hồi tĩnh, không có token blacklist/denylist hay token version check. |
| **SEC-005** | Account Status `BANNED` Enforcement | **FAIL** | **P1** | `audit_followup_verify.mjs` (`FU-SEC-005-BANNED-USER`): User QA `id=53` được set `status = 'BANNED'` trong `GamifiedLearningPlatform_P6_Test.dbo.users`. `POST /api/v1/auth/login` vẫn trả **`200 OK`** và cấp JWT mới; JWT của tài khoản `BANNED` gọi `GET /api/v1/auth/me` & `POST /api/v1/quiz/sessions/start` đều trả **`200 OK`**. `AuthServiceImpl` & `JwtAuthenticationFilter` không kiểm tra `user.getStatus()`. |
| **SEC-002** | Open Redirect (`returnTo`) | **PASS** | — | Điều hướng `/app/auth?returnTo=//evil.com` rồi đăng nhập thành công trên Chrome → trình duyệt chuyển hướng an toàn về `http://127.0.0.1:18090/ui/src/pages/home.html`, chặn redirect ra domain ngoài. |
| **SEC-403** | Cross-User Data Isolation (IDOR) | **PASS** | — | `FU-SEC-403-REAL` & `P2VolcardQuizIntegrationTest`: User 1 dùng JWT hợp lệ gọi `GET /api/v1/account/loadout?userId=<user2>` → **`403 Forbidden`**; `POST /api/v1/quiz/sessions/start` với `userId=<user2>` → **`403 Forbidden`** (`SecurityPrincipalUtils` xác thực principal khớp ID). Backend log ghi nhận `SecurityException`. |
| **SEC-XSS** | Stored/Reflected XSS qua `displayName` | **PASS (Escaped)** / **P2 Hygiene** | **P2** | Đăng ký user `id=51` với `displayName` chứa `QA Hero <img src=x onerror=window.__XSS=1>`. Backend & DB chấp nhận lưu raw payload (không sanitize/reject ở input validation), nhưng toàn bộ frontend (`home`, `account`, `volcard`, `quiz`, `minigame`) render an toàn bằng text escaping (`escapeHtml` / `textContent`), `window.__XSS` luôn `false`. Tuy nhiên chuỗi dài làm tràn thanh điều hướng và che nút `Đăng xuất`. |
| **SEC-LS-JWT** | Lưu JWT trong `localStorage` | **WARNING** | **P2** | Token được lưu ở `localStorage` (bất kỳ JS nào trên origin đều đọc được qua `window.appApi?.getAuth?.()` hoặc `localStorage`), phù hợp thiết kế SPA hiện tại nhưng gia tăng tác động nếu phát sinh XSS. Nên đánh giá `HttpOnly; SameSite=Lax` cookie ở P3/Production. |
| **SEC-JWT-UNIT** | Expired / Invalid / Missing Secret / Prod Profile | **PASS** | — | `JwtSecurityTest` (3/3 PASS) + `JRN-C-TAMPERED-JWT` trên browser: JWT bị sửa 5 ký tự cuối khiến `/app/account` tự xóa token hỏng khi gặp `401`. |
| **SEC-DB-GUARD** | Database Safety Guard | **PASS** | — | `DatasourceSafetyTest` (2/2 PASS) + `DatasourceSafetyPostProcessor`: Khẳng định runtime luôn kết nối `GamifiedLearningPlatform_P6_Test`, fail-fast nếu trỏ DB non-test khi `APP_ALLOW_NON_TEST_DB=false`. |
| **SEC-REPLAY-QUIZ** | Duplicate Submit / Double Click Quiz | **PASS** | — | `doubleSubmitReqs=1` khi double-click nút xác nhận câu Quiz; `QuizServiceImpl` chặn nộp lặp. |
| **SEC-RATE-LIMIT** | API Rate Limiting | **NOT IMPLEMENTED** | **P3** | Không phát hiện filter rate-limit ở tầng Spring Boot cho `/auth/login`, `/auth/register` hay AI/game endpoints; phụ thuộc WAF/reverse proxy bên ngoài khi lên Production. |
| **SEC-HEADERS** | Security HTTP Headers & Secrets Scan | **PASS (Scan)** / **WARN (Headers)** | **P2** | Workspace scan (`test_security_scanner.py` 13/13 PASS; `git_security_scanner.inspect_line` 0 secret thật). Local Spring Boot phục vụ `/404.html` trả `401`; chưa cấu hình CSP header chặt trên Spring Boot nếu tách khỏi Vercel. |

---

## 2. Kết luận Reliability & Concurrency

- **Offline / HTTP 500 handling:** Volcard chuyển sang Demo offline trung thực kèm nút `Thử lại`; Quiz khi lỗi `500` **không** cấp XP giả nhưng **kẹt trạng thái nút `"ĐANG KHỞI TẠO..."`** (bug UI `busy-lock`).
- **Session Race / Long Session:** Đang chờ `audit_journeyd_check.mjs` xác nhận kết quả Journey D (`swPage`) vào báo cáo tổng hợp; Journey E (11 lượt điều hướng liên tiếp) ghi nhận `0` uncaught exceptions, `0` duplicate `#rpgXpToast` DOM nodes, JS Heap dao động `0.81 MB – 6.67 MB`.
