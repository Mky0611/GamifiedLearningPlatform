# Stage 3 Audit Report: Frontend Flow, Backend API Contract & UX Verification

**Project:** GamifiedLearningPlatform — Lex Raid  
**Audit Stage:** Stage 3 (Frontend Flow, Backend API Contract, State Sync, Demo vs Backend Parity & UX)  
**Baseline Commit:** `2d65b2158a99444b2437f03f21aa45e542423dcd`  
**Branch:** `feature/p4b3-rpg-combat-learning`  
**Audit Scope:** READ-ONLY code/contract verification (zero code refactors, zero DB writes, zero commits/pushes/deploys).  

---

## 1. Executive Summary

Kiểm toán độc lập Stage 3 đối chiếu toàn bộ mã nguồn Frontend (`src/main/resources/FrontEnd/`) với Backend Spring Boot (`src/main/java/org/example/`) và cấu hình triển khai (`vercel.json`, `preview-server.js`) trên baseline commit `2d65b2158a99444b2437f03f21aa45e542423dcd`.

- **Trạng thái kho mã nguồn & `process.md`:** Working tree của các file đang track sạch hoàn toàn trước khi audit (`git diff --stat` trống, `git diff --cached --stat` trống). Thư mục root `/FrontEnd` không tồn tại (chỉ có `src/main/resources/FrontEnd`). File `process.md` **không tồn tại** tại root repository (xác nhận `process.md exists: False`; tuân thủ quy tắc AUDIT ONLY nên không tự tạo `process.md`).
- **Tổng quan chất lượng tích hợp Frontend <-> Backend:**
  - Hệ thống có nền tảng bảo mật API tốt ở các endpoint có xác thực (JWT + `SecurityPrincipalUtils` chống IDOR trên `/sessions/**`, `/progression/**`, `/account/profile`, `/account/loadout`, `/mastery/**`), và có `Quiz` + `Volcard` + `LexRaid` hoạt động được cả ở chế độ có backend lẫn fallback Demo tĩnh.
  - Tuy nhiên, có **lỗi kiến trúc đồng bộ nghiêm trọng (P0/P1)** làm gãy trải nghiệm thực tế khi chạy kết hợp SQL Server và Progression P5:
    1. **Mất đồng bộ chiến đấu & chuyển Wave trong LexRaid Backend Mode (`F-21`, mở rộng `F-06`):** `BossActionEvent` và `RaidRound` tồn tại dưới dạng entity/repository nhưng **không được bất kỳ service nào sử dụng**; toàn bộ đòn phản công của Boss, giảm `playerHp`, bộ đếm lượt (`turn`) và điều kiện thua vẫn do `minigame.js` tự chạy ở client. Ngoài ra, khi hạ Boss Wave 1–4 qua `submitWord`, backend tăng sẵn `waveIndex` và reset `bossHpRemaining > 0`, làm điều kiện `state.bossHp <= 0` ở `minigame.js:1965` không bao giờ đúng — khiến client bỏ qua hoạt ảnh chết của Boss, giữ nguyên sprite Boss cũ, và bỏ qua `encounterRoster` mà backend vừa gửi.
    2. **Split-brain giữa `/api/v1/account/loadout` và `/api/v1/progression/loadout` (`F-20`):** `AccountServiceImpl.saveLoadout()` chỉ cho phép `warrior|lancer|archer` và ném lỗi `400` với `arcane_mage`, buộc `account.js` gửi `warrior` vào `/account/loadout` khi nhấn nút Lưu nhưng lại lưu `arcane_mage` vào `/progression/loadout` (và không gọi `/account/loadout` khi bấm chọn Hero trực tiếp). Khi sang `minigame.js:449`, client lại ưu tiên `getAccountLoadout()` (`warrior`) trước `progression` (`arcane_mage`) — làm người chơi chọn Arcane Mage nhưng vào trận bị ép chơi Warrior.
    3. **Word Mastery Tab trên Character Hall dùng dữ liệu giả/sai ID (`F-22`):** `account.js:638-760` render danh sách từ vựng bằng `localStorage('glp.wordJournal')` thay vì `liveMastery.items`, thậm chí rơi vào fallback lấy `liveMastery.items[idx]` theo vị trí mảng (`account.js:698`) khiến bấm Recall từ A nhưng gọi API tạo thử thách cho **từ B**, và âm thầm `catch (_)` cho phép chấm Recall cục bộ khi API lỗi.
    4. **Rò rỉ trạng thái qua `localStorage` dùng chung (`F-23`):** `clearAuth()` chỉ xóa `glp.auth` mà không xóa `glp.p5.demoProgression.v1`, `glp.account.prefs` hay `glp.wordJournal`, đồng thời `hydrateFromServerSnapshot()` ghi đè thẳng lên `glp.p5.demoProgression.v1`. Hậu quả là dữ liệu tài khoản trước tràn sang chế độ Demo hoặc sang tài khoản khác khi API chưa phản hồi/bị lỗi.
    5. **Mâu thuẫn Practice Mode & Bypass Campaign (`F-24`, làm rõ `F-02`):** UI (`minigame.js:733`) tuyên bố Practice *"không tính thưởng xếp hạng"*, nhưng backend vẫn cộng đầy đủ XP/Coins + `RewardTransaction` (`LexRaidServiceImpl.java:1068-1103`). Nghiêm trọng hơn, nút chuyển `#modePracticeBtn` trong trận chỉ đổi state ở Frontend (mở timer vô hạn `∞` và 99 gợi ý) trong khi `RaidSession` ở backend vẫn giữ `playMode = CAMPAIGN` (vẫn tính sao, mở ải, thưởng SP/Hero/Skill).
    6. **Vercel Production hiện tại thuần tĩnh, zero `/api/*` proxy (`F-26`):** `vercel.json` chỉ rewrite HTML/static assets dưới `src/main/resources/FrontEnd/`. Mọi lời gọi `/api/*` trên Vercel đều trả HTTP 404 HTML/static.

---

## 2. Verification Scope, Methodology & Baseline State

- **Baseline Git & Workspace (đo đạc trước khi ghi báo cáo):**
  - `branch`: `feature/p4b3-rpg-combat-learning` (track `origin/feature/p4b3-rpg-combat-learning`)
  - `HEAD`: `2d65b2158a99444b2437f03f21aa45e542423dcd`
  - `git diff --stat`: `(empty)` | `git diff --cached --stat`: `(empty)`
  - Untracked: 214 paths; Ignored: 14,172 paths
  - `process.md`: Không tồn tại tại root (`False`)
  - `docs/audits/`: Chưa tồn tại trước audit (`False`) — chỉ tạo mới duy nhất `docs/audits/STAGE_3_FRONTEND_API_AUDIT.md`.
- **Static & Safe Checks đã chạy (không chạm DB SQL Server):**
  - `node --check` trên 23 file JS non-vendor (22 file trong `src/main/resources/FrontEnd/` + `preview-server.js`) dưới Node `v24.15.0` -> **23/23 PASS (0 lỗi cú pháp)**.
  - `python -m unittest src/main/resources/tools/test_security_scanner.py` -> **16/16 PASS (0.049s)**.
  - `mvn.cmd -o test` cho 11 lớp PureUnit (không `@SpringBootTest`, không mở kết nối SQL Server, chạy với explicit `-DargLine="-javaagent:.../byte-buddy-agent-1.18.17.jar"` vì Mockito inline dynamic self-attach treo trong sandbox không agent) -> **48/48 PASS (0 failures, 0 errors, 0 skipped; 10.656s)**.
  - Toàn bộ 5 Integration Test dùng `@SpringBootTest` (`MainTests`, `P2VolcardQuizIntegrationTest`, `P3RpgIntegrationTest`, `P3SecurityIntegrationTest`, `P61SqlServerIntegrationTest`) **chủ động không chạy** theo quy tắc an toàn AUDIT ONLY.

---

## 3. Frontend <-> Backend API Contract Matrix (Flows A–H)

