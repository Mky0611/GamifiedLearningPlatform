# Lex Raid — UX/UI Visual & Experience Review Post-P3 (2026-12-04)

> Thực hiện qua kiểm tra trực quan **12 ảnh chụp thật (Chrome `1366x860` & `390x844`)**, kiểm tra **tương phản Chromium (`audit_contrast_chromium.js`)** trên 34 views, và đối chiếu **Edge headless**.

---

## 1. Cải thiện UX/UI thực nghiệm đạt được từ P3

1. **Minigame Arena & Skill Bar (`08_minigame_stage6_skills.png`, `10_minigame_skill_cast.png`):**
   - Thanh Skill Bar không còn nhãn khóa cam `"Backend · Skill Off"` hay chip `"LOCK"`; hiển thị rõ `MP 6/8` → `MP 4/8` → `MP 2/8`, chi phí `0MP / 2MP / 1MP / CORE`, nút chuyển deck `Phép (4)` ↔ `Loadout`, và trạng thái hồi chiêu `CD:3T` sau khi server xác nhận.
   - Banner phản hồi (`SERVER SKILL Heavy Slash (Lv1): gây 22 sát thương · MP 4/8`, `Sacred Recovery (Lv1): kích hoạt hiệu ứng · MP 2/8`) khớp đồng thời hiệu ứng chiến đấu trên nhân vật Hiệp Sĩ trong khung Phaser Canvas.
   - Đọc rõ ràng nhãn `PRACTICE MODE · HỌC THƯ GIÃN · Lab Abyss · Stage 6 · Ch.5 · 4 x 6 · Practice ∞ · HARD`.
2. **Minigame Objectives (`09_minigame_wrong_core_0of1.png`):**
   - Khi đoán sai Core Word (`Đoán sai core word, boss phản công.`), mục tiêu `"Đoán đúng core word để kết liễu boss"` hiển thị `0/1` nền nâu không tô xanh giả tạo; thanh Shield Boss tăng từ `0` lên `5/38`.
3. **Quiz Error Recovery & XP Toast (`04_quiz_500_recovered.png`, `05_quiz_completed_xp.png`):**
   - Khi API trả `HTTP 500`, khung lỗi đỏ `Simulated Quiz 500 Server Error` hiển thị rõ ràng bên trên card chọn đề, nút vàng `"► BẮT ĐẦU KHẢO HẠCH"` trở lại trạng thái hover/clickable ngay lập tức (không kẹt `"ĐANG KHỞI TẠO..."`).
   - Sau khi làm lại trọn bộ 5 câu, toast RPG góc trên phải `"Hoàn thành Quiz · Đã lưu SQL | +15 XP · +6 Xu · Tổng: 15 XP"` và bảng tổng kết hiển thị đồng bộ.
4. **Memory Board Feedback (`06_memory_playing.png`, `07_memory_reset.png`):**
   - Thẻ trạng thái hiển thị trực quan: `Số lượt lật`, `Cặp đã ghép (0/6)`, `Thời gian (00:02 → 00:00)`, `Trạng thái (Đang chơi → Đang chờ)`, kèm ghi chú `"Đã làm mới bàn chơi! Lật 2 ô để bắt đầu."`.
5. **Tương phản màu tĩnh & Trạng thái auth (`01_home_logged_in.png`, `02_auth_banned_blocked.png`, `03_volcard_desktop.png`):**
   - `audit_contrast_chromium.js`: **34/34 PASS (`issues=0`)** ở cả Daylight, Moonlight và Combat.
   - `02_auth_banned_blocked.png` thông báo rõ `"Tai khoan da bi khoa (BANNED). Vui long lien he quan tri vien."` và giữ nguyên nút `"Đăng nhập"` ở góc phải trên.

---

## 2. Điểm UX/UI P2 còn tồn đọng (Chưa sửa trong P3)
- Trên mobile `390x844` (`11_minigame_mobile_390.png`), Skill Bar cuộn/cắt ngang sát mép phải với chip `Thunder Strike` (đã ghi nhận tại `BUG-010`).
- Các lỗi CSS/UI P2 khác (`BUG-009` hover `#volcardRecallBtn`, `BUG-014` sidebar Account sau logout, `BUG-015` `displayName` quá dài trên navbar) vẫn giữ mở trong P2 Backlog.
