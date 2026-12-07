# Lex Raid — Performance & Technical Quality Audit (2026-12-04)

> **Môi trường & điều kiện đo:** Headless Google Chrome `158.0.8127.89`, viewport desktop `1366x860`, kết nối local HTTP loopback `127.0.0.1:18090` (Spring Boot `4.2.0` + SQL Server 2022 `GamifiedLearningPlatform_P6_Test`), **không áp dụng CPU throttling hay giả lập mạng chậm 4G**. Do thiếu `lighthouse` CLI trong môi trường audit, số liệu được thu trực tiếp qua Chrome DevTools Protocol (`Performance.getMetrics`, `PerformanceObserver`, Resource Timing) và **không thể so sánh trực tiếp** với điểm Lighthouse chạy trên mạng 4G di động.

---

## 1. Bảng đo hiệu năng theo Route chính

| Route | TTFB (ms) | DOM Interactive (ms) | Load Event (ms) | LCP (ms) | CLS | Long Tasks | Requests | Total Transfer | JS Heap Used | DOM Nodes |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `/app/home` | 6 | 38 | 56 | 48 | `0.0747` | 0 | 64 | `1.00 MB` | `13.58 MB` | 3,889 |
| `/app/auth` | 6 | 56 | 66 | 76 | `0.0184` | 0 | 53 | `834 KB` | `11.96 MB` | 5,738 |
| `/app/account` | 4 | 120 | 139 | 148 | `0.0592` | **1** | 64 | **`2.33 MB`** | `4.47 MB` | 834 |
| `/app/volcard` | 3 | 33 | 40 | 40 | `0.0635` | 0 | 51 | `783 KB` | `3.46 MB` | 557 |
| `/app/quiz` | 4 | 31 | 38 | 36 | `0.0204` | 0 | 53 | `772 KB` | `4.61 MB` | 1,750 |
| `/app/memory` | 3 | 26 | 71 | 40 | `0.0056` | 0 | 50 | `1.00 MB` | `3.92 MB` | 670 |
| `/app/speed-math` | 3 | 18 | 32 | 44 | `0.0000` | 0 | 54 | `814 KB` | `3.40 MB` | 298 |
| `/app/code-puzzle` | 3 | 27 | 33 | 52 | `0.0105` | 0 | 52 | `802 KB` | `4.42 MB` | 952 |
| `/app/minigame?qa=1` | 3 | 65 | 73 | 56 | **`0.2847` (POOR)** | 0 | **132** | **`3.38 MB`** | `8.54 MB` | 1,049 |

---

## 2. Phân tích Phaser / Gameplay & Điểm nghẽn tài nguyên

- **Phaser FPS (`minigame`):** Đo liên tục 1.5s trong trạng thái Arena Idle đạt `91 frames` = **`60.2 FPS`** (mượt, ổn định trên desktop loopback).
- **CLS cao nghiêm trọng trên `/app/minigame` (`0.2847 > 0.25`):** Xảy ra do board 5×5 / 4×6, avatar/HP bar, stage chip và canvas Phaser mount bất đồng bộ sau khi DOM khung đã render xong mà chưa giữ `min-height` / `aspect-ratio` cố định. Trên máy di động yếu hoặc mạng thật, độ giật bố cục sẽ còn rõ hơn.
- **Tài nguyên nặng & tải thừa (`performance_metrics.json`):**
  1. `phaser.min.js` (`1,196,122 bytes ≈ 1.14 MB` uncompressed transfer) được nạp ngay cả trên **`/app/account`** dù user chỉ vào xem tab Profile/Mastery/Chapter Map (gây `1 Long Task` + nâng tổng trang `account` lên `2.33 MB`). Nên lazy-load Phaser chỉ khi user bấm nút `"Thử Training Dummy"`.
  2. `/ui/assets/data/english-words.txt` (`782 KB`) + hàng chục sprite (`132 requests`) trên `/app/minigame` làm trang đầu game nặng `3.38 MB`.
  3. `/ui/assets/imgs/logo-mark.png` (`43.8 KB`) bị tải **2 lần** trên hầu hết mọi trang (1 thẻ `<img>`, 1 favicon/other) — có thể gộp hoặc tái dùng favicon `8.34 KB`.
  4. `/ui/assets/backgrounds/worlds/waterfall/waterfall_spritesheet.png` (`201 KB`) tải trên trang `memory` tĩnh, `bootstrap-icons.woff2` từ CDN (`130 KB`).
- **Network & API Latency + Long Session:**
  - Tổng cộng `8,683` requests (`6,345` Phần 1 + `2,338` Phần 2): **0 unexpected errors**, max API latency local là `236 ms` (Phần 1) / `424 ms` (Phần 2).
  - Journey E (11 lần chuyển trang liên tục): JS Heap dao động bình thường từ `0.81 MB` lên đỉnh `6.67 MB` (trên `account`) rồi GC về `3.36 MB` (`home`), `0` duplicate toast DOM node, `0` uncaught exceptions.
- **Chrome Performance Traces:** Lưu tại [`traces/home_load.json`](traces/home_load.json) (`19,077` events) và [`traces/minigame_load.json`](traces/minigame_load.json) (`37,286` events).