| Flow | Endpoint Backend | Controller (`file:line`) | Security (`SecurityConfig`) | Caller Frontend (`api.js` / Page JS) | Mismatch / Contract Anomaly |
|---|---|---|---|---|---|
| **A** | `POST /api/v1/auth/login` | `AuthController.java:40` | `permitAll` | `api.js:604` -> `auth.js:74`, `api.js:489` | Khớp payload `{ usernameOrEmail, password }`; token lưu `localStorage('glp.auth')` (rủi ro nếu có XSS). |
| **A** | `POST /api/v1/auth/register` | `AuthController.java:31` | `permitAll` | `api.js:604` -> `auth.js:104`, `api.js:519` | `AuthRegisterRequest.username` yêu cầu `@Size(min=4, max=50)`, nhưng Quick Auth Modal dùng `minlength="3"` (`api.js:423`), còn `auth.html:118` không có `minlength` lẫn check độ dài ở JS. |
| **A** | `GET /api/v1/auth/me` | `AuthController.java:48` | `authenticated` | `api.js:604` -> `api.js:147` (`syncAuthSession`) | `syncAuthSession()` nuốt mọi lỗi non-401 (`catch (_) { return getAuth(); }`) khiến token stale vẫn báo `SQL` connected; `auth.js:138-139` không `await` trước `renderServerBanner()`. |
| **A** | `POST /api/v1/auth/logout` | `AuthController.java:58` | `permitAll` (`SecurityConfig:57`) | `api.js:288` (`performLogout`, bypasses `request()`) | `SecurityConfig` để `permitAll`, nhưng `JwtAuthenticationFilter` chạy trước và ném `401` nếu `Authorization: Bearer` hết hạn/sai chữ ký (`AuthServiceImpl:113-118`). Frontend bỏ qua lỗi và không xóa cache Demo/Mastery. |
| **B** | `GET /api/health` | `HealthController.java:20` | `permitAll` | `api.js:119` (`checkServerHealth`) | Cache theo biến module `__serverHealthCache`; dùng chung nhiều trang. |
| **B** | `GET /api/v1/home/overview` | `HomeController.java:18` | `permitAll` | `api.js:605` -> `home.js` | `HomeServiceImpl:25-31` luôn lấy Stage active có `chapterNo ASC, stageNo ASC` (luôn là Stage 1, không cá nhân hóa theo user). `home.js:85-196` tự chèn fake data nếu lỗi mà không báo. |
| **B** | `GET /api/v1/games` | `GameController.java:20` | `permitAll` | `api.js:605` (không được trang nào gọi) | Trả tất cả game; `home.js` chỉ lấy `featuredGames` từ `/home/overview`. |
| **B** | `GET /api/v1/games/featured` | `GameController.java:29` | **`authenticated()`** (thiếu khỏi `permitAll`) | Không có wrapper trong `api.js` | **Bug phân quyền endpoint:** `SecurityConfig:59` chỉ mở `/api/v1/games`, thiếu `/api/v1/games/featured` -> trả `401` nếu gọi khi chưa login. |
| **C** | `GET /api/v1/lex-raid/stages` | `LexRaidController.java:21` | `permitAll` | `api.js:606` -> `minigame.js:2557`, `home.js` | Dùng `stageId` để lọc stage hợp lệ; tên/lore Stage ở DB (`Compiler Gate`...) lệch hoàn toàn với `raid-registry.js` (`Bến Cảng Khởi Đầu`...). |
| **C** | `GET /api/v1/lex-raid/stages/recommended` | `LexRaidController.java:26` | `permitAll` | `api.js:606` (`getRecommendedStage`) | Wrapper tồn tại nhưng chưa được `home.js` hay trang nào gọi. |
| **C** | `GET /api/v1/lex-raid/stages/{stageId}` | `LexRaidController.java:31` | `permitAll` | `api.js:606` -> `minigame.js:2592` | `stage.boss.avatarUrl` được trả nhưng nhiều nơi (`home.js:155`, `minigame.js:1051`) tự ghép theo theme `portrait-boss-{theme}.png`. |
| **C** | `GET /api/v1/lex-raid/stages/{stageId}/runtime` | `LexRaidController.java:36` | `permitAll` | `api.js:606` -> `minigame.js:2626` | **`F-01` Leak:** trả `coreWord`, `coreWords[].coreWord`, `topicWords`, `vocabulary` plaintext không cần auth; `minigame.js` phụ thuộc trực tiếp vào plaintext `coreWord` cho mask/gợi ý/refill board. |
| **C** | `POST /api/v1/lex-raid/sessions/start` | `LexRaidController.java:41` | `authenticated` | `api.js:606` -> `minigame.js:2684` | Frontend truyền `heroCode` đọc từ `applyLoadout()` vốn bị `/account/loadout` ghi đè thành `warrior` nếu chọn `arcane_mage` (`F-20`). |
| **C** | `GET /api/v1/lex-raid/sessions/{raidSessionId}` | `LexRaidController.java:48` | `authenticated` | `api.js:606` (`getRaidSession`, **không gọi**) | Refresh trang `minigame.html` luôn tạo session mới, bỏ lại session cũ `IN_PROGRESS` mồ côi. |
| **C** | `POST /api/v1/lex-raid/sessions/{raidSessionId}/sync` | `LexRaidController.java:56` | `authenticated` | `api.js:606` -> `minigame.js:1681` | **Desync nặng (`F-21`):** Frontend gửi `currentRound, bossHpRemaining, bossShieldRemaining, rageValue, comboCount, totalScore`, nhưng backend `applySync()` bỏ qua toàn bộ chỉ số chiến đấu (chỉ lưu board JSON snapshot). |
| **C** | `POST /api/v1/lex-raid/sessions/{raidSessionId}/finish` | `LexRaidController.java:66` | `authenticated` | `api.js:606` -> `minigame.js:1631` | Backend tính `verifiedWon` từ server wave/HP và bỏ qua `scoreTotal/xpEarned` client gửi; nhưng cho phép `PRACTICE` vẫn nhận full XP/Coins trái thông báo UI (`F-24`). |
| **C** | `POST /api/v1/lex-raid/sessions/{raidSessionId}/submit-word` | `LexRaidController.java:76` | `authenticated` | `api.js:606` -> `minigame.js:1798` | DTO `LexRaidSubmitWordRequest` có `actionId`, nhưng backend không đọc `actionId` (`F-07`) và frontend cũng không gửi `actionId` (`minigame.js:1798`). Chuyển Wave 1–4 ở backend làm gãy check `bossHp <= 0` ở client (`F-21`). |
| **C** | `POST /api/v1/lex-raid/sessions/{raidSessionId}/guess-core-word` | `LexRaidController.java:85` | `authenticated` | `api.js:606` -> `minigame.js:2015` | Không có `actionId` idempotency; client chỉ gọi khi `state.raidSessionId && activeCoreWordId` (nếu thiếu ID sẽ fallback sang check plaintext local `2069`). Client tự hardcode `bossHp = 0` và `triggerBossDeathAndNextWave()` làm sai `waveIndex`/`bossHp` với server. |
| **C** | `POST /api/v1/lex-raid/sessions/{raidSessionId}/cast-skill` | `LexRaidController.java:94` | `authenticated` | `api.js:606` -> `minigame.js:2378` | Có `actionId` DB idempotency tốt; nhưng trên server không trừ/tích trạng thái Burn/Frost theo lượt Boss vì server không có lượt Boss. |
| **D** | `GET /api/v1/quiz/sets` | `QuizController.java:21` | `permitAll` | `api.js:607` -> `games-lite.js` | Logged-out vẫn tải được list SQL sets và nút *"Chơi thử (Demo)"*, nhưng khi Start lại mở bộ câu hỏi OOP demo cứng, bỏ qua bộ đề SQL đã chọn (`F-27`). |
| **D** | `GET /api/v1/quiz/sets/{questionSetId}` | `QuizController.java:26` | `permitAll` | `api.js:607` (`getQuizSet`) | Backend không kiểm tra `questionSet.status == ACTIVE` trước khi trả đề. |
| **D** | `POST /api/v1/quiz/sessions/start` | `QuizController.java:31` | `authenticated` | `api.js:607` -> `games-lite.js` | Không check `status == ACTIVE` hay `questions.isEmpty()`. `QuizSessionDto` thiếu `coinsEarned`. |
| **D** | `POST /api/v1/quiz/sessions/{gameSessionId}/submit` | `QuizController.java:38` | `authenticated` | `api.js:607` -> `games-lite.js:488-491` | Chỉ gửi `selectedAnswerId` (chưa xử lý riêng câu tự luận/fill-blank nếu có). Nếu retry gặp lỗi 400 trùng câu, UI bị kẹt vĩnh viễn ở câu hiện tại (`games-lite.js:527`). |
| **F** | `GET /api/v1/volcard/topics` | `VolcardController.java:20` | `permitAll` | `api.js:608` -> `volcard.js:445` | Đếm tổng set không lọc `isActive`; frontend fallback `FALLBACK_TOPICS` nếu mảng rỗng nhưng giữ nhãn `sql`. |
| **F** | `GET /api/v1/volcard/topics/{topicId}/sets` | `VolcardController.java:25` | `permitAll` | `api.js:608` -> `volcard.js` | Giao diện không hiện empty state rõ ràng nếu topic không có set. |
| **F** | `GET /api/v1/volcard/sets/{vocabularySetId}/cards` | `VolcardController.java:30` | `permitAll` | `api.js:608` -> `volcard.js` | `VolcardServiceImpl:77-93` bỏ qua cờ `isActive` của set/word và load tất cả từ vào RAM trước khi phân trang. `VocabularyWord` không có IPA/example/audio URL (`F-35`). |
| **G** | `GET /api/v1/account/options` | `AccountController.java:23` | `permitAll` | `api.js:609` (`getAccountCatalog`) | `units` thiếu `arcane_mage`; `avatars` trả `/ui/assets/imgs/avatar1..3.png` và gán tên Lancer/Archer ngược thứ tự so với `api.js:108-112` (`F-34`). |
| **G** | `GET /api/v1/account/loadout` | `AccountController.java:28` | `authenticated` | `api.js:609` -> `minigame.js:439`, `account.js` | Đọc bảng `user_loadouts` cũ, chứa `warrior` ngay cả khi user chọn `arcane_mage` ở `/progression/loadout` (`F-20`). |
| **G** | `PUT /api/v1/account/loadout` | `AccountController.java:40` | `authenticated` | `api.js:609` -> `account.js:800` | Từ chối `arcane_mage` bằng HTTP `400`; `AccountController:54-65` lộ `root.getMessage()` nội bộ khi ném exception (`F-33`). |
| **G** | `GET /api/v1/account/profile` | `AccountController.java:34` | `authenticated` | `api.js:610` -> `account.js` | `avatarUrl` luôn `null` lúc đăng ký và không có endpoint/UI sửa profile hay đổi mật khẩu. |
| **G** | `GET /api/v1/progression` | `ProgressionController.java:25` | `authenticated` | `api.js:611` -> `home.js:361`, `account.js`, `minigame.js:2547` | Ghi đè trực tiếp `localStorage('glp.p5.demoProgression.v1')` qua `hydrateFromServerSnapshot` (`F-23`). |
| **G** | `GET /api/v1/progression/heroes` | `ProgressionController.java:32` | `authenticated` | `api.js:611` (`getProgressionHeroes`, không gọi) | Hợp đồng khớp `ProgressionSnapshotDto`, hiện frontend chỉ dùng `GET /api/v1/progression`. |
| **G** | `GET /api/v1/progression/skills` | `ProgressionController.java:39` | `authenticated` | `api.js:611` (`getProgressionSkills`, không gọi) | Frontend đọc catalog kỹ năng cố định từ `raid-registry.js`, dễ lệch hệ số SP với backend Stage 5–6 (`F-30`). |
| **G** | `POST /api/v1/progression/skills/learn` | `ProgressionController.java:47` | `authenticated` | `api.js:611` -> `account.js:344-362` | Thiếu lock nút `#inspectUpgradeBtn` trong lúc `await` -> double-click tiêu tốn 2 SP liên tiếp (`F-25`). |
| **G** | `POST /api/v1/progression/skills/upgrade` | `ProgressionController.java:54` | `authenticated` | `api.js:611` -> `account.js:344-362` | Giống `/learn`: không khóa nút khi request đang chạy. |
| **G** | `PUT /api/v1/progression/loadout` | `ProgressionController.java:61` | `authenticated` | `api.js:611` -> `account.js:30-42, 173, 367, 553, 586, 799` | Frontend mutate `RaidProgressionStore` **trước** khi gọi API và không rollback nếu lỗi; không khóa race condition khi bấm nhanh (`F-25`). |
| **E** | `GET /api/v1/mastery` | `MasteryController.java:21` | `authenticated` | `api.js:612` -> `volcard.js`, `account.js` | `account.js:638` không dùng `liveMastery.items` để dựng danh sách từ, mà lấy từ `localStorage('glp.wordJournal')` (`F-22`). |
| **E** | `POST /api/v1/mastery/recall-challenge` | `MasteryController.java:28` | `authenticated` | `api.js:612` -> `volcard.js:206`, `account.js` | Không giới hạn tần suất tạo thử thách; options cố định 3 phần tử sắp xếp alphabet (`F-09`). `account.js:698` có thể gửi nhầm `wordId` theo `[idx]`. |
| **E** | `POST /api/v1/mastery/recall` | `MasteryController.java:36` | `authenticated` | `api.js:612` -> `volcard.js:224`, `account.js` | `MasteryServiceImpl:150-152` không đối chiếu `selectedWord` có nằm trong `optionsJson` (`F-09`); trên `volcard.html`, `#flashWord` vẫn hiện đáp án ngay cạnh hộp câu hỏi. |

---

## 4. Flow-by-Flow Deep Audit (Flows A–H)

### Flow A — Authentication & Session Management
- Form đăng ký tại `auth.html:118, 129` không đặt thuộc tính HTML `minlength="4"` (trong khi `AuthRegisterRequest.java:12-14` ràng buộc username tối thiểu 4 ký tự), và Quick Auth Modal tại `api.js:423` đặt sai `minlength="3"`. Nếu người dùng gõ username 3 ký tự trên modal hoặc trang auth, trình duyệt cho submit và nhận lỗi 400 từ backend.
- `api.js:140-172` (`syncAuthSession()`) bắt mọi exception bằng `catch (_) { return getAuth(); }`. Khi `/api/v1/auth/me` gặp 500 hoặc mất kết nối, session vẫn giữ `isBackendConnected() === true` với JWT cũ trong `localStorage`. Ngoài ra `auth.js:138-139` gọi `syncAuthSession()` không có `await` rồi gọi ngay `renderServerBanner()`, tạo race condition hiển thị trạng thái đăng nhập cũ trong tích tắc trước khi event `glp:auth-changed` kịp sửa.
- `SecurityConfig.java:57` mở `permitAll()` cho `/api/v1/auth/logout`, nhưng `JwtAuthenticationFilter:58-79` chạy trước phân quyền và ném `BadCredentialsException` (`401`) nếu token gửi kèm đã hết hạn hoặc bị thu hồi. `api.js:281-289` phải dùng `fetch` trực tiếp ngoài `request()` và nuốt lỗi.
- `JwtTokenService.java:46-52, 167-172`: ở profile non-`prod` (`dev`), secret rỗng tạo key ngẫu nhiên mới mỗi lần khởi động JVM, làm toàn bộ JWT đang lưu ở `localStorage` của trình duyệt gãy đồng loạt ngay khi restart server; ở `prod` chỉ kiểm tra độ dài `>= 32` ký tự mà không chặn giá trị placeholder.
- **Lỗ hổng tách biệt phiên (`F-23`):** `api.js:54-57` (`clearAuth`) chỉ xóa `glp.auth`, giữ nguyên `glp.p5.demoProgression.v1`, `glp.account.prefs` và `glp.wordJournal`.

