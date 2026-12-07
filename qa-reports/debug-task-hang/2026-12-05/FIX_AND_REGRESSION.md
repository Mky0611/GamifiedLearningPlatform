# Fix, Regression Verification & Safe Task Execution Protocol

**Date:** 2026-12-05 (UTC+7)
**Modified Debug/Tooling Files:**
- [git_security_scanner.py](file:///d:/Program%20Files/HFR/PE_Test/GamifiedLearningPlatform/src/main/resources/tools/git_security_scanner.py)
- [test_security_scanner.py](file:///d:/Program%20Files/HFR/PE_Test/GamifiedLearningPlatform/src/main/resources/tools/test_security_scanner.py)

---

## 1. Fix Đã Thực Hiện (`git_security_scanner.py`)

Không chỉnh sửa code sản phẩm P4/P5, không xóa `test_output` hay dữ liệu QA, không thay đổi hợp đồng public `inspect_line()` và `mask_secret()`. Các cải tiến an toàn:

1. **Scope mặc định theo Git Index (`git ls-files -z`):** mặc định chỉ quét tệp được Git quản lý và tệp untracked không bị `.gitignore` bỏ qua (`git ls-files -z --others --exclude-standard`), có tùy chọn `--tracked-only`, `--path`, `--include-qa-reports`, `--include-ignored-env`.
2. **Loại trừ thư mục ngoài phạm vi & chống vòng lặp symlink:** `DEFAULT_EXCLUDE_DIRS` (`.git`, `test_output`, `UI Extra`, `qa-reports`, `node_modules`, `.venv`, `venv`, `target`, `build`, `dist`, `.idea`, `.vscode`, `.vercel`, `.system_generated`, `__pycache__`, `Cache_Data`, `Code Cache`, `Service Worker`, `Safe Browsing`, `optimization_guide_model_store`, `OnDeviceHeadSuggestModel`), thực hiện prune `dirs[:]` và `followlinks=False` khi dùng `--path`.
3. **Chặn tệp nhị phân & kích thước lớn:** mở rộng `BINARY_EXTENSIONS` (`.tflite`, `.bin`, `.model`, `.pak`, `.ldb`, `.wal`, `.crdownload`, `.dat`, font/media/db...), thêm kiểm tra null-byte (`_is_binary_content` trong `8192` bytes đầu), giới hạn mặc định `1 MB` (`--max-size-bytes`), giới hạn độ dài dòng `MAX_LINE_LENGTH = 8192` để tránh regex backtracking.
4. **Streaming flush & Progress Heartbeat:** bật `line_buffering=True` + `flush=True`, in `[PROGRESS] Scanned X/Y candidates | skipped Z | findings F | elapsed Ts` mỗi `100` tệp hoặc `2.0s`.
5. **Cách ly lỗi theo từng tệp & đóng handle sạch:** dùng `with open(...)` kết hợp `try/except`, tăng bộ đếm `errors` khi đọc lỗi thay vì treo/ngắt giữa chừng.
6. **Chống deadlock cho `scan_git_history()`:** chuyển `stderr=subprocess.DEVNULL`, gắn `threading.Timer(timeout_sec, proc.kill)`, loại trừ `:!test_output :!qa-reports :!UI Extra :!*phaser.min.js`, dùng `--no-ext-diff -n100`.
7. **Summary & Exit Code rõ ràng:** in tổng kết `scanned`, `skipped`, `findings`, `errors`, `elapsed`, `exit_code` (`0` an toàn / advisory; `1` khi có findings với `--fail-on-findings`; `2` khi lỗi runtime hoặc timeout).

---

## 2. So Sánh Trước / Sau & Ma Trận Test

### 2.1 Trước khi sửa (Phase C Controlled Reproduction — timeout bảo vệ)

| Test | Mục tiêu | Kết quả trước sửa | Thời gian / Trạng thái |
|---|---|---|---|
| `test0` | `os.walk('.')` không prune | Thăm `5,437` dir, `14,145` files | `0.757s` |
| `test1` | Chỉ thư mục `security/` | `scanned=5 findings=4` | `0.113s`, `exit=0` |
| `test2` | Tệp nhỏ `application.properties` | `41` dòng, `0` hits | `0.093s`, `exit=0` |
| `test3` | Tệp nhị phân nhỏ `favicon.png` | `77` dòng, `0` hits | `0.104s`, `exit=0` |
| `test4` | `cr_en-us_500000_index.bin` (`7.56 MB`) | `49,474` đoạn dòng, `1` hit | `0.965s`, `exit=0` |
| `test4b` | Walk working tree kiểu cũ (trần `12s`) | Kẹt qua vùng `.tflite` | **TIMEOUT `12.038s` (`exit=-9`)** |
| `task-9445` | Walk working tree kiểu cũ (trần `25s`) | Mới qua `1,867` tệp (`199.9 MB`) | **TIMEOUT `25s`** (`model.tflite` `4.09s–4.36s`) |
| `task-9449` | Walk riêng `p4b2_browser` & `UI Extra` (`15s`) | `p4b_browser` `12.44s`; `p4b2` & `UI Extra` timeout | **TIMEOUT `15s`** |
| `test5` | Chỉ tracked files (`git ls-files -z`) | `410/901` tệp văn bản | `1.608s`, `exit=0` |
| `test6a/6b` | Stdout flush & `git log -p --all` | `0.245s` / `4.312s` | `exit=0` |

### 2.2 Sau khi sửa (Phase E Regression Suite)

| Kiểm tra | Lệnh / Scope | Kết quả | Thời gian & Exit Code |
|---|---|---|---|
| Python syntax | `python -m py_compile` (2 tệp scanner) | **PASS** | `0` |
| Unit + Safety regression | `test_security_scanner.py` (`16` tests: 13 gốc + 3 Phase E gồm `.env`/private-key fixture, `test_output` + binary null-byte skip, oversized skip, exit codes) | **16/16 PASS** | `0.043s`, `exit=0` |
| Small folder scan | `--path src\main\java\org\example\security --no-history` | `scanned=5 findings=4 errors=0` | `0.007s`, `exit=0` |
| Chrome cache dir guard | `--path test_output\.chrome_contrast --no-history` | `skipped=231 (binary=228, oversized=3)` | `0.194s`, `exit=0` |
| Tracked-only scan | `--tracked-only --no-history` | Hoàn tất với `[PROGRESS]` + summary | `exit=0` |
| Allowlist `.env` cục bộ | `--include-ignored-env --no-history` | `findings=0` trong env allowlist; tổng repo ổn định | `exit=0` |
| **Full default Run #1** | `python src\main\resources\tools\git_security_scanner.py` | `scanned=425 skipped=494 findings=10 errors=0` (gồm 4 false-positive Java cũ + 2 test unit string + 4 historical diff) | **`6.596s`, `exit=0`** |
| **Full default Run #2** | Chạy liên tiếp lần 2 | `scanned=425 skipped=494 findings=10 errors=0` | **`6.305s`, `exit=0`** |
| Process cleanup | Kiểm tra `python`/`git` sau scan | `LEFTOVER_PROCS=0` | `0` process sót |

*Ghi chú minh bạch:* 4 cảnh báo `[FOUND]` trên các tệp Java (`JwtAuthenticationFilter.java:82`, `JwtTokenService.java:42,47,168`) là false-positive có từ trước của `inspect_line()` trên biểu thức code Java (`@Value("${app.security.jwt-secret:}")`, `configuredSecret == null`, `new UsernamePasswordAuthenticationToken(...)`), **không phải secret thật**. Không có file `.env` hay secret thật nào bị lộ trên working tree.

---

## 3. Hạn Chế Chưa Giải Quyết

1. **Antigravity runner internals (`UNKNOWN`):** Không thể inspect mã nguồn nội bộ `language_server.exe` để xác minh cách runner quản lý pipe timeout hoặc lý do hủy task sau ~20–40 phút.
2. **Lệnh phụ thuộc WMI/RPC trong Sandbox:** Trong `BypassSandbox: false`, `tasklist.exe`, `Get-CimInstance` và PowerShell `Start-Job` tiếp tục bị chặn/timeout bởi sandbox — không nên dùng để giám sát tiến trình trong sandbox.
3. **Regex Java false-positive ở `inspect_line()`:** Giữ nguyên hành vi để bảo toàn 13 unit test gốc trong phạm vi debug; P4 security gate cần đọc phân loại từng finding (đối chiếu đường dẫn & masked value) hoặc truyền `--fail-on-findings` cho tập config/staged diff riêng.

---

## 4. Phase F — Safe Long-Task Execution Protocol (Antigravity / Windows PowerShell 5.1)

Quy trình chuẩn cho mọi lệnh dài (> 10s) về sau:

1. **Giới hạn timeout rõ ràng:** Mọi script Python/PS1/Node dài phải tự đặt watchdog timeout (`subprocess.Popen` + `threading.Timer` hoặc `Process.WaitForExit(ms)`), đồng thời đặt `NotificationTimeoutSeconds` phù hợp trên `run_command`.
2. **Tách log stdout/stderr riêng & bắt buộc flush:** Python dùng `-u` hoặc `line_buffering=True` + `flush=True`; script dài ghi log riêng (`*.stdout.log`, `*.stderr.log`) với heartbeat mỗi `2s` hoặc `100` mục.
3. **Phân biệt rõ 5 trạng thái trước khi kết luận:**
   - `RUNNING`: log hoặc CPU process tăng đều qua `Get-Process` / lastWrite timestamp.
   - `STALLED`: log ngừng tăng > 30–60s **và** CPU không đổi / kẹt trên I/O hoặc sandbox pipe.
   - `COMPLETED`: đã ghi summary và `exit_code=0`.
   - `FAILED`: thoát với `exit_code != 0`.
   - `CANCELLED`: bị hủy từ người dùng hoặc restart hệ thống (không coi là PASS hoặc FAIL đã hoàn tất).
4. **Không polling liên tục & không dùng `tasklist`/`Start-Job` trong Sandbox:**
   - Chờ notification hệ thống thay vì polling vòng lặp.
   - Nếu buộc kiểm tra tiến trình trong sandbox: dùng `.NET Get-Process` (không dùng `tasklist.exe`, không dùng `Get-CimInstance`). Nếu cần command line + PPID đầy đủ, chạy đúng một lệnh read-only với `BypassSandbox: true`.
5. **Mẫu PowerShell an toàn để chạy command độc lập có PID, timeout & log riêng:**

```powershell
param([int]$TimeoutSec = 120)
$stdout = "task_run.stdout.log"; $stderr = "task_run.stderr.log"
$p = Start-Process -FilePath "python" -ArgumentList @("-u", "src\main\resources\tools\git_security_scanner.py") `
     -RedirectStandardOutput $stdout -RedirectStandardError $stderr -NoNewWindow -PassThru
Write-Host "STARTED PID=$($p.Id)"
if (-not $p.WaitForExit($TimeoutSec * 1000)) {
  Write-Host "TIMEOUT after ${TimeoutSec}s -> capturing snapshot before kill"
  Get-Process -Id $p.Id -ErrorAction SilentlyContinue | Select-Object Id, CPU, WorkingSet64
  Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
  exit 124
}
$p.Refresh()
Write-Host "FINISHED exit_code=$($p.ExitCode)"
exit $p.ExitCode
```
