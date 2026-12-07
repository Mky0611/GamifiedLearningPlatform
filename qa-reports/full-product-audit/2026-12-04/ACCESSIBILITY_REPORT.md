# Lex Raid — Accessibility (A11y) Audit Report (2026-12-04)

> **Phạm vi & Giới hạn công cụ:** `@axe-core/playwright` chưa được cài đặt trong môi trường audit read-only. Báo cáo kết hợp: (1) Chrome DevTools Protocol `Accessibility.getFullAXTree` trên tất cả 9 trang chính; (2) Kiểm tra tự động DOM WCAG 2.1 AA (`AXE_DOM_AUDIT_FN`); (3) Kiểm tra tương phản 34 góc nhìn (`audit_contrast_chromium.js`) + kiểm tra trực quan ảnh chụp; (4) Thử nghiệm thao tác bàn phím (`Tab`, `ArrowRight`, `Space`, `Escape`) và `prefers-reduced-motion: reduce`. **Không tuyên bố WCAG Certified** trước khi quét đầy đủ với `axe-core` và kiểm thử screen reader thật (NVDA/VoiceOver).

---

## 1. Bảng kết quả kiểm tra theo trang (`axe/a11y_audit.json`)

| Page | `lang` | AX Nodes | Unnamed Buttons (DOM) | Unlabeled Inputs | Missing `alt` | Heading Sequence | Dup IDs | Verdict |
|---|---|---:|---:|---:|---:|---|---|---|
| `/app/home` | `vi` | 479 | 0 | 0 | 0 | `1, 2, 3, 3, 3, 3, 3` | 0 | **PASS** |
| `/app/auth` | `vi` | 221 | **1** (`.password-toggle`) | 0 | 0 | `1, 2` | 0 | **FAIL** |
| `/app/account` | `vi` | 606 | 0 | 0 | 0 | `1, 2, 2` | 0 | **PASS** |
| `/app/volcard` | `vi` | 429 | 0 | 0 | 0 | **`2, 1`** (lệch thứ tự) | 0 | **WARN / FAIL** |
| `/app/quiz` | `vi` | 240 | 0 | 0 | 0 | `1, 2` | 0 | **PASS** |
| `/app/memory` | `vi` | 202 | 0 | 0 | 0 | `1, 2` | 0 | **PASS** |
| `/app/speed-math` | `vi` | 186 | 0 | **1** (`#mathAnswer`) | 0 | `1, 2` | 0 | **FAIL** |
| `/app/code-puzzle` | `vi` | 201 | 0 | 0 | 0 | `1, 2` | 0 | **PASS** |
| `/app/minigame` | `vi` | 551 | 0 | 0 | 0 | **`1, 3`** (nhảy bậc `h2`) | 0 | **FAIL** |

---

## 2. Chi tiết vi phạm & Hành trình bàn phím / Tương phản

1. **Modal Boss Info trên `/app/minigame` không đóng bằng phím `Escape` (`KBD-BOSS-MODAL-ESC` → FAIL):**
   - Mở `#bossInfoModal` từ `#bossInfoBtn`, nhấn `Escape` → modal vẫn mở (`bossOpen=true, openAfterEsc=true`), thiếu focus trap & trả focus về nút kích hoạt sau khi đóng.
   - Ngược lại, Quick Auth modal trên Home (`#rpgActiveModal`) đóng được bằng phím `Escape` (`FU-HOME-QUICK-AUTH-ESC` → PASS).
2. **Nút bấm & Input thiếu Accessible Name:**
   - `/app/auth`: Nút `.password-toggle` (biểu tượng con mắt hiện/ẩn mật khẩu) không có `aria-label` hay text ẩn (`unnamedButtons=1`). *(Lưu ý thêm: Quick Auth modal trên `/app/home` thiếu luôn nút bật/ẩn mật khẩu).*
   - `/app/speed-math`: Ô `#mathAnswer` chỉ có `placeholder="Nhập đáp án"`, không có `<label>` hay `aria-label` (`unlabeledInputs=1`).
3. **Cấu trúc Heading không tuần tự:**
   - `/app/volcard`: Sidebar trái dùng `<h2>` (`Chọn bộ kinh thư`) xuất hiện trong DOM trước `<h1>` chính (`Ôn tập từ vựng chuẩn CEFR & IT English`) → sequence `[2, 1]`.
   - `/app/minigame`: Nhảy thẳng từ `<h1>` (`Compiler Gate`) xuống `<h3>` (`headingSkips: 1 -> 3`).
4. **Lỗi Tương phản khi Hover trên Volcard (`volcard_recall_xp_toast.png`):**
   - Tool tĩnh `audit_contrast_chromium.js` báo `0` lỗi ở 34 trạng thái mặc định. Tuy nhiên kiểm tra trực quan khi con trỏ hover vào nút `#volcardRecallBtn` (`"KIỂM TRA GHI NHỚ (SQL)"`) cho thấy nền nút chuyển vàng sáng `#f6c344` trong khi chữ vẫn giữ **màu trắng `#ffffff`** (tương phản ước tính `< 2:1`, gần như tàng hình trên nền vàng).
5. **Touch Target Size trên Mobile (`320px / 360px / 390px`):**
   - `minigame`: có tới **`39` vùng bấm nhỏ hơn `40x40px`** ở `320px/360px` (`bossInfoBtn` `30×30`, `cycleBossPreviewBtn` `30×30`, `skillDeckToggle` cao `28px`, `raidSoundBtn` `34×34`, ô board/skill chip).
   - `home`: `14` mục `< 40px` (các chip class `height=28px`); `account`: `11` mục (`pixel-chip-btn` `height=34px`); `quiz` (`3px` link nút text cao `18px`).
6. **`prefers-reduced-motion: reduce` (PASS):**
   - Khi giả lập `Emulation.setEmulatedMedia('prefers-reduced-motion: reduce')`, Chrome ghi nhận `reducedMotionCssRules=2`, `animationDuration="0s"`, `transitionDuration="0s"` trên element được kiểm tra.
7. **Phím tắt Volcard (PASS):**
   - Trên `/app/volcard`, phím `ArrowRight` chuyển sang từ tiếp theo (`a` → `about`), nút/lệnh lật thẻ cập nhật trạng thái `.is-flipped` trơn tru.