### Flow B — Home Dashboard
- `HomeServiceImpl.java:25-31` truy vấn `recommendedStage` bằng cách lấy Stage active đầu tiên theo `chapterNo ASC, stageNo ASC`, tức là **luôn gợi ý Stage 1** kể cả với người chơi đã hoàn thành Stage 4–6.
- `home.js:85-131, 133-196, 375-384`: Khi `getHomeOverview()` lỗi hoặc trả danh sách rỗng, block `catch (_)` âm thầm dựng dữ liệu giả (`Lex Captain 12400 XP`, `Crabby` stage) và chủ động xóa thông báo trạng thái (`home.js:267, 271, 275`), không cảnh báo người dùng rằng dữ liệu bảng xếp hạng/nhiệm vụ đang là dữ liệu demo tĩnh. Ngoài ra `home.js:155` hardcode `/ui/assets/ui/avatars/portrait-boss-crabby.png`, bỏ qua `data.boss?.avatarUrl`.
- `home.js:299-325`: Chọn lớp nhân vật ở Hero Companion Dock chỉ cập nhật `RaidProgressionStore` cục bộ + `glp.account.prefs`, hoàn toàn không gọi API lưu về backend. Khi refresh trang hoặc quay lại Home, `refreshHomeData()` gọi `hydrateFromServerSnapshot()` (`home.js:361`) và âm thầm khôi phục hero cũ từ server.
- `GameController.java:29` (`GET /api/v1/games/featured`) bị bỏ sót khỏi danh sách `permitAll()` tại `SecurityConfig.java:44-66` (trả `401` khi chưa đăng nhập), may là `home.js` hiện đang lấy game qua `/api/v1/home/overview`.

### Flow C — LexRaid RPG Combat & Multi-Wave Arena
- **Tiết lộ Core Word (`F-01`):** `GET /api/v1/lex-raid/stages/{stageId}/runtime` nằm dưới `permitAll` (`SecurityConfig:61`) và trả nguyên plaintext `coreWord`, danh sách `coreWords[].coreWord`, `topicWords` và toàn bộ `vocabulary` (`LexRaidStageRuntimeDto.java:14-31`). Kiểm tra `minigame.js:223-236, 275-277, 1110-1112, 1272` cho thấy client trực tiếp phụ thuộc vào mảng plaintext này để đếm số ô `?`, tạo board fallback, refill chữ cái đảm bảo ghép được Core Word, và mở chữ gợi ý (`useRevealLetterHint` chỉ tự mở từ RAM client, không gọi API).
- **Lỗ hổng Server Authority (`F-21` / `F-06`):**
  - Dù có sẵn entity & repository `BossActionEvent` và `RaidRound`, không có bất kỳ service nào gọi chúng. `LexRaidServiceImpl` không có endpoint/logic cho lượt đánh của Boss, không giảm `playerHp` (trừ lúc init từ `heroSpec.baseHp` và skill hồi máu), không tăng `currentRound`, và không kiểm tra hết giờ mỗi lượt. Toàn bộ cơ chế Boss đánh (`bossTurn`), mất máu người chơi (`state.playerHp -= bossDmg`), giới hạn lượt (`maxTurns`), và hiệu ứng theo lượt quái vật (`Burn`/`Frost`/`Stun`/Phase 2) nằm hoàn toàn trong `minigame.js:1348-1456`.
  - Khi đồng bộ lên `/sync`, `applySync()` (`LexRaidServiceImpl:1120-1132`) bỏ qua `currentRound`, `bossHpRemaining`, `playerHp`, `totalScore` gửi từ client. Kết quả là ở Backend Mode, server nghĩ hero vẫn 112/112 HP ở Round 1, trong khi client có thể đã tụt máu và kích hoạt `finishBattle(false)`.
- **Gãy chuỗi chuyển Wave 1–4 ở Backend Mode (`F-21`):**
  - Trong `LexRaidServiceImpl.submitWord()`, khi đòn đánh kết liễu Boss ở Wave 1–4, hàm `resolveWaveAdvanceOrWin()` tăng `waveIndex` sang Wave kế và nạp lại `bossHpRemaining` của Wave mới ngay trong cùng request.
  - Phía `minigame.js:1840-1850` chỉ cập nhật `state.bossHp` (= HP đầy của Wave mới) và kiểm tra `if (state.bossHp <= 0)` ở dòng **1965** -> **luôn là `false`**. Do đó `triggerBossDeathAndNextWave()` không chạy sau `submitWord`, bỏ qua hoạt ảnh nổ chết Boss, không đổi `state.bossTheme`, không bật banner chuyển Wave, và `state.serverEncounterRoster` (gán ở dòng `2702`) không được đọc ở bất cứ đâu.
  - Ở `guessCoreWord()` (`minigame.js:2031, 2048-2049`), client hardcode `state.bossHp = 0` và gọi `triggerBossDeathAndNextWave()`, khiến dòng `1711-1715` tự tăng `waveIndex` lần nữa và đặt `bossHp = stage.boss.baseHp`, gây lệch trực tiếp với `bossHpRemaining` theo hệ số Wave trên server.
  - Nếu thiếu `activeCoreWordId`, dòng `2013` rơi sang nhánh Preview `if (guess === target)` (`2069`) ngay cả khi đang có `raidSessionId`.
- **Sai lệch HUD & Chỉ số (`F-30`):** `minigame.js:1074` hiển thị `Turn ${state.turn}/${stage.turnLimit || 5}`, trong khi logic kết thúc trận tại `1448` lấy `maxTurns = Math.max(turnLimit || 5, 10)` -> HUD hiển thị kiểu `7/5` từ lượt thứ 6. Đồng thời `minigame.js:621` gán `state.totalWaves = coreWords.length`, ghi đè giá trị `session.totalWaves` từ server (`2693`).
- **Mâu thuẫn Practice Mode & Bypass Campaign (`F-24`):** Bấm `#modePracticeBtn` trong trận (`2771`) chỉ bật `timeSec = 0` (`∞`) và `99` hints ở client trong khi `RaidSession` ở backend vẫn giữ `playMode = CAMPAIGN`. Và ngay cả khi chọn `mode=practice` từ đầu, `LexRaidServiceImpl:1068-1103` vẫn thưởng đầy đủ XP & Gold (`RewardTransaction`), mâu thuẫn thông báo *"không tính thưởng xếp hạng"* ở `minigame.js:733`.
- **Gãy chọn Arcane Mage vào trận (`F-20`):** `minigame.js:439, 449` lấy `getAccountLoadout()` (`warrior` do `/account/loadout` không hỗ trợ Arcane Mage) đè lên `progression.selectedHeroCode` (`arcane_mage`).

### Flow D — Quiz & Offline Mini-Games (`Memory`, `Speed Math`, `Code Puzzle`)
- `QuizServiceImpl:47-65` không kiểm tra trạng thái `ACTIVE` của `QuestionSet` ở cả `getQuestionSetDetail()` lẫn `startSession()`, và `loadQuestions()` (`231-249`) không báo lỗi nếu bộ đề có 0 câu. Điều kiện kết thúc quiz ở `QuizServiceImpl:173` kiểm tra `answeredCount >= questionSet.getTotalQuestions()`, nên nếu metadata `totalQuestions` lớn hơn số câu hỏi thực tế trong DB thì session không bao giờ chuyển sang `COMPLETED`.
- **Bẫy Quiz Demo khi chưa đăng nhập (`F-27`):** Do `GET /api/v1/quiz/sets` là `permitAll`, người dùng chưa đăng nhập vẫn thấy toàn bộ tên các bộ đề thật từ SQL Server (kèm nhãn *"Chơi thử (Demo)"*), nhưng khi bấm bắt đầu, `games-lite.js:190-192, 281-298` bỏ qua bộ đề vừa chọn và luôn chạy mảng `fallbackQuestions` cố định (`Polymorphism`, `Authentication`, `CI`...).
- Khi submit câu trả lời, `games-lite.js:488-491` chỉ gửi `selectedAnswerId`, và `QuizSubmitAnswerResultDto` / `QuizSessionDto` chưa cập nhật `coinsEarned` ở các câu trung gian. Nếu rớt mạng sau khi server đã commit attempt, lần bấm xác nhận lại nhận HTTP `400` (*"Cau hoi nay da duoc tra loi..."*) và `games-lite.js:527` giữ nguyên người dùng ở câu đó không có nút bỏ qua hay resync tiến độ.
- Các game `Memory` (`memory.html`), `Speed Math` (`speed-math.html`) và `Code Puzzle` (`code-puzzle.html`) chạy 100% offline tại `games-lite.js`, hiển thị rõ nhãn *"Luyện Tập Offline / Không lưu SQL"* ở UI và không hứa hẹn sai phần thưởng server.

### Flow E — Mastery & Recall Challenge
- **Lỗi logic `MASTERED` (`F-03`):** Trong `LexRaidServiceImpl:1152-1185`, mỗi lần tìm thấy từ trên bàn cờ (`found=true`) được cộng **+8 `masteryScore`** bất kể có từng làm bài Recall hay không; đạt `>= 50` điểm là chuyển thành `MASTERED` với `timesReviewed = 0, timesAnsweredCorrect = 0`, dẫn đến mâu thuẫn `masteredCount > uniqueReviewedCount` ở `MasteryServiceImpl:53-54`.
- **Lỗi Validation Recall (`F-09`):** `MasteryServiceImpl:150-152` chỉ so khớp `expected.equals(normalize(selectedWord))`, không kiểm tra `selectedWord` có thuộc `challenge.getOptionsJson()`; 3 lựa chọn luôn được sắp xếp theo thứ tự alphabet deterministically; không giới hạn số lượng challenge tạo mới cho cùng một từ (`POST /recall-challenge`).
- **Lỗi nặng ở Character Hall Mastery Tab (`F-22`):** `account.js:638-760` bỏ qua `liveMastery.items` khi render bảng từ vựng và lấy danh sách trực tiếp từ `localStorage('glp.wordJournal')`. Khi `glp.wordJournal` trên máy không khớp `liveMastery.items` (hoặc đăng nhập từ trình duyệt mới/khác tài khoản), người dùng không thấy từ đã học từ SQL hoặc gặp fallback `(liveMastery?.items || [])[idx]` (`account.js:698`) gửi nhầm `wordId` của từ khác lên backend! Nếu `createMasteryChallenge` lỗi, dòng `729` nuốt lỗi `catch (_) {}` và chấm Recall giả bằng `localStorage`.

### Flow F — Volcard Flashcards
- `VolcardServiceImpl:77-93` không kiểm tra cờ `isActive` của `VocabularySet` khi gọi `/sets/{id}/cards` và không lọc `isActive` của `VocabularyWord`, đồng thời nạp toàn bộ từ trong set vào bộ nhớ rồi mới lọc CEFR/search và cắt trang bằng tay. `getTopics()` (`45`) cũng đếm cả bộ/từ không active.
- `volcard.js:445-446`: nếu SQL Server trả mảng topics rỗng `[]`, `volcard.js` vẫn để `backendSource = 'sql'` nhưng tự gán `FALLBACK_TOPICS` (ID `1, 2, 3`) và gọi tiếp `/api/v1/volcard/topics/1/sets`.
- Thực thể `VocabularyWord.java:11-38` và giao diện `volcard.html:123-158` không có trường ví dụ ngữ cảnh (`example`), phiên âm IPA, hay URL file âm thanh riêng (chỉ có định nghĩa Việt/Anh, POS, CEFR và phát âm qua `window.speechSynthesis`). Trên `volcard.html`, khi mở Recall Challenge (`volcard.js:184`), từ tiếng Anh đáp án `#flashWord` vẫn hiện rõ ngay cạnh câu hỏi.

