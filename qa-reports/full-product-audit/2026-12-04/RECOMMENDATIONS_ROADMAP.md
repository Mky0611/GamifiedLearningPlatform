# Lex Raid — Benchmark Comparison & Improvement Roadmap (2026-12-04)

---

## 1. Competitive Benchmark Comparison

> **Nguyên tắc đánh giá:** So sánh theo tiêu chí chức năng và chất lượng sản phẩm EdTech + Gamification phổ biến (`Duolingo`, `Quizlet`, `Kahoot!`), phân tách rõ **Dữ liệu đo tự động** vs **Đánh giá định tính của Reviewer**. Không sao chép giao diện và không đánh giá Lex Raid ngang bằng chỉ dựa trên cảm quan.

| Tiêu chí tham khảo | Nền tảng tham chiếu | Lex Raid hiện tại (Quan sát thực tế) | Benchmark Expectation | Khoảng cách (Gap) | Ưu tiên |
|---|---|---|---|---|---|
| **Learning Loop & Spaced Review** | **Quizlet / Duolingo** | Có 2,098 từ trên 9 topics (`Volcard`), Flip 3D, TTS Web Speech và SQL Mastery Recall + Toast. | Có thuật toán lặp lại ngắt quãng (SRS), deck theo mục tiêu học, trạng thái `Chưa nhớ / Đang học / Thành thạo` rõ ràng, bài tập ghép nghĩa/nghe/viết đa dạng. | Có `user_word_mastery` & Recall 3 lựa chọn cơ bản nhưng chưa có lịch ôn tập SRS (due date), còn topic `Japanese` lạc chỗ & nhiều từ chưa gán CEFR. | **Should-have** |
| **Quiz & Live Engagement** | **Kahoot! / Duolingo** | Giao diện RPG đẹp, RPG XP Toast thật từ SQL, chặn double-submit (`1` req). | Kho câu hỏi phong phú theo từng chủ đề/cấp độ; giải thích từng câu đúng/sai kèm ví dụ; phục hồi ngay khi rớt mạng. | Mới có **1 bộ 5 câu (`Basic quiz questions for testing.`)**; lỗi 500 làm kẹt nút `"ĐANG KHỞI TẠO..."`. | **Must-have** |
| **Gamified Core Loop & Skill Combat** | **RPG Educational Games** | Arena Phaser 60.2 FPS, cốt truyện Stage/Boss đẹp, word-board 4×6/5×5 hoạt động ở Stage 1. | Kỹ năng nhân vật dùng được trong trận thực tế, màn chơi mở nối tiếp trơn tru, luật thắng/thua/mục tiêu minh bạch 100%. | Toàn bộ Skill Bar khóa cứng `BACKEND_LOCKED` dù server có API; Stage 6 bị khóa về Stage 1 & query string rơi khi redirect; đoán sai core word vẫn tích xanh `1/1`. | **Must-have** |
| **Onboarding & "What's Next?" Guidance** | **Duolingo** | Trang Home giải thích ngắn gọn gameplay, cho phép Guest chơi thử ngay hoặc mở Quick Auth modal. | Sau khi đăng ký hoặc hoàn thành Quiz/Raid, hệ thống dẫn dắt bước tiếp theo rõ ràng (Daily Goal, nhiệm vụ kế tiếp). | Người dùng sau khi xong Quiz 5/5 không có quiz tiếp theo để làm; Mini-games `Memory/Math/Code` tách rời hoàn toàn khỏi XP/tiến trình. | **Should-have** |
| **Retention (Streak, Daily Tasks, Ledger)** | **Duolingo** | Có cột `streak_days`, `xp_total`, `coins`; DB đã tạo sẵn schema `daily_challenges`, `achievements`, `reward_transactions`. | Streak được cập nhật theo hoạt động hằng ngày có thưởng bảo toàn; người chơi xem được lịch sử nhận EXP/Xu minh bạch. | `dbo.reward_transactions` trống khi nhận XP Quiz; Daily Challenge & Achievements chưa hoạt động trong gameplay. | **Should-have** |
| **Mobile Experience & Core Web Vitals** | **Standard Web App** | Desktop `1024px–1920px` cân đối; `Home/Volcard/Quiz` mobile `scrollWidth=iw`. | Zero clipping ở `320px+`, touch target ≥ `44×44px`, `CLS < 0.1`, không tải asset 1MB+ không dùng tới. | Mobile `320–430px` cắt chip class ở `Home` & skill strip ở `Minigame`; **39 nút nhỏ** `< 40px` trên `Minigame`; `CLS = 0.2847` (Minigame); `Account` tải thừa `1.2MB Phaser`. | **Must-have** |
| **Auth Security & Operational Readiness** | **Production Web App** | Cross-user `403` tốt, `returnTo` an toàn, Fail-fast DB guard hoạt động. | Logout vô hiệu hóa JWT, chặn tài khoản `BANNED`, rate-limit login, CSP/HSTS, backup/monitoring & privacy policy rõ ràng. | Còn mở `SEC-001` (JWT sống sau logout), `SEC-005` (`BANNED` vẫn login/gọi API 200), thiếu Privacy/Terms & error tracking Production. | **Must-have** |

---

## 2. Roadmap Cải Thiện Chi Tiết (3 Nhóm Khuyến Nghị)

