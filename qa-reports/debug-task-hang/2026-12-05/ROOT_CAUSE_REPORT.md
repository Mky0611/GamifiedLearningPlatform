# Root Cause Report — Antigravity Task Hang & Stalled Execution

**Date:** 2026-12-05 (UTC+7)
**Repository:** `GamifiedLearningPlatform` (`feature/p4b3-rpg-combat-learning` @ `7c797a8fcee1b0270553ab49666aabc25b500132`)
**Artifacts Dir:** [qa-reports/debug-task-hang/2026-12-05](file:///d:/Program%20Files/HFR/PE_Test/GamifiedLearningPlatform/qa-reports/debug-task-hang/2026-12-05)

---

## 1. Incident Summary & Timeline

Bốn tác vụ gần nhất gặp hiện tượng đứng log hoặc bị hủy khi chạy kiểm tra an ninh và trạng thái tiến trình (`task-9364`, `task-9378`, `task-9398`, so sánh với `task-9382` kết thúc tức thì):

- **`task-9364`** (`python src\main\resources\tools\git_security_scanner.py`, không có `-u`): dừng cập nhật log sau `14:46:12.890+07:00` ở `32,385 bytes` trong `.\test_output\p4b2_browser\...\000003.log:327`; bị hủy sau ~40 phút (`15:26:49+07:00`).
- **`task-9378`** (`python -u src\main\resources\tools\git_security_scanner.py`): log cập nhật cuối lúc `15:28:56.927+07:00` (`45,997 bytes`) tại `.\test_output\p4b2_browser\...\OnDeviceHeadSuggestModel\20251024.824731831.14\cr_en-us_500000_index.bin:13946`; ở lại `RUNNING` qua mốc cảnh báo `180s` (`15:31:44`) và `manage_task` (`Last progress: 3m27s ago` lúc `15:32:19`), bị hủy lúc `15:48:34+07:00`.
- **`task-9382`** (`Get-ChildItem ... .env/.pem/.key/.p12`): hoàn tất bình thường với `exit code 0` lúc `15:28:56`.
- **`task-9398`** (`tasklist /FI "IMAGENAME eq python*" ; tasklist /FI "IMAGENAME eq git*"` trong `BypassSandbox: false`): log `0 bytes` từ `15:32:39`, không tự thoát cho tới khi bị hủy lúc `15:48:34+07:00`.

Chi tiết xem [incident_timeline.md](file:///d:/Program%20Files/HFR/PE_Test/GamifiedLearningPlatform/qa-reports/debug-task-hang/2026-12-05/incident_timeline.md), [environment_snapshot.txt](file:///d:/Program%20Files/HFR/PE_Test/GamifiedLearningPlatform/qa-reports/debug-task-hang/2026-12-05/environment_snapshot.txt), [process_snapshot.txt](file:///d:/Program%20Files/HFR/PE_Test/GamifiedLearningPlatform/qa-reports/debug-task-hang/2026-12-05/process_snapshot.txt), và [git_state.txt](file:///d:/Program%20Files/HFR/PE_Test/GamifiedLearningPlatform/qa-reports/debug-task-hang/2026-12-05/git_state.txt).

---

## 2. Root Cause Classification (`CONFIRMED` / `PROBABLE` / `UNKNOWN`)

| # | Phát hiện | Trạng thái | Bằng chứng trực tiếp |
|---|---|---|---|
| RC-1 | **Scanner dùng `os.walk('.')` quét nhầm `14,145+` tệp ignored (`test_output` `392.14 MB` + `UI Extra` `91.52 MB`) và `qa-reports` (`24.83 MB`), không đọc `.gitignore` và không prune `dirs[:]`** | **CONFIRMED** | [git_security_scanner.py](file:///d:/Program%20Files/HFR/PE_Test/GamifiedLearningPlatform/src/main/resources/tools/git_security_scanner.py) dùng `if any(ign in root ...) continue` nhưng không prune `dirs[:]`, chỉ lọc 5 tên thư mục, bỏ qua `.gitignore`. Phép đo `test0` thăm `5,437` thư mục và `14,145` tệp chưa lọc; `test4b` timeout ở `12.0s`; `task-9445` đạt `1,867` tệp (`199.9 MB`) sau `23.0s` và timeout `25s`; `test_output\p4b2_browser` và `UI Extra` đều timeout riêng ở `15s` (`task-9449`). |
| RC-2 | **Mở & chạy regex trên tệp nhị phân Chrome cỡ lớn (`.tflite` `36.78 MB`, `.bin` `7.56 MB`, `.crdownload` `16.07 MB`, extensionless cache `f_*`) không có null-byte check hay giới hạn dung lượng** | **CONFIRMED** | Extension filter gốc chỉ chặn `.png/.jpg/.jpeg/.gif/.jar/.exe/.ico/.pdf/.zip/.pyc`. `cr_en-us_500000_index.bin` có `7,928,141 bytes`, `554,797` null bytes, `31,352` đoạn dòng. Tệp `.tflite` `36.78 MB` tốn `4.01s–4.69s/tệp`, `.crdownload` `16.07 MB` tốn `1.58s`, `ukm_db-wal` `4.16 MB` tốn `0.69s`. |
| RC-3 | **Khoảng lặng log (`stdout`) do thiếu progress heartbeat + Python stdout buffering (`task-9364`)** | **CONFIRMED** | Scanner gốc chỉ `print()` khi `[FOUND]` hoặc khi kết thúc toàn bộ. Ngay sau `cr_en-us_500000_index.bin:13946` (`15:28:56`), các tệp kế tiếp (`model.tflite` `36.78 MB`, `Safe Browsing`, `p4b_browser`, `UI Extra`) không khớp mẫu nào nên không xuất dòng log mới hàng phút. Ở `task-9364` (không có `-u`), stdout bị block-buffer theo cụm `~8 KB`. |
| RC-4 | **`tasklist.exe` / WMI / CIM / `Start-Job` bị block/treo bên trong Windows Standard Sandbox (`task-9398`)** | **CONFIRMED** | Trong sandbox (`BypassSandbox: false`): `Get-CimInstance Win32_Process` trả ngay lỗi `Access to a CIM resource was not available to the client`; `Start-Job` / `Receive-Job` lỗi `Access is denied`; `subprocess.run(['tasklist','/FI','IMAGENAME eq python*'], timeout=4)` **timeout sau 4 giây** với `TimeoutExpired`. Ngược lại, .NET `Get-Process` chạy nội bộ sandbox trong `<1s` và `Get-CimInstance` với `BypassSandbox: true` chạy xong trong `<5s`. |
| RC-5 | **Nguy cơ deadlock pipe trong `scan_git_history()` (`Popen` đọc tuần tự `stdout` trong khi `stderr=PIPE` không được đọc)** | **CONFIRMED (hành vi code) / NOT TRIGGERED ở repo hiện tại** | `git log -p --all` kết thúc trong `4.224s` (`test6b`) khi `stderr` trống, nhưng cấu trúc `Popen(..., stdout=PIPE, stderr=PIPE)` kết hợp vòng `for line in proc.stdout:` có thể deadlock nếu `git` ghi >64 KB cảnh báo vào `stderr`. |
| RC-6 | **Vì sao `task-9378` từ `15:28:56` tới `15:48:34` (19 phút) chưa thấy kết thúc hoàn toàn trước khi bị hủy, và cơ chế nội bộ task runner của Antigravity** | **PROBABLE / UNKNOWN** | Dữ liệu tái hiện chứng minh `p4b2_browser` (`>15s`) + `p4b_browser` (`12.44s`) + `UI Extra` (`>15s`, `10,111` tệp) + `.chrome_*` (`>20s`) mất nhiều phút (cộng thêm khả năng sandbox file I/O overhead). Mã nguồn nội bộ `language_server.exe` (PID `28840`) không thể inspect từ workspace (`UNKNOWN` ở phần runner teardown/event notification). |

---

## 3. Vì Sao Scanner Đi Vào Chrome Cache Dù Đã Có `.gitignore`

1. `.gitignore` chỉ áp dụng cho lệnh Git (`git status`, `git ls-files`), **không** tự động điều khiển `os.walk('.')` của Python.
2. `git_security_scanner.py` (trước khi sửa) dùng `os.walk('.')` với danh sách cứng chỉ gồm `['.git', 'node_modules', 'target', '.system_generated', '__pycache__']` — không có `test_output`, `UI Extra`, `qa-reports`, `.idea`, `.vercel`.
3. `os.walk` không mutate `dirs[:]`, dẫn đến duyệt hết toàn bộ cây thư mục trước khi kiểm tra chuỗi con trong `root`.
4. Chrome profile trong `test_output/` (`p4b2_browser`, `p4b_browser`, `.chrome_contrast`, `.chrome_prod`) chứa `2,957` tệp (`392.14 MB`) gồm `model.tflite`, `cr_en-us_500000_index.bin`, `UrlSoceng.store*`, `Unconfirmed *.crdownload`, `Cache_Data/f_*`, vượt qua danh sách đuôi cũ và bị đọc như văn bản UTF-8.
