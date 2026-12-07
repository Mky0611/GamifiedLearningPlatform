# Lex Raid — UX/UI, Visual Design & Responsive Review (2026-12-04)

> Thực hiện đánh giá độc lập dựa trên kiểm tra 8 viewport (`320x568` → `1920x1080`), 2 chủ đề Daylight & Moonlight trên 9 trang, phân tích trạng thái tương tác & animation (55 ảnh chụp thực tế trong `screenshots/`).

---

## 1. Visual Consistency & Design System

- **Điểm mạnh (Design System chung mạnh ở khối chính):**
  - Toàn bộ site dùng chung ngôn ngữ **Fantasy Pixel RPG** (khung gỗ sồi viền vàng, nền giấy da `#faebd2` Daylight / xanh đá trầm Moonlight, icon pixel, font cặp pixel-display + serif/sans rõ ràng).
  - Bảng điều khiển (Navbar 5 mục + Theme Toggle + Auth Pill), RPG XP Toast (viền ngọc lục bảo + thanh đếm thời gian), và Hero Card đồng nhất ở các màn hình trọng tâm (`Home`, `Auth`, `Account`, `Volcard`, `Quiz`).
- **Điểm yếu & Bất nhất quán:**
  1. **Trộn lẫn ngôn ngữ Anh–Việt & văn bản dev/seed:**
     - `Account`: `Character Hall, Skill Tree & Spellbook`, `Heroes & Avatar`, `Skill Tree`, `Spellbook & Dummy`, `Chapter Map`, `Word Mastery`, `Reset Demo Progression`, thậm chí `Thử Training Dummy` đặt cạnh tiếng Việt.
     - `Quiz`: hiển thị nguyên văn mô tả seed test **`"Basic quiz questions for testing."`** ngay trong thẻ `Quiz Starter Pack`.
     - `Account`: Dù đã đăng nhập SQL Server (`SQL Server · 3 SP · 3/4 Heroes`), dòng chữ nhỏ ngay bên dưới vẫn giữ nguyên nhãn tĩnh **`"Demo Progression (chưa đồng bộ SQL Server)"`** (`account_chapter_map_1366.png`, `account_skill_tree_1366.png`).
  2. **Placeholder Art trong Skill Tree:** Icon kỹ năng `Quick Shot` và `Piercing Arrow` trên `Account > Skill Tree` hiển thị nền ô caro xám trắng (checkerboard placeholder transparency) thay vì icon pixel hoàn chỉnh (`account_skill_tree_1366.png`).
  3. **Active Navigation bị sai ở 3 Mini-games phụ:** Các trang `/app/memory`, `/app/speed-math`, `/app/code-puzzle` đều tô sáng nút **`Quiz`** trên thanh navbar (`memory_1366.png`, `speed_math_1366.png`, `code_puzzle_1366.png`).
  4. **Chủ đề `Japanese Basic Vocabulary`** xuất hiện giữa kho học tiếng Anh CEFR & IT (`volcard_1366_daylight.png`).
  5. **Phông chữ pixel ở badge `LOCKED`:** Phông hiển thị chữ `C` rất vuông khiến mắt thường dễ đọc nhầm **`LOCKED`** thành **`LOOKED`** trên Chapter Map (`account_chapter_map_1366.png`), dù DOM text đúng là `"LOCKED"` (`followup_verify.json`).

---

## 2. Daylight / Moonlight Theme Audit

- **Daylight ↔ Moonlight (`home`, `auth`, `account`, `volcard`, `quiz`, `memory`, `speed-math`, `code-puzzle`):** Chuyển đổi và lưu qua reload đều **PASS** (`localStorage`).
- **Nhận xét chi tiết theo trang:**
  - `Home`, `Auth`, `Quiz`, `Account`: Nền card chuyển từ kem `#faebd2` sang xanh đá trầm `#212a34`, giữ rõ phân tách cấp độ thẻ, nút vàng/nâu nổi bật.
  - `Volcard`: Ở Moonlight (`volcard_1366_moonlight.png`), khung ngoài tối nhưng mặt trước Flashcard vẫn giữ giấy da sáng kem — giữ dễ đọc nhưng tạo tương phản chói khá gắt vào ban đêm.
  - `Lex Raid (/app/minigame)`: **Khóa cứng `data-theme="combat"`**, bấm nút `Sun`/`Moon` trên navbar **không có tác dụng** (`before=combat after=combat afterReload=combat`), nhưng nút toggle vẫn hiện sáng gây hiểu nhầm cho người dùng.
  - **Vấn đề Hover Button Contrast nghiêm trọng:** Nút `#volcardRecallBtn` (`"KIỂM TRA GHI NHỚ (SQL)"`) bình thường nền xanh lá đậm chữ trắng (`rgb(27,109,50)`), **nhưng khi hover** (`journeyA_volcard_desktop.png`, `volcard_recall_xp_toast.png`) nền đổi thành vàng sáng `#f6c344` trong khi chữ vẫn giữ **màu trắng `#ffffff`** — không thể đọc rõ!

