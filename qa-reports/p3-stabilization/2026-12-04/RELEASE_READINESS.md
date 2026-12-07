# Lex Raid — Release Readiness Assessment Post-P3 (2026-12-04)

## Phán quyết tổng thể
- **Local / Staging (`GamifiedLearningPlatform_P6_Test`):** **GO FOR P2 POLISH / STAGING** — Toàn bộ 7 lỗi P1 blockers đã được vá tận gốc, bảo vệ bằng Unit Test + SQL Server Integration Test + Live Chrome/Edge E2E kèm Restart Persistence.
- **Public Production Release:** **HOLD — CHƯA PHÁT HÀNH NGAY LÊN PRODUCTION** cho đến khi hoàn tất các điều kiện dưới đây:
  1. Dọn dữ liệu rác Staging (`BUG-008`: tắt 14 `STAGE_TEST_07..20`, chuẩn hóa bộ Quiz tiếng Anh/CEFR thay vì 1 bộ testing duy nhất).
  2. Xử lý các lỗi P2 UX/UI, Performance & Ledger quan trọng trước Production: `BUG-009` (hover contrast `#volcardRecallBtn`), `BUG-010` (clipping & touch target `<40px` trên mobile `320–430px`), `BUG-011` (`CLS = 0.2847` trên `/app/minigame`), `BUG-013` (`dbo.reward_transactions` ledger khi nhận thưởng Quiz), `BUG-014` (`account.js` listener `glp:auth-changed`), `BUG-015` (cắt text tên dài trên navbar + validate độ dài DTO), `BUG-016` (`/robots.txt`, `/sitemap.xml`, `/404.html`), `BUG-017` (`Escape` modal & `aria-label`).
  3. DBA chạy `docs/sql/P6_1_MIGRATION_UP.sql` và `docs/sql/P3_SECURITY_MIGRATION_UP.sql` theo quy trình có backup trước khi deploy backend Production.
  4. Triển khai bản build P2+P3 lên môi trường deploy thật (hiện Vercel vẫn đang ở `demo-static`) và thực hiện smoke test post-deploy.
