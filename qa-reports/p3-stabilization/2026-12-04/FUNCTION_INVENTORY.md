# Lex Raid — Function & Endpoint Inventory Post-P3 (2026-12-04)

| Nhóm / Module | Thành phần / Endpoint | Thay đổi trong P3 | Trạng thái hậu P3 | Bằng chứng |
|---|---|---|---|---|
| **Auth Backend** | `POST /api/v1/auth/register` | Giữ nguyên BCrypt + default `ACTIVE` + JWT có `jti` mới | **VERIFIED** | `P3SecurityIntegrationTest`, `E2E-REG-HOME` (`userId=78`) |
| **Auth Backend** | `POST /api/v1/auth/login` | Enforce `ACTIVE` status sau kiểm tra mật khẩu; chặn `BANNED/INACTIVE/PENDING_VERIFICATION` mã `403` | **VERIFIED** | `P3SecurityUnitTest`, `P3SecurityIntegrationTest`, `BUG-004-BANNED-UI` |
| **Auth Backend** | `POST /api/v1/auth/logout` | Đọc `Authorization: Bearer`, persist `jti` vào `dbo.revoked_jwt_tokens` (UTC) | **VERIFIED** | `P3SecurityUnitTest`, `P3SecurityIntegrationTest`, `BUG-003-PRE/POST-RESTART` |
| **Auth Backend** | `GET /api/v1/auth/me` & `JwtAuthenticationFilter` | Kiểm tra `revoked_jwt_tokens.existsById(jti)` (`401`) + live `userRepository.findStatusByUserId` (`403 ACCOUNT_INACTIVE`) | **VERIFIED** | `P3SecurityUnitTest`, `P3SecurityIntegrationTest`, `BUG-003`, `BUG-004` |
| **View Routing** | `ViewController` (`/` & `/app/*`) | `redirectWithQuery()` giữ nguyên raw query string & parameter map khi HTTP `302` | **VERIFIED** | `P3RpgIntegrationTest`, `BUG-002-STAGE6-PRACTICE` |
| **Lex Raid UI** | Stage Bootstrap & Mode (`minigame.js:init`) | Đồng bộ `playMode=practice` từ URL, fetch `/api/v1/lex-raid/stages` động, bỏ `[5,4,3,2,1]`, Stage 6 vào `raid-registry.js` | **VERIFIED** | `BUG-002-CAMPAIGN-GUARD`, `BUG-002-STAGE6-PRACTICE` (Chrome + Edge) |
| **Lex Raid Combat** | Skill Bar & `/sessions/{id}/cast-skill` | Bỏ `BACKEND_LOCKED`/`LOCK`, nối `castRaidSkill` server-authoritative, sửa `finally renderSkillBar()` & `triggerBossDeathAndVictory()` | **VERIFIED** | `P3RpgIntegrationTest`, `BUG-001-SKILL-BAR` (`heavy_slash` & `sacred_recovery` `200`, SQL `skill_cast_events` #17/#18) |
| **Lex Raid Core** | `guessCoreWord` & `/sessions/{id}/guess-core-word` | Tách tăng `state.coreGuess` vào nhánh trúng; sai đồng bộ shield penalty `+5` & giữ objective `0/1` | **VERIFIED** | `P3RpgIntegrationTest`, `BUG-007-WRONG-CORE` |
| **Volcard** | Topics / Sets / Cards / SQL Mastery Recall | Giữ nguyên cơ chế P2 | **VERIFIED** | `P2VolcardQuizIntegrationTest`, `P2-VOLCARD-REGRESSION` |
| **Quiz** | `games-lite.js:startBackendSession` & 5/5 SQL Flow | Đưa `renderIntro()` vào `finally` sau `startingBusy = false`; recovery sau `500` bấm retry chạy tiếp mượt | **VERIFIED** | `P2VolcardQuizIntegrationTest`, `BUG-006-QUIZ-RECOVERY`, `P2-QUIZ-COMPLETE-SQL` (`#230 +15 XP`) |
| **Memory** | `games-lite.js:mountMemory` | Nối `matchesId`, `timerId`, `stateId`, `resetBtnId`; Fisher-Yates shuffle + cleanup interval/timeout | **VERIFIED** | `BUG-005-MEMORY` (`00:00→00:02→00:00`, reset sạch) |
| **Account Map** | `account.js:renderChaptersTab` | Bổ sung Stage 6 (`Lab Abyss`) qua `RaidRegistry` + link `Luyện tập` (`?stageId=...&mode=practice`) | **LOCAL IMPL + INSPECTED** | Static JS syntax & DOM alignment verified |
| **Speed Math / Code Puzzle** | Prototype mini-games | Không nằm trong phạm vi sửa P3 (giữ nguyên P2 bug `BUG-012`) | **UNCHANGED** | `test_p4b_verification.py`, `audit_contrast_chromium.js` |
