# Lex Raid — Performance & Stability Report Post-P3 (2026-12-04)

> **Dữ liệu đo trực tiếp hậu P3:** Chrome DevTools Protocol network logs từ `verify_p3_browser.mjs` (Spring Boot `127.0.0.1:18090` kết nối `GamifiedLearningPlatform_P6_Test`). Dữ liệu baseline CLS/LCP/Heap/FPS chi tiết các trang không sửa cấu trúc DOM dẫn chiếu từ đợt `2026-12-04` (ghi rõ không đo lại Lighthouse trong P3).

---

## 1. Chỉ số Runtime Network & Stability hậu P3 (`logs/p3_browser_report.json`)

| Chỉ số | Giá trị đo hậu P3 | Ghi chú |
|---|---:|---|
| **Tổng request mạng (Chrome Phase 2 E2E)** | **800** | Bao gồm `auth`, `volcard`, `quiz`, `memory`, `minigame` campaign + Stage 6 practice |
| **Unexpected 5xx Server Errors** | **0** | (Loại trừ 1 request `Quiz Start 500` được CDP cố tình giả lập để test `BUG-006`) |
| **Uncaught JS Page Exceptions** | **0** | Trên cả Phase 1 Chrome, Phase 2 Chrome và Microsoft Edge |
| **Unexpected Console Errors** | **0** | Không phát sinh lỗi tham chiếu hàm (như `finishGame is not defined` trước đây) |
| **Latency `POST /api/v1/lex-raid/sessions/203/cast-skill` (`heavy_slash`)** | **97 ms** | Payload `415 bytes`, HTTP `200 OK` |
| **Latency `POST /api/v1/lex-raid/sessions/203/cast-skill` (`sacred_recovery`)** | **98 ms** | Payload `415 bytes`, HTTP `200 OK` |
| **Tài nguyên/Timer Leak Check (`BUG-005`)** | **CLEAN** | `mountMemory()` dọn `window.clearInterval(timerInterval)` và `window.clearTimeout(pendingFlipTimer)` khi reset hoặc unmount DOM |

---

## 2. Đánh giá hiệu năng các tác vụ bổ sung trong P3
- **Kiểm tra DB trong `JwtAuthenticationFilter` (`BUG-003` + `BUG-004`):** Mỗi request có Bearer JWT phát sinh 1 truy vấn `existsById(jti)` trên `dbo.revoked_jwt_tokens` (PK index) và 1 truy vấn `findStatusByUserId(userId)` trên `dbo.users` (PK index). Trong bài test loopback E2E, độ trễ API vẫn duy trì mức thấp (~31–52 ms cho một action full transactional JPA `castSkill`). Để giảm tải ở traffic cao khi lên Production, có thể cân nhắc short-TTL caffeine cache kết hợp eviction hoặc `token_version` trong P4 nếu tải DB tăng cao.
- **Baseline CLS & Bundle Backlog (`BUG-011` — giữ mở):** Các điểm hiệu năng P2 từ audit trước (`CLS = 0.2847` trên `/app/minigame`, tải `phaser.min.js` ~1.14 MB trên `/app/account`) chưa nằm trong phạm vi sửa P3 và cần xử lý ở đợt P2 Optimization.
