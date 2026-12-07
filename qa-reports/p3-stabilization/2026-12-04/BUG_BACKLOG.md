# Lex Raid — Prioritized Bug Backlog Post-P3 (2026-12-04)

> Trạng thái được cập nhật dựa trên kiểm thử thực nghiệm sau sửa lỗi P3 trên `GamifiedLearningPlatform_P6_Test`.

---

## Nhóm P1 — Critical Blockers (7/7 ĐÃ KHẮC PHỤC & XÁC MINH)

| Bug ID | Tiêu đề | Trạng thái sau P3 | Tóm tắt xác minh |
|---|---|---|---|
| **BUG-001** | Skill Bar & Phép Nguyên Tố bị khóa `BACKEND_LOCKED` trong trận thật | **CLOSED (VERIFIED)** | Mở khóa Skill Bar cho backend session, nối `/cast-skill` authoritatively, sửa re-render nút sau `guessCoreWord`/`submitWord` & `finishGame` → `triggerBossDeathAndVictory()`. Xác nhận 2x `POST .../cast-skill` HTTP `200`, MP `6→4→2`, `dbo.skill_cast_events` #17 & #18. |
| **BUG-002** | `ViewController` rơi Query String khi `302` & Frontend hardcode `[5,4,3,2,1]` khóa Stage 6 / Practice | **CLOSED (VERIFIED)** | `ViewController.redirectWithQuery()` giữ nguyên query string (`?qa=1&stageId=6&mode=practice` `302`); `minigame.js` đồng bộ `playMode` từ URL, load `/api/v1/lex-raid/stages` động, bổ sung Stage 6 (`Lab Abyss`) vào `raid-registry.js` & `progression-store.js`. |
| **BUG-003** | `SEC-001`: JWT cũ vẫn hợp lệ `200 OK` sau Logout | **CLOSED (VERIFIED)** | Thêm `jti` UUID + bảng SQL `dbo.revoked_jwt_tokens` + check tại `JwtAuthenticationFilter` + `api.js` gửi `Bearer` header. Replay `401` xác nhận cả trước và **sau restart Spring Boot**. |
| **BUG-004** | `SEC-005`: Tài khoản `status = 'BANNED'` vẫn Login & gọi API `200 OK` | **CLOSED (VERIFIED)** | Enforce `ACTIVE` ở `AuthServiceImpl.login()`, `getCurrentSession()`, và `JwtAuthenticationFilter` (`403 ACCOUNT_INACTIVE`). Đã test `BANNED` ở Unit, SQL IT và UI Chrome. |
| **BUG-005** | Memory Mini-game hỏng Reset, Timer, State & Matches | **CLOSED (VERIFIED)** | `games-lite.js:mountMemory()` nối đủ `matchesId`, `timerId`, `stateId`, `resetBtnId`, quản lý interval/timeout an toàn (`00:00 → 00:02 → 00:00`, `1 → 0`, `Đang chơi → Đang chờ`). |
| **BUG-006** | Quiz kẹt nút `"ĐANG KHỞI TẠO..."` vĩnh viễn khi Start API lỗi 500 | **CLOSED (VERIFIED)** | Đưa `renderIntro()` xuống block `finally` sau `startingBusy = false` trong `startBackendSession()`. Test CDP giả lập `500` → nút phục hồi bấm ngay → hoàn thành 5/5 SQL Quiz `#230`. |
| **BUG-007** | Đoán sai Core Word lại đánh dấu hoàn thành Objective `(1/1)` | **CLOSED (VERIFIED)** | Chỉ tăng `state.coreGuess` trong nhánh thành công; nhánh sai giữ `coreGuess=0`, cập nhật shield penalty (`+5`) & re-render objectives `0/1` chưa hoàn thành. |

---

## Nhóm P2 — Remaining Important UX/UI, Data, A11y & Performance Backlog (Chưa sửa trong P3 theo giới hạn scope)

| Bug ID | Mô tả tóm tắt | Trạng thái | Ghi chú |
|---|---|---|---|
| **BUG-008** | 14 stage rác `STAGE_TEST_07..20` `ACTIVE`, chỉ 1 Quiz Set, topic `Japanese` | **OPEN (P2)** | Chưa chỉnh sửa seed DB `P6_Test` để tránh sai lệch test tích hợp. |
| **BUG-009** | Hover `#volcardRecallBtn` nền vàng `#f6c344` chữ trắng `#ffffff` mất tương phản | **OPEN (P2)** | Thuộc P2 CSS polish (`volcard.css`). |
| **BUG-010** | Clipping chip hero Home & Skill Bar Minigame ở `320–430px` + touch target `<40px` | **OPEN (P2)** | Đã ghi nhận ở screenshot `11_minigame_mobile_390.png` (skill chip cuối cuộn/sát mép). |
| **BUG-011** | `CLS = 0.2847` trên `/app/minigame` + nạp thừa `phaser.min.js` trên `/app/account` | **OPEN (P2)** | Thuộc đợt tối ưu hiệu năng P2/Performance. |
| **BUG-012** | `Speed Math` nộp input rỗng tính là `0` + thiếu nút Chơi lại | **OPEN (P2)** | Thuộc `games-lite.js:mountMath()` (không chạm trong P3). |
| **BUG-013** | `dbo.reward_transactions` trống khi nhận thưởng Quiz | **OPEN (P2)** | `QuizServiceImpl` cộng `xp_total`/`coins`/`game_sessions` chuẩn, thiếu bảng ledger `reward_transactions`. |
| **BUG-014** | `Account` giữ tên user cũ trong sidebar DOM khi `logout()` tại chỗ & nhãn Demo tĩnh | **OPEN (P2)** | Đề xuất xử lý qua listener `glp:auth-changed` (event đã được P3 phát chuẩn ở `api.js`). |
| **BUG-015** | `displayName` dài tràn navbar desktop `1366px` + thiếu giới hạn kích thước ở DTO | **OPEN (P2)** | Thuộc P2 Navbar CSS & Bean Validation. |
| **BUG-016** | `/app/typography`, `/robots.txt`, `/sitemap.xml` tại root `Spring Boot`, `/404.html` `401` | **OPEN (P2)** | Đã giữ nguyên cấu hình `SecurityConfig` & `ViewController` chuẩn P1/P2. |
| **BUG-017** | A11y: `#bossInfoModal` `Escape`, `.password-toggle` `aria-label`, `#mathAnswer` label, heading order | **OPEN (P2)** | Thuộc đợt Accessibility P2 tiếp theo. |
