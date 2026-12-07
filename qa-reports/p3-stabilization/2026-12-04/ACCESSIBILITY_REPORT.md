# Lex Raid — Accessibility Verification Post-P3 (2026-12-04)

> **Lưu ý phạm vi:** Trong đợt P3 Stabilization, kiểm tra A11y thực hiện bằng `audit_contrast_chromium.js` (34 views) + `verify_seo.js` + kiểm tra trực quan 12 screenshots P3 (`01..12`). Bộ quét DOM full Axe / keyboard tab matrix chi tiết giữ tham chiếu từ đợt Audit `2026-12-04` do các file CSS/HTML ngoài phạm vi 7 P1 bugs không thay đổi.

---

## 1. Kết quả kiểm tra thực chạy hậu P3
- **Chromium Scoped Contrast Audit (`audit_contrast_chromium.js`):** **`34/34` views `issues=0`** across `home`, `volcard`, `quiz`, `memory`, `speed-math`, `code-puzzle`, `account` (tất cả 5 tabs), `auth`, `minigame` ở các chế độ Daylight / Moonlight / Combat.
- **Tương phản vùng sửa P3 (quan sát trực quan trên screenshots):**
  - Banner lỗi `Simulated Quiz 500 Server Error` và `Tai khoan da bi khoa (BANNED)` sử dụng nền hồng nhạt với chữ đỏ đậm dễ đọc.
  - Skill Bar chips, nút `CHƠI LẠI` trên Memory và toast `SERVER SKILL` đạt độ rõ nét cao.
  - Nút `disabled` trên các thẻ Memory đã ghép (`solved.has(index)`) và nút Skill khi hết điều kiện giữ `disabled` rõ ràng trong DOM.

---

## 2. Vấn đề Accessibility P2 vẫn còn mở (Đã định danh trước đó, chưa sửa trong P3)
1. **BUG-017:** Modal `#bossInfoModal` chưa đóng bằng phím `Escape`; `.password-toggle` trên `/app/auth` thiếu `aria-label`; `#mathAnswer` trên `/app/speed-math` thiếu `<label>`/`aria-label`; lệch bậc heading ở `volcard` (`h2 -> h1`) và `minigame` (`h1 -> h3`).
2. **BUG-009:** Hover trạng thái `.pixel-btn--emerald:hover` trên `#volcardRecallBtn` cần giữ màu tương phản tối thiểu 4.5:1.
3. **BUG-010:** Một số touch target trên mobile `< 40x40px`.
4. **WCAG Certification Status:** Chưa chạy `@axe-core/playwright` hoặc screen reader thực (NVDA/VoiceOver) — giữ nguyên kết luận chưa cấp chứng nhận WCAG đầy đủ.