### Flow G — Account, Profile, Loadout & Skill Tree Progression
- **Dual Loadout Split-Brain (`F-20`):** Xem Mục 1 và Flow C. `AccountServiceImpl:137-142` chặn `arcane_mage`, còn `ProgressionServiceImpl` chấp nhận; `account.js:800` tự đổi `arcane_mage` thành `warrior` khi ghi `/api/v1/account/loadout`, trong khi click chọn Hero trực tiếp (`159-182`) chỉ cập nhật `/api/v1/progression/loadout`.
- **Optimistic Mutation không Rollback & Thiếu Locking (`F-25`):** Các hàm chọn Hero (`account.js:163`), nâng cấp skill (`344-362`), lắp/tháo chiêu (`364-375, 551-591`) đều sửa `RaidProgressionStore` ngay trong `localStorage` trước khi API phản hồi và không rollback nếu `PUT/POST` thất bại; nút `#inspectUpgradeBtn` và các nút `PUT /progression/loadout` không bị vô hiệu hóa khi đang `await`, dẫn đến rủi ro double-click trừ 2 SP hoặc đè thứ tự phản hồi mạng.
- **Lộ Exception Nội Bộ & Thiếu Profile Controls (`F-33`):** `AccountController:54-65` trả `root.getMessage()` trong HTTP 400. Hệ thống chưa có UI/endpoint đổi mật khẩu hoặc cập nhật tên/avatar URL tùy chỉnh.
- **Lệch Catalog & Balance (`F-30`, `F-34`):** `AccountServiceImpl:91-101` thiếu `arcane_mage`, trả đường dẫn `/ui/assets/imgs/avatar1..3.png` và gán tên `Lancer Crest` cho `avatar2` / `Archer Crest` cho `avatar3`, ngược với mapping ở `api.js:108-112` (`avatar2 -> avatar-ts-18` Archer, `avatar3 -> avatar-ts-8` Lancer). `raid-registry.js:253, 259-279` ghi thưởng `+4 SP` cho Stage 5 & 6 và đặt tên Stage/Boss theo theme hải tặc (`Bến Cảng Khởi Đầu / Crabby`), khác với `ProgressionServiceImpl:274, 475-484` (`+3 SP`) và Stage DB (`Compiler Gate`, `Network Citadel`...).

### Flow H — Demo vs Backend Mode & Vercel Deployment
- `vercel.json` (root, 1–28) và `src/main/resources/FrontEnd/vercel.json` (1–26) chỉ chứa `redirects` (`/app` -> `/`) và `rewrites` trỏ thẳng tới file tĩnh trong `src/main/resources/FrontEnd/`. **Không có rule `/api/(.*)` hay serverless function nào.** `.vercelignore` cũng loại trừ toàn bộ `src/main/java/`, `pom.xml`, `preview-server.js`.
- Hệ quả khi mở bản Vercel production (`build-info.json: mode: "vercel-production-static"`):
  - `checkServerHealth()` nhận 404 -> `online: false`.
  - Trang Home, Volcard, LexRaid tự rơi về Demo (lưu `localStorage`); nhưng trên trang Quiz, `auth.html`, hoặc các nút bấm cần đăng nhập (`heroQuickAuthBtn`), thao tác gọi backend đều báo lỗi kết nối/404 hoặc không thể đồng bộ SQL.
  - Ngoài ra `ViewController.java:17-98` trên Spring Boot dùng HTTP 302 redirect lộ URL `/ui/src/pages/*.html`, còn `vercel.json` giữ URL sạch `/app/*`.

---

## 5. Findings Register (`F-20` onward)

### `F-20` — Split-Brain Hero Loadout APIs (`arcane_mage` bị ép về `warrior` khi vào LexRaid)
- **Severity:** P1 (High) | **Confidence:** High | **Status:** Confirmed by source
- **Affected Flow:** Flow C, Flow G
- **File:Line:** `AccountServiceImpl.java:137-142`, `AccountController.java:40-41`, `ProgressionController.java:61-64`, `account.js:159-182, 795-801`, `minigame.js:439, 449-452, 2688`
- **Frontend Behavior:** Khi chọn Hero trực tiếp trên Account Hall (`account.js:159-182`), UI chỉ gọi `PUT /api/v1/progression/loadout`; khi bấm `#saveLoadoutBtn` (`account.js:799-801`), nếu `unitCode === 'arcane_mage'`, frontend gửi `arcane_mage` lên `/api/v1/progression/loadout` nhưng gửi fallback `'warrior'` lên `/api/v1/account/loadout`. Khi mở LexRaid, `minigame.js:439, 449` gọi `getAccountLoadout()` trước và viết `remote?.selectedUnitCode || remote?.unitCode || demoUnit`.
- **Backend Behavior:** `AccountServiceImpl.saveLoadout()` kiểm tra `ALLOWED_UNITS = Set.of("warrior", "lancer", "archer")` và ném `IllegalArgumentException("Arcane Mage hien chi ho tro o che do Demo Progression")` (`137-139`), khiến `dbo.user_loadouts` không bao giờ lưu được `arcane_mage` và lệch khỏi `dbo.user_progression_wallets.selected_hero_code`.
- **Mismatch / Risk:** Hai bảng và hai API giữ cùng một khái niệm `selectedHero` nhưng kiểm tra khác nhau; `minigame.js` ưu tiên đọc nguồn cũ không hỗ trợ `arcane_mage`.
- **Impact:** Người chơi đã mở khóa và chọn **Arcane Mage** trên Account Hall vẫn bị âm thầm ép xuất trận với **Warrior** khi vào `minigame.html`, và `RaidSession` ở backend khởi tạo với `heroCode = "warrior"`.
- **Repro Steps:** 1) Đăng nhập, mở khóa và chọn `arcane_mage` ở Account Hall -> 2) Mở `/app/minigame` -> 3) Quan sát `applyLoadout()` nhận `unitCode: 'warrior'` từ `GET /api/v1/account/loadout` và bắt đầu session với Warrior.
- **Recommended Fix:** Cho phép `arcane_mage` ở `AccountServiceImpl` (khi `heroOwnershipRepository` đã mở khóa) hoặc hợp nhất `minigame.js` đọc `selectedHeroCode` từ `ProgressionController` làm nguồn chân lý duy nhất.

---

### `F-21` — Chiến đấu theo lượt, Boss phản công, điều kiện thua & chuyển Wave 1–4 ở Backend Mode bị mất đồng bộ
- **Severity:** P0 (Critical) | **Confidence:** High | **Status:** Confirmed by source (mở rộng `F-06`)
- **Affected Flow:** Flow C
- **File:Line:** `BossActionEvent.java:11`, `RaidRound.java:11`, `BossActionEventRepository.java`, `RaidRoundRepository.java`, `LexRaidServiceImpl.java:307-336, 408-602, 1056-1060, 1120-1132`, `LexRaidBalanceConfig.java:21-24`, `minigame.js:621, 1363-1456, 1697-1738, 1840-1850, 1964-1975, 2026-2053, 2418-2422, 2702`
- **Frontend Behavior:** `minigame.js` tự chạy đồng hồ đếm ngược, tự gọi `bossTurn()` trừ `state.playerHp`, tự tăng `state.turn`, tự kiểm tra thua (`state.playerHp <= 0 || state.turn > maxTurns`), và gọi `/sync`. Khi nhận kết quả `submitWord` hoặc `castSkill`, `minigame.js:1965` kiểm tra `if (state.bossHp <= 0)` để kích hoạt `triggerBossDeathAndNextWave()`. Với `guessCoreWord`, dòng `2031` gán cứng `state.bossHp = 0` và gọi `triggerBossDeathAndNextWave()` (`1711-1715`) tự tăng `waveIndex` và đặt HP = `stage.boss.baseHp`.
- **Backend Behavior:** `BossActionEvent` và `RaidRound` không được bất kỳ service nào gọi; `LexRaidServiceImpl` không có endpoint/hành động Boss tấn công, không giảm `playerHp`, không tăng `currentRound`, không đọc `LexRaidBalanceConfig` `chapterRules` (`bossAtkBase`, `timeSec`). `applySync()` chỉ lưu board snapshot JSON, bỏ qua `currentRound`, `bossHpRemaining`, `totalScore`. Trong `submitWord`, backend tự chuyển wave ngay trước khi trả DTO nên `bossHpRemaining` đã là HP đầy của Wave mới (> 0).
- **Mismatch / Risk:** Trạng thái HP người chơi, số lượt và thất bại do hết lượt/hết máu chỉ tồn tại trên client; chuyển Wave 1–4 qua `submitWord` làm `state.bossHp <= 0` luôn sai khiến hoạt ảnh chết của Boss, chuyển sprite Boss từ `serverEncounterRoster` (gán ở `2702` nhưng bỏ không) và entrance banner bị bỏ qua hoàn toàn; còn `guessCoreWord` làm lệch `waveIndex` và `bossMaxHp`/`bossShield` so với server.
- **Impact:** Sai lệch nghiêm trọng giữa diễn biến hiển thị và database; làm hỏng UX đa Wave ở chế độ SQL Server; tạo bề mặt gian lận client-side (tắt `bossTurn` hoặc sửa state JS vẫn thắng 5 Wave dễ dàng vì server không trừ máu Hero).
- **Repro Steps:** 1) Đăng nhập và vào Stage 1 ở `/app/minigame` -> 2) Submit các từ đánh chết Boss Wave 1 bằng `submitWord` -> 3) Quan sát Boss Wave 2 xuất hiện tức thì không có animation chết, không đổi hình/tên quái theo roster mới. 4) Hoặc để hết timer 45s cho `bossTurn` chạy nhiều lần: client `playerHp` giảm và `sync()` trả về thành công nhưng DB `raid_sessions.player_hp` không đổi.
- **Recommended Fix:** Triển khai cơ chế server-side turn/boss counter-attack dùng `RaidRound` & `BossActionEvent` (hoặc server response `waveCleared` / `defeatedBoss` flag tách biệt với `nextWaveHpRemaining`), và sửa `minigame.js` xử lý event chuyển Wave dựa trên cờ `waveChanged` + đọc `serverEncounterRoster` thay vì kiểm tra `bossHp <= 0` hoặc gán cứng `baseHp`.

---