### Nhóm 1 — Những gì đang làm tốt và NÊN GIỮ
1. **Bản sắc Pixel Fantasy RPG nhất quán & cuốn hút:** Hệ thống sprite Phaser (`60.2 FPS`), 2 chủ đề Daylight/Moonlight ở 8 trang phụ trợ, bộ RPG XP Toast gắn xác nhận SQL Server thật (`quiz_completed_xp_toast_1366.png`, `volcard_recall_xp_toast.png`).
2. **Kiến trúc Backend Authority + Safety Guard rõ ràng:** Chấm điểm Quiz/Lex Raid/Recall trên server (`SecurityPrincipalUtils` chặn IDOR `403`, `DatasourceSafetyPostProcessor` bảo vệ DB gốc, double-submit protection).
3. **Nền tảng Static Verification & Regression Tests sẵn có:** Bộ unit JUnit `44/44 PASS`, SQL Integration `3/3 PASS`, contrast & SEO tooling hoạt động tốt.

### Nhóm 2 — Bắt buộc sửa trước khi qua P3 / Production (**Must-have**)
1. **Mở khóa hệ thống Skill & Spell Combat thật trong `minigame.js` (`BUG-001`):** Kết nối Skill Bar với `POST /api/v1/lex-raid/sessions/{id}/cast-skill` để biến lời hứa "Tung kỹ năng RPG" trên trang Home thành sự thật.
2. **Sửa triệt để Routing & Stage Unlock (`BUG-002`, `BUG-008`):** Bảo toàn query string trong `ViewController.java`, bỏ hardcode `[5,4,3,2,1]` ở `minigame.js`, vô hiệu hóa 14 `STAGE_TEST_07..20` khỏi danh sách Stage active, sửa bug objective đoán sai core word (`BUG-007`).
3. **Đóng lỗ hổng Security `SEC-001` & `SEC-005` (`BUG-003`, `BUG-004`):** Chặn `BANNED` ở `AuthServiceImpl` & `JwtAuthenticationFilter`; thu hồi JWT/tokenVersion khi logout; thêm validation `displayName` & ellipsis navbar (`BUG-015`).
4. **Khôi phục Mini-game `Memory` & sửa trạng thái lỗi Quiz (`BUG-005`, `BUG-006`):** Wire `#memoryResetBtn`, timer, matches, state trong `games-lite.js`; reset nút Quiz `"ĐANG KHỞI TẠO..."` trong `finally` khi API lỗi 500.
5. **Sửa UI Mobile Clipping, Hover Contrast & CLS (`BUG-009`, `BUG-010`, `BUG-011`):** Fix `#volcardRecallBtn:hover` contrast, cho `.hero-class-strip` & `.skill-bar` wrap/scroll đẹp ở `320–430px`, giữ chỗ kích thước arena/board để hạ `CLS` dưới `0.1`, sửa A11y Modal Escape & labels (`BUG-017`).

### Nhóm 3 — Nâng Lex Raid lên tầm sản phẩm EdTech hoàn chỉnh (**Should-have / Nice-to-have / Future**)
- **Should-have (Hoàn thiện nội dung & vòng lặp P3):**
  - Bổ sung ít nhất **8–10 bộ Quiz thực tế** phân tầng theo chủ đề (`IT Core`, `Business`, `Environment`, `Science`, `CEFR A1–C1`) thay thế bộ `"Basic quiz questions for testing."`.
  - Làm sạch dữ liệu `Volcard` (gán CEFR cho phần `"Chưa gán"`, tách/gỡ `Japanese Basic Vocabulary`).
  - Ghi nhận lịch sử thưởng thống nhất vào `dbo.reward_transactions` (`BUG-013`) và thêm mục xem Lịch sử XP/Xu trong `Account`.
  - Đồng bộ trạng thái `Account` qua `glp:auth-changed` (`BUG-014`) và sửa `Speed Math` empty-submit + active nav cho 3 mini-games (`BUG-012`, `BUG-018`).
- **Nice-to-have (Tăng gắn kết & hiệu năng):**
  - Lazy-load `phaser.min.js` trên `/app/account` để giảm tải `1.2MB` cho người dùng chỉ xem hồ sơ.
  - Gán điểm XP/Nhiệm vụ ngày cho `Memory`, `Speed Math`, `Code Puzzle` (kèm giới hạn chống farm) để không tạo cảm giác mini-game "vô thưởng vô phạt".
  - Chuyển bộ kiểm thử sang Playwright chính thức (`@playwright/test`, `@axe-core/playwright`, `lighthouse` CI) để chạy được cả Chromium + Firefox + Video trace.
- **Future Roadmap (Khi chuẩn bị Launch công khai):**
  - Kích hoạt **Daily Challenges**, **Streak Freeze**, **Spaced Repetition (SRS)** cho `user_word_mastery`, **Seasonal Leaderboard** dựa trên `vw_latest_ranked_scores`.
  - Triển khai **Operational Readiness**: HTTP security headers (CSP, HSTS), rate limiting login/register, centralized error tracking (Sentry/OpenTelemetry), chính sách Privacy/Terms và đồng bộ bản Spring Boot + SQL full-stack lên môi trường Staging/Production (hiện Vercel vẫn chỉ phục vụ `demo-static`).