---

## 3. Interaction States, Animation & VFX

- **Hoạt động tốt:**
  - **Volcard Flip 3D:** Mid-frame capture (`volcard_flip_midframe.png`) & mặt sau (`volcard_back_1366.png`) lật mượt, không nhảy layout, tôn trọng `prefers-reduced-motion: reduce` (`0s`).
  - **RPG XP Toast (`Quiz` & `Volcard Recall`):** Trượt vào ở góc trên phải, hiển thị rõ XP/Xu và trạng thái xác nhận từ SQL Server (`quiz_completed_xp_toast_1366.png`, `volcard_recall_xp_toast.png`), không bị chồng đè hay nhân đôi sau 11 lần điều hướng.
  - **Phaser Combat (`60.2 FPS`):** Hoạt ảnh Idle Hero/Boss mượt mà cả ở WebGL lẫn Canvas fallback (`?renderer=canvas`).
- **Lỗi trạng thái tương tác nghiêm trọng:**
  - **Quiz Error Busy-Lock (`error_quiz_500.png`):** Khi API khởi tạo Quiz lỗi `500`, nút bắt đầu bị kẹt vĩnh viễn ở trạng thái `disabled` với nhãn `"ĐANG KHỞI TẠO..."`.
  - **Memory Reset Liệt (`memory_1366.png`):** Bấm `"CHƠI LẠI"` sau khi đã mở 1 lượt (`moves=1`) không reset game.
  - **Lex Raid Skill Bar Bị Khóa Toàn Bộ (`minigame_backend_combat_1366.png`):** Hiển thị nhãn cam `Backend · Skill Off` và chữ `LOCK` trên mọi skill/spell trong khi user có đầy đủ MP.
  - **Modal Boss Info (`minigame_boss_modal.png`):** Thiếu đóng bằng `Escape`.

---

## 4. Responsive Layout Matrix (8 Viewports × 7 Pages = 56 tổ hợp)

| Viewport | `scrollWidth > innerWidth` | Trang bị Clipping phần tử (`clippedCount > 0`) | Ghi chú thực tế trên ảnh chụp |
|---|---|---|---|
| **320 × 568** | `0px` (nhờ `overflow-x: hidden`) | **`home` (`1`), `minigame` (`1`)** | `home_320x568`: `Lancer` bị cắt ở rìa phải; `minigame_320x568`: Skill Bar (`1MP`..Skill 4-5) bị cắt ngang + **39 touch targets < 40px**. |
| **360 × 800** | `0px` | **`home` (`1`)** | Chip `Mage` cắt khỏi khung hero card; `minigame` vẫn 39 touch targets < 40px. |
| **390 × 844** | `0px` | **`home` (`1`), `minigame` (`1`)** | `home_390x844`: dòng phụ đề `"3 Điểm Kỹ Năng · Đã giải 0 từ · Bấm n..."` và chip **`Mage`** bị cắt mất nửa chữ (`M`); `minigame_390x844`: Skill Bar cắt nửa skill thứ 4/5. Mobile hamburger drawer mở đẹp (`home_390_mobile_nav_open.png`). |
| **430 × 932** | `0px` | **`minigame` (`1`)** | Skill Bar vẫn cắt nhẹ ở rìa phải (`15` touch targets < 40px). |
| **768 × 1024** | `0px` | `0` | Trình bày sạch; vẫn còn `12` nút nhỏ ở Home / `15` ở Minigame. |
| **1024 × 768** | `0px` | `0` | Toàn bộ 7 trang vừa vặn, không clip, 0 small touch targets. |
| **1366 × 860** | `0px` | `0` *(khi tên ngắn)* | Tuy nhiên nếu `displayName` dài (ví dụ user XSS 42 ký tự ở `account_chapter_map_1366.png`), pill tên trên navbar đẩy nút **`Đăng xuất` trượt khỏi cạnh phải màn hình (`1366px`)**. Trên `minigame`, thanh `"Đoán Từ Khóa"` nằm sát mép đáy dưới fold `860px`. |
| **1920 × 1080** | `0px` | `0` | Rộng rãi, cân đối. |

---

## 5. Xếp hạng trang tốt nhất vs yếu nhất

- **Trang tốt nhất:** **Volcard (`/app/volcard`)** và **Quiz (`/app/quiz`)** (sau nâng cấp P2: giao diện sạch, animation lật thẻ mượt, RPG XP Toast SQL thật ấn tượng — chỉ cần sửa nút hover contrast & lỗi 500 busy-lock + bổ sung quiz sets).
- **Trang yếu nhất:** **Memory (`/app/memory`)** (hỏng Reset, Timer, Matches, State, sai Active Nav, thiếu XP) và phần **Skill Bar + Mobile Skill Strip** của **Lex Raid (`/app/minigame`)** (`BACKEND_LOCKED` khóa hết chiêu dù backend có API + `CLS 0.2847` + clipping trên 320–430px).