### `F-22` — Mastery Tab trên Character Hall đọc `localStorage` sai nguồn, gửi nhầm `wordId` theo index mảng và nuốt lỗi Recall
- **Severity:** P1 (High) | **Confidence:** High | **Status:** Confirmed by source
- **Affected Flow:** Flow E, Flow G
- **File:Line:** `account.js:636-760` (`638-672, 696-700, 729-758`), `MasteryServiceImpl.java:53-54, 150-152`
- **Frontend Behavior:** `renderMasteryTab()` (`638-672`) dựng toàn bộ danh sách từ vựng từ `localStorage.getItem('glp.wordJournal')` thay vì `liveMastery.items`. Khi người dùng bấm Recall ở dòng thứ `idx`, dòng `698` tìm `(liveMastery?.items || []).find(...) || (liveMastery?.items || [])[idx]`. Nếu API `createMasteryChallenge` ném lỗi, dòng `729` `catch (_) {}` bỏ qua và dòng `732-758` tự chấm điểm demo cục bộ bằng `recordWordRecallAttempt()`. Ngoài ra UI gộp cả `REVIEWED_CORRECT` và `MASTERED` thành cùng nhãn `ĐÃ ÔN ✔` (`657, 663`).
- **Backend Behavior:** `GET /api/v1/mastery` trả danh sách thật từ `user_word_mastery` (`MasterySummaryDto.items`) kèm `wordId` và `masteryState`.
- **Mismatch / Risk:** Hợp đồng dữ liệu bị cắt đứt giữa `localStorage` của trình duyệt và DB SQL Server: tài khoản đăng nhập ở máy khác thấy danh sách trống dù DB có từ; tài khoản dùng chung trình duyệt thấy danh sách từ của người khác; và fallback `[idx]` tạo Recall Challenge cho một `wordId` hoàn toàn khác với từ hiển thị trên giao diện.
- **Impact:** Sai hỏng nghiệp vụ học tập và ôn tập SQL Mastery; người dùng làm bài test nghĩa của từ này nhưng hệ thống ghi nhận điểm/trạng thái cho từ khác hoặc chấm giả ở client khi rớt mạng.
- **Repro Steps:** 1) Đăng nhập tài khoản A có 3 từ trong `glp.wordJournal` -> 2) Chuyển sang tài khoản B trên cùng trình duyệt có list `liveMastery.items` khác thứ tự/từ -> 3) Bấm Recall từ không trùng text -> `account.js:698` lấy `liveMastery.items[idx]` gửi nhầm `wordId` lên server.
- **Recommended Fix:** Khi đã kết nối backend (`isBackendConnected()`), render Mastery Tab trực tiếp từ `liveMastery.items`, xóa bỏ fallback `[idx]` theo vị trí mảng, và hiển thị lỗi rõ ràng khi API Recall thất bại thay vì chấm demo.

---

### `F-23` — `clearAuth()` không dọn state Progression/Mastery cục bộ và `hydrateFromServerSnapshot` ghi đè Demo store
- **Severity:** P1 (High) | **Confidence:** High | **Status:** Confirmed by source
- **Affected Flow:** Flow A, Flow G, Flow H
- **File:Line:** `api.js:54-57`, `progression-store.js:7, 60-95, 500-557`, `minigame.js:2545-2550`, `account.js:636-700`
- **Frontend Behavior:** `progression-store.js:7` dùng chung 1 key duy nhất `localStorage('glp.p5.demoProgression.v1')` không gắn `userId`. Khi đăng nhập, `hydrateFromServerSnapshot()` ghi đè dữ liệu server của User vào đúng key Demo này (`554`). Khi đăng xuất, `clearAuth()` (`api.js:54-57`) chỉ xóa `glp.auth`, giữ nguyên `glp.p5.demoProgression.v1`, `glp.account.prefs` và `glp.wordJournal`.
- **Backend Behavior:** Backend quản lý trạng thái theo từng `userId` thông qua JWT; endpoint Demo không tồn tại ở server.
- **Mismatch / Risk:** Ô nhiễm trạng thái giữa các tài khoản khác nhau trên cùng trình duyệt và giữa Demo Mode với tài khoản SQL. Đồng thời nếu User B đăng nhập vào mà `GET /api/v1/progression` lỗi lúc khởi động (`minigame.js:2549`), client sẽ đọc lại hero/skill/SP của User A đang còn nằm trong `glp.p5.demoProgression.v1`.
- **Impact:** Lộ tiến trình tài khoản trước sang chế độ Demo công cộng hoặc sang tài khoản khác; mất dữ liệu Demo cá nhân của khách ngay khi họ thử đăng nhập 1 tài khoản.
- **Repro Steps:** 1) Đăng nhập tài khoản đã cày nhiều SP, mở Stage 6 -> 2) Đăng xuất -> 3) Mở `/app/account` ở chế độ Demo Progression -> Toàn bộ SP, skill, stage đã mở của tài khoản SQL vẫn hiển thị nguyên vẹn dưới danh nghĩa Demo cục bộ.
- **Recommended Fix:** Tách key `localStorage` riêng cho Demo (`demo`) và cache theo `userId` (`glp.prog.<userId>`, `glp.journal.<userId>`), đồng thời dọn cache user khi `clearAuth()` hoặc khi đổi `userId`.

---

### `F-24` — Mâu thuẫn phần thưởng Practice Mode và lỗ hổng chuyển sang Practice giữa trận Campaign
- **Severity:** P1 (High) | **Confidence:** High | **Status:** Confirmed by source (tinh chỉnh `F-02`)
- **Affected Flow:** Flow C
- **File:Line:** `minigame.js:704-737, 2684-2689, 2770-2771`, `LexRaidServiceImpl.java:1068-1116, 1224-1228`, `ProgressionServiceImpl.java:263-266`
- **Frontend Behavior:** Khi bật Practice Mode (`setPlayMode('practice')`), dòng `733` thông báo: *"Practice Mode: không giới hạn thời gian · mở rộng gợi ý học từ vựng (không tính thưởng xếp hạng)"*, đồng thời mở đồng hồ vô hạn (`∞`) và `99` lượt gợi ý (`freeHints`). Người chơi có thể bấm nút `#modePracticeBtn` ngay sau khi trận `CAMPAIGN` đã gọi `startRaidSession` (`2684-2689`).
- **Backend Behavior:** `LexRaidServiceImpl.finalizeGameSessionAndAward()` bỏ qua `clearCount`/`starsEarned` và `ProgressionServiceImpl` bỏ qua milestone SP/Hero ở `PRACTICE`, **nhưng vẫn tính và cộng đầy đủ `xpReward` và `coinReward` kèm `RewardTransaction` (`LEX_RAID_FINISH`) cho mode `PRACTICE`** (`1068-1103`). Hơn nữa backend không có API đồng bộ việc đổi `playMode`, nên trận bắt đầu là `CAMPAIGN` vẫn được kết thúc dưới dạng `CAMPAIGN`.
- **Mismatch / Risk:** 1) Mâu thuẫn giữa mô tả UI (*không tính thưởng*) với hành vi server (vẫn thưởng full XP/Vàng khi chơi Practice). 2) Chuyển `#modePracticeBtn` giữa trận cho phép người chơi bỏ giới hạn thời gian và lấy 99 gợi ý ở client trong khi backend vẫn công nhận chiến thắng Campaign (tính sao, mở ải mới, thưởng SP/Hero).
- **Impact:** Sai lệch kinh tế game & thông tin tới người chơi; cho phép vượt ải Campaign khó (Stage 4–6) mà không chịu áp lực thời gian.
- **Repro Steps:** 1) Mở `/app/minigame?stageId=1` (Campaign) -> 2) Sau khi trận đã load, bấm nút `Practice` ở header (`#modePracticeBtn`) -> 3) Timer đổi thành `∞` và lượt mở chữ tăng thành `99`, hoàn thành trận vẫn gửi `finishRaidSession` dưới session `CAMPAIGN` của server.
- **Recommended Fix:** Khóa chuyển đổi `#modeCampaignBtn`/`#modePracticeBtn` sau khi `RaidSession` backend đã bắt đầu (chỉ cho phép mở ván mới ở URL `?mode=practice`), và chốt với Product Owner xem Practice nên cấp `0 XP/Gold` (khớp UI) hay `25–30%` kèm cập nhật câu thông báo UI cho trung thực.

---

### `F-25` — Optimistic UI mutation trước khi server xác nhận & thiếu khóa chống double-click khi nâng cấp/lắp kỹ năng
- **Severity:** P1 (High) | **Confidence:** High | **Status:** Confirmed by source
- **Affected Flow:** Flow G
- **File:Line:** `account.js:30-42, 159-182, 344-375, 551-591, 795-818`
- **Frontend Behavior:** `selectHero` (`163`), `toggleSkillInLoadout` (`364, 551, 584`) gọi `RaidProgressionStore` sửa `localStorage` trước rồi mới gọi API (`saveServerHeroLoadout`). Nếu API thất bại (`catch (err)`), code chỉ hiện toast cảnh báo (`175, 370, 553, 586`) và không rollback `localStorage` hay re-fetch `/api/v1/progression`. Ngoài ra `#inspectUpgradeBtn` (`344-362`) và các nút trang bị loadout (`30-42`) không có biến cờ busy hay `disabled` trong lúc `await`.
- **Backend Behavior:** Mỗi request `POST /skills/learn`, `POST /skills/upgrade`, `PUT /progression/loadout` thực thi độc lập; thiếu lock ở client có thể gửi 2 request song song trừ SP liên tiếp hoặc ghi đè loadout sai thứ tự phản hồi mạng.
- **Mismatch / Risk:** UI hiển thị Hero/Skill đang ở trạng thái đã đổi dù server từ chối; người dùng bấm đúp vào nút nâng cấp vô tình tiêu 2 SP (từ Lv1 lên Lv3) hoặc gặp race condition out-of-order khi gán `hydrateFromServerSnapshot()`.
- **Impact:** Sai lệch dữ liệu UI so với database và mất SP ngoài ý muốn của người chơi.
- **Repro Steps:** 1) Ngắt backend/mạng -> 2) Nhấp chọn Hero hoặc lắp chiêu trong Account Hall -> 3) Toast lỗi xuất hiện nhưng thẻ kỹ năng/Hero vẫn sáng ở trạng thái mới chọn. Hoặc bấm nhanh 2 lần vào `#inspectUpgradeBtn` khi còn 2 SP -> tiêu cả 2 SP.
- **Recommended Fix:** Chờ API backend thành công (`hydrateFromServerSnapshot`) trước khi cập nhật state/UI ở SQL mode, và gắn trạng thái `disabled` / mutex `isMutatingProgression` khi các request mutation đang chạy.

---

### `F-26` — Vercel Production deployment thuần tĩnh không có `/api/*` rewrite hoặc backend proxy
- **Severity:** P1 (High) | **Confidence:** High | **Status:** Confirmed by source
- **Affected Flow:** Flow H (tất cả flows có backend)
- **File:Line:** `vercel.json:1-28`, `src/main/resources/FrontEnd/vercel.json:1-26`, `src/main/resources/FrontEnd/assets/data/build-info.json:1-9`, `.vercelignore:1-21`, `api.js:9-43`
- **Frontend Behavior:** Toàn bộ các trang gọi relative paths `/api/health`, `/api/v1/...`. Trên Vercel tĩnh (`mode: "vercel-production-static"`), mọi đường dẫn không khớp `rewrites` trong `vercel.json` trả về HTTP 404 (HTML/text). `api.js:24` parse JSON thất bại và ném lỗi `Request failed with status 404`.
- **Backend Behavior:** Spring Boot backend nằm ở `src/main/java` (bị `.vercelignore` loại khỏi bundle Vercel) và không được nối URL qua biến môi trường hay Vercel rewrite.
- **Mismatch / Risk:** Trang Home/Volcard/LexRaid tự chuyển sang Demo, nhưng trên `auth.html`, Quiz, hoặc khi người dùng bấm *"Lưu Tiến Trình" / "Ghi danh"* (`home.js`), hệ thống trả lỗi 404 khó hiểu hoặc hành xử nửa chừng.
- **Impact:** Trên link production duy nhất hiện tại trên Vercel, không thể dùng bất kỳ tính năng xác thực, SQL Mastery, Quiz thật hay lưu tiến trình nào trừ phi có backend origin và rewrite `/api/*` hợp lệ.
- **Repro Steps:** Truy cập link Vercel tĩnh hiện hành và bấm Đăng nhập/Đăng ký hoặc tải `/api/health` -> nhận `404 Not Found`.
- **Recommended Fix:** Khi triển khai backend Spring Boot lên cloud host, cấu hình `rewrites` `/api/(.*)` trong `vercel.json` tới backend origin (hoặc reverse proxy cùng domain/CORS chuẩn); trong lúc chạy static-only, hiển thị banner *"Static Preview Mode"* rõ ràng và khóa/ẩn các nút ghi SQL tránh lỗi 404.

