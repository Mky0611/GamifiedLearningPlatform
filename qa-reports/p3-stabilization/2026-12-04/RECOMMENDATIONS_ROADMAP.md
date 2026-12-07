# Lex Raid — Post-P3 Remediation Roadmap (2026-12-04)

## Trạng thái hoàn thành
- **Milestone P3.0 — 7 P1 Blockers:** **HOÀN TẤT 100%** (Security Token Revocation, `BANNED` Enforcement, ViewController Query + Stage 6 Practice, Server-Authoritative Skill Bar + `finally` Re-enable + `triggerBossDeathAndVictory`, Core Word Objective Accounting, Memory Reset/Timer/Matches, Quiz Start `500` Recovery).

---

## Lộ trình kế tiếp (P2 Polish -> Staging Freeze -> Production Release)

### Bước 1 — P2 UX/UI, A11y & Performance Sprint (Giải quyết 10 bug P2: `BUG-008`..`BUG-017`)
1. **CSS & Mobile (`BUG-009`, `BUG-010`, `BUG-015`):**
   - Sửa `.pixel-btn--emerald:hover` trên `#volcardRecallBtn` đảm bảo tương phản AA `>= 4.5:1`.
   - Chỉnh wrap/scroll Skill Bar và chip chọn Hero ở viewport `320–430px`, tăng `min-height: 44px` touch target.
   - Rút gọn `.nav-auth-pill` (`max-width: 190px; text-overflow: ellipsis`) + chặn ký tự `< >` & `@Size(max = 40)` ở DTO đăng ký.
2. **Data & Ledger Integrity (`BUG-008`, `BUG-013`, `BUG-012`):**
   - Dọn 14 bản ghi test `STAGE_TEST_07..20` sang `INACTIVE` trên staging; bổ sung bộ Quiz theo chủ đề CEFR.
   - Bổ sung `RewardTransactionRepository.save(...)` trong `QuizServiceImpl` đồng nhất audit trail.
   - Chặn submit input rỗng thành `0` trong `Speed Math` + thêm nút `"Chơi lại"`.
3. **Client Auth Sync, Routing Hygiene & Perf/A11y (`BUG-011`, `BUG-014`, `BUG-016`, `BUG-017`):**
   - Lắng nghe `glp:auth-changed` tại `account.js`; cập nhật badge SQL Live.
   - Đặt `min-height` / `aspect-ratio` cho `#raidPhaserMount` & `#boardGrid` để giảm `CLS` dưới `0.1`; lazy-load `phaser.min.js` trên `account.html`.
   - Bổ sung `Escape` đóng `#bossInfoModal`, `aria-label` cho `.password-toggle` & `#mathAnswer`, chuẩn hóa thứ tự `h1 -> h2 -> h3`.
   - Bổ sung forwarding `/robots.txt`, `/sitemap.xml`, `/app/typography` và permit `/404.html`.

### Bước 2 — Git Hygiene, Code Review & Triển khai Production
1. Tạo migration SQL clean chuẩn bị lên Staging/Production (chỉ chứa `P6_1` + `P3_SECURITY_MIGRATION_UP.sql` được review DBA).
2. Review commit toàn bộ thay đổi P2 + P3 theo từng PR sạch (không gộp file log tạm).
3. Chạy lại full CI (`mvn test`, static checks, browser E2E, `audit_contrast_chromium`, `@axe-core`) trước khi promote sang Vercel / Production backend.