---

### `F-27` — Lỗi hợp đồng Quiz: bẫy bộ đề Demo sai nội dung, thiếu check `ACTIVE`/empty set, và kẹt UI khi retry lỗi 400
- **Severity:** P2 (Medium) | **Confidence:** High | **Status:** Confirmed by source
- **Affected Flow:** Flow D
- **File:Line:** `QuizServiceImpl.java:47-65, 96, 112, 166-227, 231-249`, `games-lite.js:141-219, 252-298, 448, 488-491, 527`, `QuizQuestionDto.java:14-22`
- **Frontend Behavior:** Khi chưa đăng nhập, `games-lite.js:190-192, 281-298` vẫn tải `GET /api/v1/quiz/sets` (`permitAll`), hiển thị tên thật các bộ đề từ DB (ví dụ từ vựng IT) kèm nút `"Chơi thử (Demo)"`, nhưng lúc bấm Start lại bỏ qua bộ đề vừa chọn và luôn chạy `fallbackQuestions` (5 câu OOP/CI cố định). Ngoài ra chỉ gửi `selectedAnswerId` (`488-491`), và khi API `/submit` báo lỗi 400 (do retry sau timeout đã commit trước đó), dòng `527` giữ nguyên người chơi tại câu đó không có hướng thoát.
- **Backend Behavior:** `QuizServiceImpl:47-65` không kiểm tra `questionSet.getStatus()` (`ACTIVE` vs `ARCHIVED`/`DRAFT`) hay danh sách câu hỏi rỗng lúc bắt đầu; dòng `173` kiểm tra hoàn tất dựa vào `answeredCount >= questionSet.getTotalQuestions()`, dẫn tới treo session nếu metadata `totalQuestions > questions.size()`. `QuizSessionDto` và `QuizSubmitAnswerResultDto` cũng không trả `coinsEarned` ở các câu chưa kết thúc (`166-227`).
- **Mismatch / Risk:** Trải nghiệm sai lệch giữa tên bộ đề và câu hỏi; kẹt session ở cả client lẫn backend nếu lệch metadata DB hoặc rớt mạng lúc submit.
- **Impact:** Người chơi thử chọn đúng chủ đề cần ôn nhưng lại bị thi bộ câu hỏi khác; người dùng thật bị kẹt màn hình khi mạng chập chờn.
- **Repro Steps:** 1) Chưa đăng nhập, vào `/app/quiz` khi backend chạy -> 2) Chọn bộ đề SQL thứ 2 và bấm Chơi thử Demo -> 3) Câu hỏi hiện ra là câu mẫu `"What does Polymorphism mean..."` thay vì nội dung bộ đề.
- **Recommended Fix:** 1) Khi chưa login ở Quiz, hoặc load preview câu hỏi từ `/quiz/sets/{id}` (`permitAll`) hoặc ghi nhãn rõ `"Dùng thử Bộ Đề Mẫu OOP/CI"` riêng; 2) Bổ sung check `ACTIVE` + `!questions.isEmpty()` và dùng `Math.min(questions.size(), ...)` ở `QuizServiceImpl`; 3) Trả idempotent response hoặc cho phép client skip/resync từ `start/getSession` khi attempt đã tồn tại (`existsBy...`).

---

### `F-28` — Trang Home ẩn lỗi bằng dữ liệu giả, `recommendedStage` cố định Stage 1 và hero quick-pick không lưu
- **Severity:** P2 (Medium) | **Confidence:** High | **Status:** Confirmed by source
- **Affected Flow:** Flow B
- **File:Line:** `HomeServiceImpl.java:25-31`, `home.js:85-196, 267-275, 299-325, 361, 375-384`, `GameController.java:29`, `SecurityConfig.java:44-66`
- **Frontend Behavior:** `home.js` render Bảng xếp hạng ảo (`Lex Captain 12400 XP`...) và Stage 1 giả (`Bến Cảng Khởi Đầu / Crabby`) nếu `getHomeOverview()` lỗi hoặc rỗng, đồng thời xóa sạch box trạng thái (`267, 271, 275`), khiến người dùng không phân biệt được `/overview` lỗi với server thật. Line `155` gắn cứng `/ui/assets/ui/avatars/portrait-boss-crabby.png` thay cho `data.boss?.avatarUrl`. Quick-pick Hero ở `299-325` chỉ sửa local state nên bị ghi đè ngược khi reload qua `hydrateFromServerSnapshot()` (`361`).
- **Backend Behavior:** `HomeServiceImpl:25-31` không cá nhân hóa `recommendedStage` (luôn trả stage active đầu tiên theo `chapterNo, stageNo`); `GameController:29` (`GET /api/v1/games/featured`) thiếu khỏi `permitAll` (`401` khi gọi nặc danh).
- **Impact:** Sai thông tin trạng thái server trên Dashboard; mất thao tác chọn Hero ở Home sau khi reload; người chơi lâu năm vẫn bị mời chơi lại Stage 1.
- **Repro Steps:** 1) Đăng nhập -> 2) Chạm chọn `Archer` tại Hero Companion Dock ở `/app/home` -> 3) Nhấn F5 reload trang -> Sprite quay lại hero cũ từ backend.
- **Recommended Fix:** Hiển thị badge/notice rõ khi fallback demo leaderboard; lấy `data.boss?.avatarUrl` từ DTO; gọi `PUT /api/v1/progression/loadout` khi quick-pick Hero ở Home (nếu đã login & mở khóa); mở `permitAll` cho `/api/v1/games/featured` và gợi ý stage tiếp theo dựa trên `UserStageProgress` nếu có JWT.

---

### `F-29` — Lệch validate form Auth, nuốt lỗi `syncAuthSession()`, bug `logout` với JWT hết hạn & ephemeral secret dev
- **Severity:** P2 (Medium) | **Confidence:** High | **Status:** Confirmed by source
- **Affected Flow:** Flow A
- **File:Line:** `AuthRegisterRequest.java:12-14`, `auth.html:118, 129`, `api.js:140-172, 281-289, 419-437`, `auth.js:138-139`, `SecurityConfig.java:57`, `JwtAuthenticationFilter.java:58-79`, `AuthServiceImpl.java:113-118`, `JwtTokenService.java:46-52, 167-172`
- **Frontend Behavior:** `api.js:423` đặt `minlength="3"`, `auth.html:118` bỏ trống `minlength`, còn backend yêu cầu `@Size(min=4, max=50)`. `syncAuthSession()` (`api.js:140-172`) nuốt lỗi mạng/500 và trả auth cũ; `auth.js:138-139` không `await syncAuthSession()` trước khi render banner.
- **Backend Behavior:** `JwtAuthenticationFilter` trả `401` ngay khi `Authorization` header chứa token hết hạn/thu hồi kể cả trên endpoint `permitAll()` `/api/v1/auth/logout`. Profile `dev` tạo secret random mới mỗi lần khởi động nếu thiếu env, làm rớt phiên JWT đang lưu trên trình duyệt; profile `prod` không chặn placeholder `>= 32` ký tự.
- **Impact:** Lỗi UX lúc đăng ký/đăng xuất; hiển thị sai trạng thái *"SQL"* khi backend 500 hoặc khi session vừa bị invalidate do restart dev server.
- **Recommended Fix:** Đồng bộ `minlength="4" maxlength="50"` trên cả `auth.html` và Quick Auth Modal; trong `JwtAuthenticationFilter` bỏ qua lỗi parse token trên `/api/v1/auth/logout` (hoặc tách logout chỉ blacklist khi parse hợp lệ); trả trạng thái rõ từ `syncAuthSession()` và `await` trong `auth.js`.

---

### `F-30` — Lệch chỉ số Progression/HUD/Lore giữa Frontend Registry và Backend DB (`SP` Stage 5–6, `turn/5` vs `10`, tên Stage/Boss)
- **Severity:** P2 (Medium) | **Confidence:** High | **Status:** Confirmed by source
- **Affected Flow:** Flow C, Flow G
- **File:Line:** `minigame.js:621, 1074, 1448, 2013, 2069, 2693, 2702`, `raid-registry.js:33, 165, 253, 259-279`, `ProgressionServiceImpl.java:274, 475-484`
- **Frontend Behavior:** `minigame.js:1074` in `${state.turn}/${stage.turnLimit || 5}`, trong khi điều kiện thua (`1448`) dùng `maxTurns = Math.max(turnLimit || 5, 10)`. `raid-registry.js:253, 274` quảng cáo `+4 SP` cho Stage 5 & 6 và mô tả tên/Boss hải tặc (`Bến Cảng Khởi Đầu / Crabby`...), `minigame.js:621` ghi đè `totalWaves = coreWords.length`.
- **Backend Behavior:** `ProgressionServiceImpl:274` tính `spBonus = stageOrder <= 3 ? 2 : 3`, do đó Stage 4, 5, 6 đều chỉ cộng **+3 SP** (chênh 1 SP/ải so với quảng cáo UI ở Stage 5–6). Tên Stage DB (`Compiler Gate`, `Network Citadel`...) khác với `CHAPTER_STAGES` trong `raid-registry.js`.
- **Impact:** Gây hiểu nhầm cho người chơi về số SP thưởng thực nhận ở Stage 5–6 và giới hạn lượt tối đa của trận đấu (`7/5`).
- **Recommended Fix:** Thống nhất bảng thưởng SP giữa `ProgressionServiceImpl` và `raid-registry.js` (chọn +3 hay +4), sửa text HUD `maxTurns` ở `minigame.js:1074`, và không để `initEncounterPlan()` ghi đè `totalWaves` khi `raidSessionId != null`.

---

### `F-31` — Thiếu Idempotency cho `submitWord` / `guessCoreWord` và Session mồ côi khi F5
- **Severity:** P2 (Medium) | **Confidence:** High | **Status:** Confirmed by source (tinh chỉnh `F-07`)
- **Affected Flow:** Flow C
- **File:Line:** `LexRaidSubmitWordRequest.java:19`, `LexRaidServiceImpl.java:409-602, 896-1022`, `api.js:606`, `minigame.js:1798, 2684`
- **Frontend Behavior:** `minigame.js:1798` không sinh/gửi `actionId` khi gọi `submitRaidWord` (dù `castRaidSkill:2373` có sinh `actionId`), cũng không gửi cho `guessCoreWord`. Khi tải lại `/app/minigame`, `init()` luôn gọi `startRaidSession` (`2684`) mà không bao giờ dùng `getRaidSession()` (`api.js:606`) để tiếp tục trận đang dở.
- **Backend Behavior:** `LexRaidSubmitWordRequest` có field `actionId`, nhưng `submitWord()` không hề đọc field này; khi retry sau timeout mạng, server coi là từ đã dùng (`!alreadyUsed`) và trả `accepted=false` thay vì replay kết quả cũ như `castSkill`. `guessCoreWord` cũng không hỗ trợ `actionId`.
- **Impact:** Rớt mạng đúng lúc gửi từ hoặc đoán Core Word khiến client nhận báo lỗi từ chối giả dù DB đã tính sát thương/chuyển Wave; tải lại trang tạo rác nhiều `GameSession` `IN_PROGRESS` không đóng.
- **Recommended Fix:** Lưu & check `actionId` trong `word_submit_events` / `core_word_guess_events` giống `skill_cast_events` (trả `replayed=true`), cập nhật `minigame.js` gửi `actionId`, và cân nhắc hỗ trợ resume session `IN_PROGRESS` (hoặc đóng sạch session cũ khi start mới).

---

### `F-32` — Volcard API bỏ qua cờ `isActive`, phân trang trong RAM & masking chủ đề rỗng
- **Severity:** P2 (Medium) | **Confidence:** High | **Status:** Confirmed by source
- **Affected Flow:** Flow F
- **File:Line:** `VolcardServiceImpl.java:45, 77-93`, `volcard.js:445-446`
- **Frontend Behavior:** `volcard.js:445-446` gán `FALLBACK_TOPICS` nếu API trả về mảng rỗng `[]`, giữ nguyên trạng thái `backendSource = 'sql'` rồi gọi `/topics/1/sets` cho topic giả.
- **Backend Behavior:** `VolcardServiceImpl:77-93` không kiểm tra `set.getIsActive()` hay `word.getIsActive()` khi gọi `getCards()`, và tải toàn bộ hàng của cả set vào `List` trước khi lọc/cắt offset-limit bằng Java stream. `getTopics()` cũng đếm số set mà không lọc `isActive`.
- **Impact:** Các bộ từ đã ẩn/tắt (như `JP_BASIC` nếu inactive) vẫn truy cập trực tiếp được qua ID; hiệu năng kém khi bộ từ vựng phình to.
- **Recommended Fix:** Bổ sung filter `isActive = true` ở query repository Volcard và dùng `Pageable`/DB filtering; ở `volcard.js`, hiển thị empty-state hợp lệ khi SQL trả `[]` thay vì tráo bằng `FALLBACK_TOPICS`.

---

### `F-33` — `AccountController` trả raw exception message (`HTTP 400`) & thiếu UI/API cập nhật Profile
- **Severity:** P2 (Medium) | **Confidence:** High | **Status:** Confirmed by source
- **Affected Flow:** Flow G
- **File:Line:** `AccountController.java:54-65`, `AccountServiceImpl.java:67-84`
- **Frontend Behavior:** Trang `/app/account` không có form sửa `displayName`, `avatarUrl` hay đổi mật khẩu.
- **Backend Behavior:** `AccountController.handleBadRequest(Exception ex)` duyệt `root.getCause()` và trả nguyên `root.getMessage()` về JSON client với HTTP `400`.
- **Impact:** Rủi ro lộ thông tin cấu trúc DB/SQL constraint nếu phát sinh lỗi persistence không lường trước (`DataIntegrityViolationException`, SQL errors); trải nghiệm quản lý tài khoản chưa hoàn chỉnh.
- **Recommended Fix:** Tách handler riêng cho `IllegalArgumentException`/`IllegalStateException` và trả thông điệp chung an toàn cho exception hệ thống còn lại (`logger.error` phía server).

---

### `F-34` — Catalog Tài khoản (`GET /api/v1/account/options`) lệch Avatar paths, hoán vị Lancer/Archer và thiếu `arcane_mage`
- **Severity:** P3 (Low) | **Confidence:** High | **Status:** Confirmed by source
- **Affected Flow:** Flow G
- **File:Line:** `AccountServiceImpl.java:91-101`, `api.js:107-113`
- **Detail:** `AccountServiceImpl.getCatalog()` chỉ trả 3 unit (`warrior`, `lancer`, `archer`), ảnh avatar chỉ tới `/ui/assets/imgs/avatar1..3.png` (trong khi `api.js:108-112` dùng `/ui/assets/ui/avatars/avatar-ts-{1,18,8}.png`). Đồng thời `AccountServiceImpl:98-99` đặt `avatar2 = Lancer Crest`, `avatar3 = Archer Crest`, nhưng `api.js:110-111` ánh xạ `avatar2` sang `avatar-ts-18` (ảnh Archer) và `avatar3` sang `avatar-ts-8` (ảnh Lancer).
- **Impact:** Không đồng nhất nhận diện hình ảnh giữa payload API và giao diện web.
- **Recommended Fix:** Đồng bộ danh sách catalog avatar/hero URL thống nhất từ một nguồn cấu hình.

---

### `F-35` — Volcard thiếu Ví dụ/IPA/Audio riêng và bài kiểm tra Recall hiển thị đáp án ngay bên cạnh
- **Severity:** P3 (Low) | **Confidence:** High | **Status:** Confirmed by source
- **Affected Flow:** Flow E, Flow F
- **File:Line:** `VocabularyWord.java:11-38`, `volcard.html:123-158, 183`, `volcard.js:168-197`
- **Detail:** Schema/Entity `VocabularyWord` không lưu `exampleSentence`, `ipa`/`phonetic`, hoặc `audioUrl`. Trên `volcard.html`, khi nhấn `Kiểm tra ghi nhớ (SQL)`, hộp `#volcardRecallBox` hiện ngay bên cạnh `#flashWord` đang hiển thị chính từ đáp án mà không che đi hay khóa lật thẻ.
- **Impact:** Tính thách thức của bài ôn tập Recall trên trang Volcard bị vô hiệu hóa về mặt UX khi người dùng nhìn thấy sẵn đáp án trước mắt.
- **Recommended Fix:** Ẩn/che `#flashWord` (hiển thị dạng `*****`) khi `state.activeChallenge` đang mở trong `volcard.js`; bổ sung trường ví dụ/IPA nếu Product Owner yêu cầu ở giai đoạn mở rộng DB.

---

### `F-36` — UX khóa Stage Demo qua Query Param & không có đồng bộ giữa các tab
- **Severity:** P3 (Low) | **Confidence:** High | **Status:** Confirmed by source
- **Affected Flow:** Flow C, Flow H
- **File:Line:** `minigame.js:2567-2590, 2684`
- **Detail:** Ở `minigame.js:2579-2586`, truy cập trực tiếp `/app/minigame?stageId=3` khi chưa clear Stage 2 sẽ tự chuyển về Stage đã mở cao nhất, **ngoại trừ** thêm `&mode=practice` để đi thẳng vào Stage khóa. `localStorage` không lắng nghe `window.addEventListener('storage', ...)` giữa nhiều tab đang mở cùng lúc.
- **Impact:** Hai tab mở song song có thể ghi đè state Progression/Auth của nhau âm thầm.
- **Recommended Fix:** Bổ sung `storage` listener đồng bộ logout/state hoặc cảnh báo tab cũ khi `__authSessionEpoch`/user thay đổi.

---

### `F-37` — Khác biệt định tuyến URL (`/app/*` vs `/ui/src/pages/*.html`) và lỗi `decodeURIComponent` ở `preview-server.js`
- **Severity:** P3 (Low) | **Confidence:** High | **Status:** Confirmed by source
- **Affected Flow:** Flow H (Cross-cutting)
- **File:Line:** `ViewController.java:17-98`, `vercel.json:12-21`, `preview-server.js:29`
- **Detail:** `ViewController.java` trả HTTP `redirect:/ui/src/pages/<page>.html` khiến thanh địa chỉ khi chạy Spring Boot hiển thị `/ui/src/pages/home.html` thay vì `/app/home` như trên Vercel (`vercel.json` dùng internal rewrite). Riêng `preview-server.js:29` gọi `decodeURIComponent` không có `try/catch`, có thể làm văng local dev server nếu gặp URL malformed `%ZZ`.
- **Recommended Fix:** Dùng `"forward:/ui/src/pages/..."` trong `ViewController.java` (nếu muốn giữ canonical `/app/*` sạch giống Vercel) và bọc `try/catch` ở `preview-server.js:29`.

---

## 6. Re-Evaluation of Stage 2 Findings (`F-01`, `F-02`, `F-03`, `F-06`, `F-07`, `F-09`)

| Stage 2 ID | Trạng thái đánh giá Stage 3 | Bằng chứng mới từ Frontend / Contract Stage 3 | Khuyến nghị mức độ |
|---|---|---|---|
| **F-01** *(Runtime endpoint lộ Core Word plaintext)* | **Confirmed (Giữ nguyên P1 High)** | Xác nhận `permitAll` tại `SecurityConfig:61` trả nguyên `coreWord` và `coreWords[]` plaintext (`LexRaidStageRuntimeDto:14-31`). Đặc biệt phát hiện `minigame.js:223-236, 275-277, 1110-1112, 1272` **phụ thuộc hoàn toàn vào plaintext này** để dựng mask `?`, fallback board, refill ô chữ và mở gợi ý chữ ở client. Việc fix không thể chỉ xóa field ở backend mà phải chuyển sang mask + API `hint` phía server. | **Giữ nguyên P1** |
| **F-02** *(Practice mode thưởng XP/Gold)* | **Confirmed + Refined (Giữ P1 High)** | Xác nhận ở backend `LexRaidServiceImpl:1068-1103` vẫn cấp full XP/Coins trong `PRACTICE` (chỉ skip stars/milestones). Ở Frontend `minigame.js:733` còn tự ghi *"không tính thưởng xếp hạng"*, và nút `#modePracticeBtn` (`2771`) mở khóa timer `∞` + `99` hints giữa trận **Campaign** đang chạy mà không đổi session mode trên server (`F-24`). | **Giữ P1 (mở rộng phạm vi fix lên UI)** |
| **F-03** *(Tìm từ trên board đẩy trạng thái tới MASTERED với 0 lần Recall)* | **Confirmed (Giữ P1 High)** | Xác nhận `LexRaidServiceImpl:1152-1185` cộng `+8 masteryScore` mỗi lần tìm thấy từ (`>= 50` thành `MASTERED`) không cần qua Recall. Tương tác xấu với `F-22` trên Character Hall khiến user không phân biệt được `REVIEWED_CORRECT` vs `MASTERED` và xem list sai từ `localStorage`. | **Giữ P1** |
| **F-06** *(Combat server thiếu authority cho lượt/HP/Boss)* | **Confirmed & Elevated -> P0 Critical (`F-21`)** | Xác minh `BossActionEvent` và `RaidRound` tồn tại dưới dạng entity/repo chết hoàn toàn chưa nối service. `bossTurn()`, trừ `playerHp`, turn limit và thua đều do `minigame.js:1363-1456` tự chạy; `/sync` bỏ qua HP/round. Đồng thời phát hiện bug nghiêm trọng khiến **Wave 1–4 transition không chạy** ở `minigame.js:1965` sau `submitWord`. | **Nâng/mở rộng lên P0 (`F-21`)** |
| **F-07** *(Idempotency / Double-submit không đồng đều)* | **Confirmed + Expanded (`F-31`, `F-25`, `F-27`)** | `castSkill` có `actionId` DB idempotent tốt; ngược lại `submitWord` bỏ qua `LexRaidSubmitWordRequest.actionId`, `guessCoreWord` không có `actionId`, `Quiz` retry gây kẹt 400 (`games-lite.js:527`), và `account.js:344-375` không khóa double-click nâng cấp SP / lắp chiêu. | **Giữ P2 (có điểm nâng cấp lên P1 ở `account.js` SP spend)** |
| **F-09** *(Mastery Recall validation lỏng & options dự đoán được)* | **Confirmed + Compounded by `F-22`** | Xác nhận `MasteryServiceImpl:150-152` không check `selectedWord` nằm trong `optionsJson`, chỉ có 3 đáp án sort alphabet, và không giới hạn rate tạo challenge. Cộng hưởng với `account.js:698` gửi sai `wordId` theo vị trí `[idx]` và fallback chấm local khi lỗi mạng (`F-22`), plus `#flashWord` hiện đáp án bên cạnh câu hỏi trên Volcard (`F-35`). | **Giữ P2 cho API + xử lý cùng P1 `F-22`** |

---

## 7. Concurrency, Idempotency & Error Handling Summary

| Tác vụ / Flow | Guard Client (`in-flight lock`) | Guard Server (`Lock / Idempotency`) | Hành vi khi Timeout / Retry / Lỗi mạng | Đánh giá |
|---|---|---|---|---|
| **Submit Word (`LexRaid`)** | `state.isSubmitting` (`minigame.js:1755`) | `findSessionForUpdate` + `!alreadyUsed` (bỏ qua `actionId`) | Retry trả `accepted=false` ("Word da duoc dung") dù server đã trừ HP ở request đầu | Thiếu `actionId` replay (`F-31`) |
| **Cast Skill (`LexRaid`)** | `state.isSubmitting` (`2374`) | `findSessionForUpdate` + unique `actionId` (`skill_cast_events`) | Trả `accepted=false, replayed=true` kèm trạng thái session mới nhất | **Tốt** (`minigame.js` có thể sync lại từ response replay) |
| **Guess Core Word (`LexRaid`)** | `state.isSubmitting` (`2000`) | `findSessionForUpdate` + `solvedIds` (không `actionId`) | Retry trả lỗi/đánh nhầm Core Word kế tiếp hoặc báo hết core word | Thiếu `actionId` (`F-31`) |
| **Finish Battle (`LexRaid`)** | `state.finished` (`1596`) | `findSessionForUpdate` + check status `COMPLETED` | Lần 2 trả session cũ + `grantedMilestones=[]` không cộng trùng XP/SP | An toàn nhờ pessimistic lock; `reward_transactions` thiếu DB unique index |
| **Submit Answer (`Quiz`)** | `submittingBusy` (`games-lite.js:448`) | `findByIdForUpdate` + `existsBy...QuestionId` | Timeout rồi bấm lại nhận 400 -> UI kẹt mãi ở câu hiện tại (`527`) | Cần trả snapshot hoặc resync next question (`F-27`) |
| **Recall Challenge (`Mastery`)** | `state.recallBusy` (`volcard.js:201`) | `findByIdForUpdate` + `consumed`/`expiresAt` | `volcard.js` hiện lỗi rõ; `account.js:729` nuốt lỗi và chấm giả cục bộ! | `account.js` lỗi nghiêm trọng (`F-22`) |
| **Learn/Upgrade SP & Loadout (`Account`)** | **Không có** (`account.js:30-42, 344-362`) | `@Transactional` trên `UserProgressionWallet` | Double-click gửi 2 request song song -> có thể tiêu 2 SP hoặc đè loadout out-of-order | **Lỗi cần vá (`F-25`)** |

---

## 8. Demo Progression Mode vs Backend SQL Server Mode Parity

| Hạng mục | Backend Mode (`SQL Server` + JWT) | Demo Mode (`localStorage: glp.p5.demoProgression.v1`) | Mức độ tương đồng / Vấn đề |
|---|---|---|---|
| **Authentication / Identity** | JWT Bearer token từ `POST /auth/login` | Không có (dùng chung trình duyệt) | Thiếu cô lập namespace theo `userId` (`F-23`). |
| **Hero Unlocks & Loadout** | 4 Hero (`arcane_mage` chỉ lưu ở `/progression/loadout`, bị chặn ở `/account/loadout`) | 4 Hero + Loadout lưu hoàn chỉnh trong `localStorage` | Lệch nặng khi sang `minigame.html`: `arcane_mage` bị đè thành `warrior` (`F-20`). |
| **Stage Names, Lore & SP** | DB (`Compiler Gate`..., Stage 4–6 thưởng **+3 SP**) | `raid-registry.js` (`Bến Cảng Khởi Đầu`..., Stage 5–6 ghi **+4 SP**) | Sai lệch SP và tên ải/quái vật (`F-30`). |
| **Multi-Wave Boss Encounters** | `LexRaidServiceImpl` sinh `encounterRoster`, chuyển wave trước khi trả về nhưng **không có đòn Boss** | `encounter-registry.js` sinh 5 wave + Traits + Boss Phase 2 + `bossTurn()` đầy đủ | **Trớ trêu:** Demo Mode lại có logic gameplay đa Wave & Boss Traits hoàn chỉnh hơn Backend Mode (`F-21`). |
| **Quiz & Volcard** | SQL DB `quiz_question_sets`, `vocabulary_words` | Quiz dùng 5 câu OOP/CI hardcoded; Volcard dùng `FALLBACK_TOPICS` | Logged-out Quiz lừa user chọn set SQL rồi cho làm câu OOP demo (`F-27`). |
| **Word Mastery / Recall** | `user_word_mastery` + `mastery_recall_challenges` | `glp.wordJournal` + `recordWordRecallAttempt` cục bộ | Account Hall trộn lẫn 2 nguồn, thậm chí lấy sai từ theo index `[idx]` (`F-22`). |
| **Vercel Static Deploy** | **Không khả dụng** (toàn bộ `/api/*` trả HTTP 404) | Chạy toàn bộ static SPA + localStorage | Cần rewrite/proxy `/api/*` hoặc tắt rõ luồng Auth/SQL trên Vercel static (`F-26`). |

---

## 9. Safe Verification Checks Executed & Results

| Kiểm tra | Lệnh thực thi | Phạm vi | Kết quả thực tế |
|---|---|---|---|
| **JavaScript Syntax Check** | `node --check` trên 23 file JS (`22` non-vendor trong `FrontEnd` + `preview-server.js`) dưới Node `v24.15.0` | 100% mã JS tự viết | **PASS: 23/23 files, 0 failures** |
| **Python Security Scanner Unit Tests** | `python -m unittest src/main/resources/tools/test_security_scanner.py` | 16 unit tests trong `test_security_scanner.py` | **PASS: 16 tests in 0.049s (`OK`)** |
| **DB-Free Java Unit Tests** | `mvn.cmd -o test -DargLine="-javaagent:.../byte-buddy-agent-1.18.17.jar" -Dtest="DatasourceSafetyTest,JwtSecurityTest,P3SecurityUnitTest,AccountProfileServiceTest,LexRaidGlobalLexiconTest,LexRaidP6CombatTest,LexRaidProgressionTest,MasteryServiceTest,ProgressionServiceTest,QuizProgressionTest,RpgProgressionServiceTest"` | 11 lớp PureUnit (chỉ Mockito/JUnit, zero SQL Server) | **PASS: Tests run: 48, Failures: 0, Errors: 0, Skipped: 0 (10.656s, `BUILD SUCCESS`)** |

**Các kiểm thử CHỦ ĐỘNG KHÔNG CHẠY (tuân thủ Audit-Only & Bảo vệ SQL Server):**
- `MainTests`, `P2VolcardQuizIntegrationTest`, `P3RpgIntegrationTest`, `P3SecurityIntegrationTest`, `P61SqlServerIntegrationTest` (đều dùng `@SpringBootTest`, kết nối SQL Server).
- Kiểm thử E2E trình duyệt sống (Playwright / live server), migrate DB hoặc deploy Vercel.

---

## 10. Prioritized Remediation Roadmap (Đề xuất thứ tự sửa lỗi)

1. **Ưu tiên 1 — An toàn dữ liệu & Gameplay Core (P0/P1):**
   - Sửa `F-21` (+ `F-06`): Đồng bộ chuyển Wave 1–4 trong `minigame.js` (dùng flag `waveChanged` + `serverEncounterRoster`), hiển thị Turn limit thống nhất (`F-30`), và hoàn thiện logic Boss counter-attack / `playerHp` / Round state trên backend dùng `RaidRound` + `BossActionEvent` (hoặc đồng bộ authoritative rule).
   - Sửa `F-20`: Hợp nhất/mở khóa `arcane_mage` trong `AccountServiceImpl` hoặc đổi `minigame.js:449` lấy Hero từ `ProgressionController` làm nguồn duy nhất.
   - Sửa `F-22`: Đổi `account.js` Mastery Tab sang đọc `liveMastery.items` khi đang kết nối SQL, xóa bỏ fallback index `[idx]` và xóa bỏ chấm giả trong `catch`.
   - Sửa `F-23`: Phân tách key `localStorage` theo `userId` vs `demo`, dọn cache user khi `clearAuth()`.
   - Sửa `F-24` (`F-02`): Khóa nút chuyển `#modePracticeBtn` sau khi `RaidSession` backend đã start, đồng thời thống nhất phần thưởng `PRACTICE` giữa `LexRaidServiceImpl` và UI.
   - Sửa `F-01`: Mask `coreWord` khỏi `GET /stages/{id}/runtime` và chuyển cơ chế reveal chữ gợi ý sang API server theo session.
   - Sửa `F-25`: Chỉ cập nhật `RaidProgressionStore` sau khi API learn/upgrade/loadout thành công và khóa nút chống double-click.
2. **Ưu tiên 2 — Bảo mật phụ trợ & Tính nhất quán Contract (P1/P2):**
   - Sửa `F-26`: Định nghĩa chiến lược triển khai Vercel (bật `/api/*` rewrite khi có backend public hoặc gắn chế độ Static Preview minh bạch).
   - Sửa `F-27` (`Quiz`): Chặn bộ đề `ARCHIVED`/trống, xử lý idempotency retry ở UI, và không tráo bộ đề OOP mẫu vào sau tên bộ đề SQL khi chưa login.
   - Sửa `F-28`, `F-29`, `F-31`, `F-32`, `F-33`: Hiển thị notice fallback Demo ở Home, đồng bộ `minlength="4"` ở Auth, mở `permitAll` `/api/v1/games/featured`, cho `/auth/logout` chấp nhận token hết hạn, đọc `actionId` ở `LexRaidServiceImpl.submitWord`, lọc `isActive` ở `VolcardServiceImpl`, và ẩn `root.getMessage()` trong `AccountController`.
3. **Ưu tiên 3 — Cải thiện UX & Polish (P3):**
   - Sửa `F-34`, `F-35`, `F-36`, `F-37`: Đồng bộ mapping `avatar2`/`avatar3` và `/account/options`, che `#flashWord` khi làm Recall trên Volcard, thêm `try/catch` cho `preview-server.js` và cân nhắc `forward:` thay `redirect:` ở `ViewController`.

---

## 11. Open Questions for Product Owner (Cần PO chốt trước khi code)

1. **Practice Mode Reward (`F-02` / `F-24`):** Product Owner muốn Practice Mode cho **0 XP & 0 Gold** (khớp đúng mô tả UI hiện tại) hay thưởng giảm (ví dụ **25–30% XP**, không mở Campaign) kèm cập nhật lại text trên nút Practice?
2. **Authoritative Combat Depth (`F-21` / `F-06`):** Ở Backend Mode, có triển khai đầy đủ Boss Counter-attack, HP Hero, Timer & Monster Traits trên SQL Server (tận dụng `RaidRound` & `BossActionEvent`), hay chuyển `minigame.js` về luật đơn giản theo server khi chạy Backend Mode?
3. **SP Reward & Tên Stage (`F-30`):** Stage 5 & 6 nên thưởng **+3 SP** (theo `ProgressionServiceImpl.java` hiện tại) hay **+4 SP** (theo `raid-registry.js`)? Có cần đồng bộ lại tên Stage/Boss giữa `raid-registry.js` và seed DB không?
4. **Hợp nhất Loadout API (`F-20`):** Có cho phép bỏ/deprecated `PUT /api/v1/account/loadout` hoặc cho nó ghi đồng bộ chung với `user_progression_wallets` không?
5. **Kiến trúc Production trên Vercel (`F-26`):** Backend Java dự kiến đặt ở domain/IP riêng để Vercel proxy `/api/*` qua `vercel.json`, hay giữ bản Vercel hiện tại hoàn toàn là **Static Demo Mode** (cần gỡ/ẩn luồng gọi `/api/v1/auth/*` trả 404)?
