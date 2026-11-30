# LEX RAID — MASTER PROJECT KNOWLEDGE & AI HANDOVER (`MASTER_HANDOVER.md`)

> **Tài liệu Bộ nhớ Dự án & Bàn giao AI Chính thức — Gamified Learning Platform ("Lex Raid: Kingdom of Words")**
> **Cập nhật lần cuối:** `2026-11-28`
> **Repository:** `https://github.com/Mky0611/GamifiedLearningPlatform` (`Mky0611/GamifiedLearningPlatform`)
> **Nhánh hiện hành:** `feature/p4b3-rpg-combat-learning` (Verified doc HEAD trước handover: `1133db3`; Frontend production `build-info.json` code SHA: `5906f12`)
> **Production Public Demo (`demo-static`):** `https://gamified-learning-platform-sandy.vercel.app/`
> **Cảnh báo bảo mật:** Tài liệu này KHÔNG chứa mật khẩu, JWT secret, token hay chuỗi kết nối nhạy cảm. Mọi cấu hình bí mật chỉ dùng tên biến môi trường và placeholder (`REPLACE_WITH_LOCAL_SECRET`).

---

## Quy ước Phân loại Bằng chứng (Evidence Taxonomy)

Mọi nhận định trạng thái trong tài liệu này bắt buộc dùng nhãn trung thực sau:

| Nhãn chuẩn | Ý nghĩa kiểm chứng |
| :--- | :--- |
| `USER REQUIREMENT` | Yêu cầu gốc do chủ dự án đặt ra |
| `APPROVED DECISION` | Quyết định kiến trúc / phạm vi đã thống nhất |
| `IMPLEMENTED` | Mã nguồn đã viết trong repository |
| `STATIC PASS` | Kiểm tra tĩnh (cú pháp, DOM IDs, tỷ lệ scale, contrast math, case sensitivity) |
| `UNIT PASS` | Kiểm thử đơn vị Java/Mockito hoặc Python/JS không cần DB thật |
| `SQL INTEGRATION PASS` | Chạy thật trên SQL Server cô lập (`GamifiedLearningPlatform_P6_Test`) |
| `HTTP INTEGRATION PASS` | Gọi thật HTTP Spring Boot controller + JWT filter (`401`/`403`/`200`) |
| `BROWSER PASS` / `LOCAL E2E PASS` | Chạy trình duyệt Headless Chromium thật qua CDP |
| `PRODUCTION VERIFIED` | Kiểm tra HTTP & trình duyệt trực tiếp trên `gamified-learning-platform-sandy.vercel.app` |
| `PARTIAL` / `PLANNED` / `BLOCKED` | Hoàn thành một phần / dự kiến tương lai / bị chặn hạ tầng hoặc chưa phê duyệt |

---

## Mục lục (Table of Contents)

- [Chapter 00 — Executive Summary & Current Snapshot](#chapter-00--executive-summary--current-snapshot)
- [Chapter 01 — Product Vision, Target Users & Scope Boundaries](#chapter-01--product-vision-target-users--scope-boundaries)
- [Chapter 02 — Project Evolution History (P0 → P6.1)](#chapter-02--project-evolution-history-p0--p61)
- [Chapter 03 — Master User Requirements Traceability Matrix (REQ-*)](#chapter-03--master-user-requirements-traceability-matrix-req-)
- [Chapter 04 — Architectural Decisions & Hard Constraints (DEC-*)](#chapter-04--architectural-decisions--hard-constraints-dec-)
- [Chapter 05 — System Architecture & Technology Stack](#chapter-05--system-architecture--technology-stack)
- [Chapter 06 — Repository Source Map & Module Ownership](#chapter-06--repository-source-map--module-ownership)
- [Chapter 07 — Database Architecture, Live Audit & Migrations](#chapter-07--database-architecture-live-audit--migrations)
- [Chapter 08 — Backend Domain, Services, REST API Contract & Security](#chapter-08--backend-domain-services-rest-api-contract--security)
- [Chapter 09 — Lex Raid Core Gameplay Loop, Balance & Boss Mechanics](#chapter-09--lex-raid-core-gameplay-loop-balance--boss-mechanics)
- [Chapter 10 — RPG Catalog: 4 Heroes, 27 Skills, Evolution & 10 Animation Profiles](#chapter-10--rpg-catalog-4-heroes-27-skills-evolution--10-animation-profiles)
- [Chapter 11 — Vocabulary Engine, Global Lexicon, Common Pool & Mastery Recall](#chapter-11--vocabulary-engine-global-lexicon-common-pool--mastery-recall)
- [Chapter 12 — Pixel UI Design System, Theme Tokens, Typography & Viewports](#chapter-12--pixel-ui-design-system-theme-tokens-typography--viewports)
- [Chapter 13 — Visual Assets, Third-Party Licenses & Backlog Exclusions](#chapter-13--visual-assets-third-party-licenses--backlog-exclusions)
- [Chapter 14 — AI Agent Pack, Skills, Rules & Prompt Inventory](#chapter-14--ai-agent-pack-skills-rules--prompt-inventory)
- [Chapter 15 — Local Environment Setup, Runbooks & Tooling Scripts](#chapter-15--local-environment-setup-runbooks--tooling-scripts)
- [Chapter 16 — Git Workflow, Branching, Vercel Hosting & Technical SEO](#chapter-16--git-workflow-branching-vercel-hosting--technical-seo)
- [Chapter 17 — Quality Assurance Ledger & Verification Evidence Matrix](#chapter-17--quality-assurance-ledger--verification-evidence-matrix)
- [Chapter 18 — Source-of-Truth Discrepancies & Parity Audits](#chapter-18--source-of-truth-discrepancies--parity-audits)
- [Chapter 19 — Open Issues, Risks & Technical Debt Register (ISSUE-*)](#chapter-19--open-issues-risks--technical-debt-register-issue-)
- [Chapter 20 — Release Gates & Post-P6.1 Roadmap](#chapter-20--release-gates--post-p61-roadmap)
- [Chapter 21 — AI Engineering Rules & Verification Evidence Policy](#chapter-21--ai-engineering-rules--verification-evidence-policy)
- [Chapter 22 — Prompt Engineering Playbook cho dự án Lex Raid](#chapter-22--prompt-engineering-playbook-cho-dự-án-lex-raid)
- [Chapter 23 — Security, Secret Hygiene & Production Guardrails](#chapter-23--security-secret-hygiene--production-guardrails)
- [Chapter 24 — Troubleshooting Guide (SQL Server, JWT, Phaser, Vercel, Contrast)](#chapter-24--troubleshooting-guide-sql-server-jwt-phaser-vercel-contrast)
- [Chapter 25 — New AI Agent Onboarding Checklist](#chapter-25--new-ai-agent-onboarding-checklist)
- [Chapter 26 — Ready-to-Use AI Handover Prompt (Copy-Paste)](#chapter-26--ready-to-use-ai-handover-prompt-copy-paste)
- [Chapter 27 — Document Maintenance Policy & Ownership](#chapter-27--document-maintenance-policy--ownership)

---

## Chapter 00 — Executive Summary & Current Snapshot

**Gamified Learning Platform — Lex Raid ("Kingdom of Words")** là nền tảng web học tiếng Anh kết hợp thuật ngữ Công nghệ Thông tin (IT English) thông qua chiến đấu Pixel RPG theo lượt (**Lex Raid Boss Hunt**), Flashcard chuẩn **CEFR + IT Taxonomy** (**Volcard**), Trắc nghiệm (**Quiz Challenge**), và các mini-game rèn luyện nhanh (**Memory Match**, **Speed Math**, **Code Puzzle**).

| Chiều thông tin | Trạng thái thực tế (`2026-11-28`) | Mức chứng nhận |
| :--- | :--- | :---: |
| **Phase mới nhất đã hoàn tất** | **P6.1 (Database Test Clone + HS256 JWT + Integrity Fixes + Local Full-Stack E2E)** | `SQL + HTTP + LOCAL E2E PASS` |
| **Backend Test Suite** | `41/41` Unit/JWT tests PASS + `2/2` (`MainTests`, `P61SqlServerIntegrationTest`) PASS trên SQL Server 16.0 (`GamifiedLearningPlatform_P6_Test`) | `UNIT PASS` + `SQL INTEGRATION PASS` + `HTTP INTEGRATION PASS` |
| **Frontend Static & Assets** | `43/43` checks PASS (`test_p4b_verification.py`), `544` assets trên đĩa, `134` Phaser URLs, `0` case mismatches | `STATIC PASS` |
| **Frontend UI & Progression** | `4` Hero playable, `27` Skills (`Lv 1..3`), `10` Animation Profiles, 6-Tab Character Hall (`/app/account`), `0` contrast issues Daylight/Moonlight, `9/9` viewports no-scroll combat | `BROWSER PASS` |
| **Từ điển & Học tập** | `77,017` từ Global Lexicon (`english-words.txt`), `2,789` từ thông dụng (`common-words.txt`), `2,098` từ DB seed, Word Mastery Recall chống farm | `UNIT PASS` + `BROWSER PASS` |
| **Vercel Production (`demo-static`)** | Live tại `https://gamified-learning-platform-sandy.vercel.app/` (`build-info.json` code SHA `5906f12`, P5.1 Progression Integrity, `failedAssets: 0`) | `PRODUCTION VERIFIED` (`DEMO_STATIC`) |
| **SQL Server Gốc (`GamifiedLearningPlatform`)** | `57` base tables + `2` views (`ONLINE`, `MSSQL$SQL2022`), được bảo toàn **100% nguyên vẹn** (chưa áp P6.1 migration); đã có backup `COPY_ONLY` `GamifiedLearningPlatform_P6_PreMigration.bak` | `PROTECTED` |
| **Blocker Production Public Backend** | Chưa có cloud/VPS host Spring Boot + SQL Server công khai; `GamifiedLearningPlatform` gốc chưa chạy DDL P6.1 | `BLOCKED` / `PENDING INFRA` |

---

## Chapter 01 — Product Vision, Target Users & Scope Boundaries

### 1.1. Tầm nhìn Sản phẩm
Lex Raid giải quyết sự nhàm chán của việc học từ vựng và thuật ngữ IT truyền thống bằng một vòng lặp **Learning-Driven Combat**:
- Mỗi **từ tiếng Anh hợp lệ** (`>= 3` chữ cái hoặc `24` từ 2 chữ cái phổ biến trong whitelist) tìm thấy trên bàn cờ chữ `5x5` đều tạo sát thương trực tiếp và hồi **Mana (`cap 6 MP`)**.
- **Từ vựng Chủ đề (Topic Words)** gây `+30%` sát thương và `+1 MP` bonus; **Từ khóa Cốt lõi (Core Word)** mở khóa Ultimate *Lexical Judgment* và thưởng lớn; từ sai/cần gợi ý được đưa vào **Sổ Tay Từ Vựng (`glp.wordJournal`)** và hệ thống ôn tập **Word Mastery Recall**.
- Điểm kỹ năng (**SP**) thu từ hoàn thành Chapter giúp nâng cấp cây kỹ năng (`Lv 1..3`) cho **4 lớp nhân vật (`warrior`, `archer`, `lancer`, `arcane_mage`)**, nhưng **chỉ SP không thể vượt ải**: các chiêu thức và Hero cấp cao bắt buộc kết hợp vượt Stage và giải từ vựng Topic / Recall Review.

### 1.2. Đối tượng Người dùng
1. **Sinh viên CNTT / Lập trình viên** cần ôn thuật ngữ IT chuyên ngành (`IT_PROG_FUND`, `IT_OOP`, `IT_NETWORKS`, `IT_BACKEND_API`, v.v.) song song từ vựng học thuật CEFR A1–C2.
2. **Người học tiếng Anh tổng quát** thích game ghép chữ chiến thuật (lấy cảm hứng cơ chế tìm từ ghép bảng, tuyệt đối **không sao chép** hình ảnh/UI/nhãn hiệu Bookworm Adventures).
3. **Giảng viên / Chủ sở hữu (`Mky0611`)** vận hành bài tập trên Web Static Demo hoặc Full-Stack Spring Boot + SQL Server.

### 1.3. Ranh giới Phạm vi Tuyệt đối (Scope Non-Goals)
1. **Không viết lại Frontend bằng React/Next.js/Vue:** Toàn bộ giao diện dùng HTML5/CSS3/Vanilla JS ES6+ + Phaser 3 (`src/main/resources/FrontEnd`).
2. **Không thay thế SQL Server sang PostgreSQL/MySQL:** Giữ Microsoft SQL Server (`GamifiedLearningPlatform`, 57 bảng gốc + 7 bảng P6.1).
3. **Không tách Microservices sớm:** Giữ monolith modular Spring Boot 4.2.0 + Java 21.
4. **Không tự động nâng cấp DB gốc hoặc thay đổi Vercel Production sang Backend chưa kiểm định:** DB gốc chỉ được migrate khi có quyết định triển khai Production Backend chính thức.

---

## Chapter 02 — Project Evolution History (P0 → P6.1)

| Phase | Tên Phase | Nhánh Git | Commit Mốc Verified | Trọng tâm Đã Thực Hiện | Mức Chứng Nhận |
| :---: | :--- | :--- | :---: | :--- | :---: |
| **P0** | Pixel UI & Animation Stabilization | *(tiền P1 / `P0_QA_AUDIT.md`)* | Baseline zip `2026-11-22` | Chuẩn hóa sprite feet anchor (`Y=350`), sửa race condition tween/anim, fit viewport `320x568` không cuộn (`PLAYWRIGHT` / `STATIC`) | `STATIC PASS` / `BROWSER PASS` |
| **P1** | Pixel RPG Foundation (Java 21) | `feature/p1-pixel-rpg-java21` | `2c5dd5f` | Nâng cấp Java 21, Spring Boot, tạo bộ design system pixel đầu tiên trên 9 trang | `IMPLEMENTED` / `BROWSER PASS` |
| **P2** | Vocabulary Engine & CEFR + IT | `feature/p2-vocabulary-cefr-it` | *(merged / `P2_*`)* | Kiểm toán `2,098` từ SQL Server (`script_GPL_v2.sql`), mô hình 2 trục CEFR A1–C2 × IT Tier, `vocabulary_importer.py` dry-run, chặn lọt từ `ja` vào Lex Raid `en` | `UNIT PASS` / `STATIC PASS` |
| **P3** | RPG Progression & Idempotency | `feature/p3-rpg-progression` | `da96813` | `RpgProgressionServiceImpl` ($O(1)$ level curve), XP/Coins, anti-double-reward `/finish`, `PlayerProfileDto` | `UNIT PASS` (`14/14` -> `26/26`) |
| **P4-A** | Vercel Static Preview & Fallback | `feature/p4-vercel-preview` | `7350529` | Cấu hình `vercel.json`, `/api/**` trả về 404 sạch kích hoạt Preview Mode fallback trên `api.js` | `HTTP PASS` / `PRODUCTION VERIFIED` |
| **P4-B** | Pure Fantasy Redesign & Asset Normalize | `feature/p4b-fantasy-pixel-redesign` | `7e725ed`..`261eb26` | Kiểm toán `316` assets, **123 `git mv` renames**, `optimize_logo.py` (5.87MB -> 16.74KB), `generate_portraits.py`, `9/9` viewports fit, `Silkscreen` vs `Be Vietnam Pro` | `STATIC PASS (43/43)` / `BROWSER PASS` |
| **P4-B.2** | Kingdom of Words, 9-Slice & Knight FSM | `feature/p4b2-kingdom-of-words` | `2491615`, `1034c28`, `32ab915` | Cách ly `UI Extra/` (`428` file `LICENSE_PENDING`), contiguous 9-slice, `world-environment.js`, FSM 10 states + VFX pool, Canvas 2D parity | `STATIC PASS` / `BROWSER PASS` |
| **P4-B.3** | Final Polish, 5-Wave, SEO & Post-Release | `feature/p4b3-rpg-combat-learning` | `fd4ff91`, `3b22408`, `870faac`, `d0961d5` | `77,017` Global words + `2,789` common words, 5-Wave Encounter + Boss Entrance, Light/Dark contrast (`issues=0`), SEO (`robots.txt`/`sitemap.xml`/`404.html`), `guessCoreWord` nextBoard DB persist | `UNIT PASS (26/26)` / `BROWSER PASS` / `PRODUCTION VERIFIED` |
| **P5** | Path of Legends (`4` Heroes, `27` Skills) | `feature/p4b3-rpg-combat-learning` | `42dcddf`, `a60de02`, `95bdfa5`, `d2d5d82` | Tích hợp `63` P5 assets (`Arcane Mage`, `PVFX`, `Mira Forge`, `Byte Kit`, `Questwood`), `10` Animation Profiles, 6-Tab Character Hall, Core damage `>= 55` parity | `UNIT PASS (28/28)` / `BROWSER PASS` |
| **P5.1** | Progression Integrity & Full 27-Skill QA | `feature/p4b3-rpg-combat-learning` | `5906f12`, `7016bec` | Fix khóa vĩnh viễn Arcane Mage khi 0 Topic word, strict `STAGE_CLEAR`/`LEARNING` lock, Loadout & `?stage=` URL guard, Word Mastery Recall UI, QA `27/27` skills + 5-run telemetry | `UNIT PASS (29/29)` / `BROWSER PASS` / `PRODUCTION VERIFIED` |
| **P6** | Server Domain Architecture & DB Audit | `feature/p4b3-rpg-combat-learning` | `22edcb6`..`c801a0c` | Audit SQL Server read-only (`P6_DATABASE_AUDIT.md`), `RpgCatalogRegistry`, `ProgressionServiceImpl`, `MasteryServiceImpl`, `/cast-skill` authorative idempotency | `UNIT PASS (38/38)` / `STATIC PASS` |
| **P6.1** | DB Test Clone, JWT Auth & Local Full-Stack E2E | `feature/p4b3-rpg-combat-learning` | `59dc2c0`..`1133db3` | Backup DB gốc -> `GamifiedLearningPlatform_P6_Test` (`Up->Rollback->Up`), HS256 JWT + `401/403` ownership, `findByIdForUpdate`, 5-wave roster DB, Chrome re-login `BACKEND_CONNECTED` E2E (`2 SP`, `knight_slash Lv2`) | `UNIT PASS (41/41)` + `SQL/HTTP IT PASS (2/2)` + `LOCAL E2E PASS` |

---

## Chapter 03 — Master User Requirements Traceability Matrix (`REQ-*`)

| Req ID | Nguồn Phase | Yêu cầu Người dùng Cốt lõi | Trạng thái Hiện tại | File / Module Thực thi | Mức Chứng nhận |
| :--- | :---: | :--- | :--- | :--- | :---: |
| `REQ-UI-001` | P0 / P4-B | Đấu trường + Attack Dock + Bàn cờ `5x5` nằm trọn trong viewport đầu (`320x568`..`1920x1080`), không phải cuộn liên tục | **DONE** | `minigame.html`, `minigame.css` | `BROWSER PASS` (9/9 viewports) |
| `REQ-UI-002` | P0 / P4-B.2 | Chân Hero & Boss bám đất `groundY`, không drift/nhảy tọa độ, Canvas 2D fallback đồng bộ Phaser | **DONE** | `raid-config.js`, `battle-scene.js`, `raid-phaser-embed.js` | `STATIC PASS` + `BROWSER PASS` |
| `REQ-UI-003` | P4-B / P4-B.3 | Tách font `Silkscreen` (HUD/ASCII) khỏi `Be Vietnam Pro` (Tiếng Việt/Volcard), từ dài Volcard không cắt `...` | **DONE** | `base.css`, `volcard.css`, `volcard.js`, `typography-specimen.html` | `BROWSER PASS` |
| `REQ-UI-004` | P4-B.3 / P5 | Sửa triệt để lỗi tương phản Light (`daylight`) / Dark (`moonlight`) trên toàn bộ UI và giữ Combat theme trong trận | **DONE** | `theme.css`, `theme-system.js`, `minigame.css`, `account.css` | `BROWSER PASS` (`issues=0`) |
| `REQ-VOCAB-001` | P2 / P4-B.3 | Dual-axis CEFR (`A1..C2`) × IT Domain/Tier; tách từ `ja` khỏi trận `en` | **DONE** | `VolcardServiceImpl.java`, `LexRaidServiceImpl.java` | `UNIT PASS` |
| `REQ-VOCAB-002` | P4-B.3 | Mọi từ tiếng Anh hợp lệ đều được tấn công + hồi Mana; bổ sung từ vựng thông dụng; từ khóa & gợi ý mới sau khi giải xong Core Word | **DONE** | `english-words.txt` (`77,017`), `common-words.txt` (`2,789`), `EnglishLexiconService.java`, `LexRaidServiceImpl.guessCoreWord` | `UNIT PASS` + `BROWSER PASS` |
| `REQ-VOCAB-003` | P5.1 / P6 | Tách lượt nghe TTS khỏi Word Mastery; Recall Challenge chấm đáp án phía server chống farm | **DONE** | `MasteryServiceImpl.java`, `MasteryController.java`, `account.js` | `SQL + HTTP IT PASS` |
| `REQ-COMBAT-001` | P4-B.3 | 5-Wave Encounter, Boss Entrance, Chapter Boss HUD, Boss Phase 2 (`<50%` HP), Random Boss (Practice/opt-in) & Campaign Lore Boss | **DONE** | `encounter-registry.js`, `minigame.js`, `LexRaidServiceImpl.java` | `BROWSER PASS` + `SQL IT PASS` |
| `REQ-COMBAT-002` | P5 / P5.1 | `4` Hero playable, `27` Skills (`Lv 1..3`), `10` Animation Profiles, Loadout `4 Active + 1 Ultimate`, multi-hit trừ HP từng nhịp | **DONE** | `raid-registry.js`, `battle-scene.js`, `RpgCatalogRegistry.java`, `LexRaidServiceImpl.java` | `BROWSER PASS` (27/27) + `UNIT PASS` |
| `REQ-PROG-001` | P3 / P5.1 / P6 | XP, Coins, $O(1)$ Level-Up, Practice không tăng `clearCount`, không cấp trùng SP, `SP` không bypass Stage/Learning unlock | **DONE** | `RpgProgressionServiceImpl.java`, `ProgressionServiceImpl.java`, `progression-store.js` | `UNIT PASS` + `SQL IT PASS` |
| `REQ-DB-001` | P6 / P6.1 | Bảo toàn DB gốc `GamifiedLearningPlatform`; Backup `COPY_ONLY`; Clone `GamifiedLearningPlatform_P6_Test`; Up/Rollback migration đối xứng; không reset password `sa` | **DONE** | `docs/sql/P6_1_MIGRATION_UP.sql`, `docs/sql/P6_1_MIGRATION_ROLLBACK.sql` | `SQL INTEGRATION PASS` (trên `P6_Test`) |
| `REQ-SEC-001` | SEC / P6.1 | Stateless HS256 JWT + BCrypt + Principal Ownership (`401`/`403`), zero secrets trong Git, loại bỏ unsafe user #1 fallback | **DONE** | `org.example.security.*`, `SecurityConfig.java`, `AccountServiceImpl.java` | `HTTP + SQL IT PASS` |
| `REQ-SEO-001` | P4-B.3 | Chuẩn hóa canonical `https://gamified-learning-platform-sandy.vercel.app`, `sitemap.xml`, `robots.txt` (`Allow: /`), `noindex` trang riêng, `404` thật | **DONE** | `robots.txt`, `sitemap.xml`, `404.html`, `vercel.json`, `home.html` | `HTTP PASS` + `PRODUCTION VERIFIED` |
| `REQ-GIT-001` | P4-B.3 -> P6.1 | Giữ 1 nhánh `feature/p4b3-rpg-combat-learning`, không tạo thêm nhánh mới, tách `UI Extra/` khỏi Git/Vercel | **DONE** | `.gitignore`, `.vercelignore`, Git history `1133db3` | `IMPLEMENTED` |

---

## Chapter 04 — Architectural Decisions & Hard Constraints (`DEC-*`)

1. **`DEC-01` — Không đổi Frontend Stack hoặc Database Engine:** Duy trì HTML/CSS/Vanilla JS + Phaser 3 (`Canvas 2D` fallback) và Microsoft SQL Server `dbo` schema; không chuyển sang React/Next.js hay PostgreSQL (quy định từ `Agent & Skill/README_VI.md` và `00-safety-boundaries.md`).
2. **`DEC-02` — Hai Chế độ Runtime Tách Bạch (`DEMO_STATIC` vs `BACKEND_CONNECTED`):**
   - Khi thiếu Backend hoặc chưa đăng nhập JWT (như Vercel Edge hiện tại): `api.js` bắt lỗi 404 sạch trên `/api/**` và dùng `RaidProgressionStore` (`localStorage` key `glp.p5.demoProgression.v1`), gắn nhãn rõ ràng là Demo Progression, **không giả lập DB thật**.
   - Khi có JWT `accessToken` và Backend local chạy: tự động chuyển `BACKEND_CONNECTED`, đồng bộ mọi hành động Progression, Loadout, Battle (`start`/`submitWord`/`guessCoreWord`/`castSkill`/`finish`), Mastery Recall vào SQL Server.
3. **`DEC-03` — Tách Ví Progression khỏi `dbo.users`:** Dùng bảng riêng `dbo.user_progression_wallets` (`PESSIMISTIC_WRITE` + parent `users` lock trước khi init) thay vì `ALTER TABLE dbo.users` nhằm giữ tương thích Hibernate 100% với database chưa migrate.
4. **`DEC-04` — Hợp nhất State Chiến Đấu vào `dbo.raid_sessions`:** Ở P6.1, loại bỏ `CombatMeta` trùng lặp trong `GameSession.metadataJson`; `RaidSession.java` là **Single Source of Truth** cho `waveIndex`, `totalWaves`, `playMode`, `heroCode`, `playerHp`, `playerMaxHp`, `zeroManaCastsTurn`, `topicWordsSolved`, `bossStatusesJson`, `skillCooldownsJson`, `encounterRosterJson`.
5. **`DEC-05` — Chính sách Asset & License:** Tuyệt đối không đưa `UI Extra/` (`428` file `Tiny Swords (Free Pack)` thiếu license), `hero:monk` (`LICENSE_PENDING`), hay `hero:rogue` (`32x32` top-down mismatch) vào source public hay Vercel bundle. Mọi asset có yêu cầu ghi công (`Burcu Sak`, `Byte Progression Kit CC-BY-4.0`, `Arcane Mage AI disclosure`) đều lưu attribution trong `docs/P4B2_THIRD_PARTY_ASSETS.md`.
6. **`DEC-06` — Chính sách DB An toàn Tuyệt đối:** Không bao giờ reset mật khẩu `sa`, không sửa/xóa database gốc `GamifiedLearningPlatform` khi chưa có phê duyệt triển khai Production. Toàn bộ DDL P6.1 mới chỉ nghiệm thu trên `GamifiedLearningPlatform_P6_Test`.
7. **`DEC-07` — Giữ `1` Nhánh Phát hành Hiện hành:** Tiếp tục trên `feature/p4b3-rpg-combat-learning`; không tạo nhánh mới hoặc reset Git tree.

---

## Chapter 05 — System Architecture & Technology Stack

### 5.1. Stack Công nghệ Thực tế (`pom.xml` & FrontEnd)

| Tầng (Layer) | Công nghệ / Phiên bản Đã Xác minh | Vai trò trong Hệ thống |
| :--- | :--- | :--- |
| **Language Runtime** | Java `21` LTS | Runtime Backend Spring Boot (`pom.xml`: `<java.version>21</java.version>`) |
| **Backend Framework** | Spring Boot `4.2.0` (`spring-boot-starter-web`, `data-jpa`, `validation`, `security`) | REST API, Static Mappings (`/app/**`, `/ui/**`), Security Filter |
| **Security / Crypto** | Spring Security (`STATELESS`), `BCryptPasswordEncoder`, JDK `HmacSHA256` (`JwtTokenService`) | Phát hành & xác thực RFC 7519 HS256 JWT; kiểm tra ownership từng session/user |
| **Database** | Microsoft SQL Server 2022 (`MSSQL$SQL2022`, Engine `16.0`), `mssql-jdbc` | Lưu `57` bảng gốc (hoặc `64` bảng P6.1 trên `GamifiedLearningPlatform_P6_Test`) |
| **Frontend Core** | HTML5, CSS3 Pixel 9-Slice + Semantic Variables, JavaScript ES6+ IIFE Modules | 9 trang chức năng + 1 typography specimen (`/app/typography`) |
| **Game Engine** | Phaser 3 (`assets/vendor/phaser.min.js`) + Canvas 2D Fallback (`raid-phaser-embed.js`) | Sàn đấu `960x360`, 10 Animation Profiles, 12-item VFX pool, `groundY = 302` |
| **Offline Lexicon** | Plaintext Lexicons (`english-words.txt` 77,017 từ, `common-words.txt` 2,789 từ) | Xác thực từ tiếng Anh không phụ thuộc mạng ngoài; đối khớp với `EnglishLexiconService` |
| **Hosting & Tooling** | Vercel Edge Network (`vercel.json`), Node.js Chrome CDP, Python `3`, Maven Wrapper | Deploy static demo (`gamified-learning-platform-sandy.vercel.app`) & QA tự động |

### 5.2. Sơ đồ Kiến trúc Hai Chế độ Vận hành

```mermaid
flowchart TD
    UserBrowser["Trình duyệt Người dùng (Desktop / Mobile 320px-1920px)"]

    subgraph VercelProd["Vercel Production (demo-static, 5906f12)"]
        VRewrite["vercel.json Rewrites (/app/** -> HTML, /ui/assets/** -> Assets)"]
        VStatic["Static Pages + Phaser 3 + RaidRegistry + Demo Progression (localStorage)"]
        V404["/api/** -> Real HTTP 404"]
    end

    subgraph LocalFullStack["Local Full-Stack (BACKEND_CONNECTED, P6.1 Verified)"]
        SB["Spring Boot 4.2.0 + Java 21 (127.0.0.1:8080/18080)"]
        Sec["SecurityConfig + JwtAuthenticationFilter (HS256) + SecurityPrincipalUtils"]
        Ctrl["Controllers: Auth, Progression, Account, Mastery, LexRaid, Quiz, Volcard"]
        Svc["Authoritative Services (PESSIMISTIC_WRITE + ActionId Idempotency)"]
        Lex["EnglishLexiconService (77,017 words)"]
        SQLTest["SQL Server 2022: GamifiedLearningPlatform_P6_Test (64 tables)"]
        SQLOrig["SQL Server 2022: GamifiedLearningPlatform (57 tables - PROTECTED)"]
    end

    UserBrowser -->|"Public Demo URL"| VRewrite
    VRewrite --> VStatic
    VStatic -->|"Fallback khi 404"| V404

    UserBrowser -->|"Local Dev / E2E với JWT Bearer"| SB
    SB --> Sec --> Ctrl --> Svc
    Svc --> Lex
    Svc -->|"P6.1 JDBC (Test Login)"| SQLTest
    SQLOrig -.->|"COPY_ONLY Backup + VerifyOnly"| SQLTest
```

---

## Chapter 06 — Repository Source Map & Module Ownership

Cấu trúc mã nguồn thực tế trong `d:\Program Files\HFR\PE_Test\GamifiedLearningPlatform`:

```text
GamifiedLearningPlatform/
├── pom.xml                                     # Spring Boot 4.2.0, Java 21, Lombok 1.18.36, mssql-jdbc
├── vercel.json                                 # Root redirect/delegate config
├── .env.example / .gitignore / .vercelignore   # Env template; chặn UI Extra/, .env, target/, test_output/
├── preview-server.js                           # Node static server mô phỏng route Vercel ở local
├── P0_QA_AUDIT.md                              # Báo cáo audit P0 ban đầu
├── MASTER_HANDOVER.md                          # Tài liệu hợp nhất kiến thức & bàn giao (tài liệu này)
├── docs/                                       # 46 file thiết kế, QA, checkpoint, asset & SQL migration
│   └── sql/
│       ├── P6_1_MIGRATION_UP.sql               # Up-migration + Idempotent backfill (291 dòng)
│       └── P6_1_MIGRATION_ROLLBACK.sql         # Symmetric rollback cho GamifiedLearningPlatform_P6_Test
├── Agent & Skill/                              # Bộ Rules, Agents, Skills, Prompts & Acceptance Scripts
├── src/main/java/org/example/
│   ├── config/                                 # CorsConfig, LexRaidBalanceConfig, RpgCatalogRegistry, SecurityConfig, WebResourceConfig
│   ├── security/                               # AuthenticatedUserPrincipal, JwtTokenService, JwtAuthenticationFilter, RestAuthenticationEntryPoint, SecurityPrincipalUtils
│   ├── controller/                             # AccountController, AuthController, GameController, HealthController, HomeController, LexRaidController, MasteryController, ProgressionController, QuizController, ViewController, VolcardController
│   ├── service/                                # Account, Auth, EnglishLexicon, Game, Home, LexRaid, Mastery, Progression, Quiz, RpgProgression, Volcard (* + *Impl)
│   ├── repository/                             # 29 JpaRepository interfaces (kèm PESSIMISTIC_WRITE queries)
│   ├── entity/                                 # 33 JPA @Entity classes ánh xạ dbo.*
│   └── dto/                                    # 43 Request/Response DTOs
├── src/main/resources/
│   ├── application.properties                  # Base config + SPRING_DATASOURCE_* / APP_CORS_ALLOWED_ORIGINS placeholders
│   ├── application-dev.properties              # Dev profile SQL Server localhost:1433
│   ├── application-prod.properties             # Prod profile (${SPRING_DATASOURCE_URL:...})
│   ├── tools/                                  # 20 scripts kiểm định Python & Node.js
│   └── FrontEnd/
│       ├── vercel.json / robots.txt / sitemap.xml / 404.html
│       ├── src/pages/                          # 10 HTML pages (9 app pages + typography-specimen.html)
│       ├── src/components/                     # navbar.html, footer.html, quick-stats.html, welcome-panel.html, raid-sidebar.html
│       └── assets/
│           ├── css/                            # 10 CSS files (base, theme, components, pixel-rpg, account, auth, minigame, home, volcard, games-lite)
│           ├── js/                             # 15 core JS modules + phaser/ (6 files: raid-config, boot-scene, battle-scene, cursor-system, ui-scene, raid-phaser-embed/main)
│           └── data/                           # build-info.json, lexicon-manifest.json, english-words.txt, common-words.txt
└── src/test/java/org/example/                  # 11 JUnit 5 / Mockito / Spring Boot Integration tests
```

> **Lưu ý về script kiểm thử ngoài Repo:** Hai script `verify_p61_fullstack_e2e.js` và `verify_live_prod.js` được chạy từ thư mục scratch Antigravity cục bộ (`C:\Users\LENOVO\.gemini\antigravity\brain\<conversation-id>\scratch\`), hiện **chưa commit vào repo** (xem `ISSUE-QA-002` tại Chapter 19).

---

## Chapter 07 — Database Architecture, Live Audit & Migrations

### 7.1. Kết quả Audit SQL Server Thực tế (`2026-11-28`, Read-Only `sqlcmd -E`)

Instance đang chạy: Microsoft SQL Server 2022 (`MSSQL$SQL2022`, Engine `16.0`, cổng `localhost:1433`).

| Database | Trạng thái | Base Tables | Views | Dữ liệu kiểm đếm trực tiếp (`2026-11-28`) | Ghi chú |
| :--- | :---: | :---: | :---: | :--- | :--- |
| **`GamifiedLearningPlatform`** (Gốc) | `ONLINE` | **57** (`56` + `sysdiagrams`) | **2** | `users`: `1`, `stages`: `20` (`stage_id 1..6, 8..21`), `bosses`: `14`, `vocabulary_words`: `2,098`, `raid_sessions`: `159`, `player_skills`: `4`, `user_word_mastery`: `1` | **Bảo toàn nguyên vẹn**; đã sao lưu `GamifiedLearningPlatform_P6_PreMigration.bak` (`1674` pages, `RESTORE VERIFYONLY` PASS) |
| **`GamifiedLearningPlatform_P6_Test`** (Clone P6.1) | `ONLINE` | **64** (`57 + 7` bảng P6.1) | **2** | `users`: `8` (`1` gốc + `7` test runs), `stages`: `20`, `bosses`: `14`, `vocabulary_words`: `2,098`, `raid_sessions`: `162`, `user_progression_wallets`: `4`, `hero_ownership`: `12`, `user_skill_unlocks`: `60`, `user_hero_loadouts`: `12`, `mastery_recall_challenges`: `2` | Đã chạy sạch `Up -> Rollback -> Up -> Up (Idempotent)` |

### 7.2. Nhóm Các Bảng Chính (`33` JPA Entities đang map + Bảng Legacy P3/Seed)

1. **Nhóm Người dùng & Bảo mật:** `users`, `roles`, `user_loadouts` (legacy), `user_progression_wallets` *(P6.1)*, `hero_ownership` *(P6.1)*, `user_skill_unlocks` *(P6.1)*, `user_hero_loadouts` *(P6.1)*, `user_milestone_rewards` *(P6.1)*.
2. **Nhóm Từ vựng & Quiz:** `content_packages`, `vocabulary_topics` (`9` rows), `vocabulary_sets` (`17` rows), `vocabulary_words` (`2,098` rows), `user_word_mastery`, `mastery_recall_challenges` *(P6.1)*, `question_sets`, `questions`, `answers`, `quiz_attempts`, `review_questions`, `review_attempt_events`.
3. **Nhóm Game & Lex Raid Combat:** `games`, `game_modes`, `game_sessions`, `stages` (`20` rows), `stage_objectives`, `stage_core_words` (`3` từ/stage cho test progression), `bosses` (`14` rows), `raid_sessions` *(bổ sung 11 cột P6.1)*, `raid_rounds`, `board_snapshots`, `word_submit_events`, `core_word_guess_events`, `boss_action_events`, `skill_cast_events` *(P6.1)*, `player_skills`, `stage_skills`, `skill_use_events`, `reward_transactions`, `user_stage_progress`, `user_boss_records`. *(Phần còn lại trong 57 bảng gốc là các bảng/audit nền của `script_GPL_v2.sql` như `vw_latest_ranked_scores`, `vw_user_public_profile_summary` và `sysdiagrams`).*

### 7.3. Chi tiết Thay đổi Schema P6.1 (`docs/sql/P6_1_MIGRATION_UP.sql`)

| Bảng / Đối tượng | Hành động DDL | Chú thích Ràng buộc & Integrity |
| :--- | :--- | :--- |
| `dbo.user_progression_wallets` | `CREATE TABLE` (`user_id PK FK`, `skill_points INT >= 0 DEFAULT 3`, `selected_hero_code`) | Tách khỏi `dbo.users`, khóa `PESSIMISTIC_WRITE` khi tiêu/nhận SP |
| `dbo.hero_ownership` | `CREATE TABLE` (`UQ_hero_ownership_user_hero`) | Chấp nhận `warrior`, `archer`, `lancer`, `arcane_mage` |
| `dbo.user_skill_unlocks` | `CREATE TABLE` (`skill_level BETWEEN 1 AND 3`, `UQ_user_skill_unlocks_user_skill`) | Lưu tiến hóa `Lv 1..3` bền vững |
| `dbo.user_hero_loadouts` | `CREATE TABLE` (`PK(user_id, hero_code)`, `ISJSON(active_slots_json)=1`) | Lưu `4 Active + 1 Ultimate` riêng từng Hero |
| `dbo.user_milestone_rewards` | `CREATE TABLE` (`UQ_user_milestone_rewards_user_key`) | Chống cộng trùng `stage_first_clear_*`, `skill_unlock_*`, `hero_unlock_*` |
| `dbo.skill_cast_events` | `CREATE TABLE` (`UQ_skill_cast_session_action`) | Idempotency theo `(raid_session_id, action_id)` |
| `dbo.mastery_recall_challenges` | `CREATE TABLE` (`challenge_id VARCHAR(64) PK`, `expires_at`, `consumed_at`) | Chống đoán mò/replay Recall bằng UUID + expiry 5 phút + single-use |
| `dbo.raid_sessions` | `ALTER TABLE ADD 11 columns` (`wave_index`, `total_waves`, `play_mode`, `hero_code`, `player_hp`, `player_max_hp`, `zero_mana_casts_turn`, `topic_words_solved`, `boss_statuses_json`, `skill_cooldowns_json`, `encounter_roster_json`) | Lưu combat state 5-wave trực tiếp; đóng legacy sessions về `total_waves = 1` |
| `CK_user_loadouts_unit` | Mở rộng `CHECK` | Thêm `N'ARCANE_MAGE'` bên cạnh `WARRIOR`, `LANCER`, `ARCHER` |
| `CK_word_submit_events_word_type` | Mở rộng `CHECK` | Thêm `N'GLOBAL'` bên cạnh `INVALID`, `REVIEW`, `CORE`, `TOPIC`, `NORMAL` |

### 7.4. Sơ đồ Thực thể Quan hệ Chính (P6.1 Core Progression & Combat)

```mermaid
erDiagram
    USERS ||--|| USER_PROGRESSION_WALLETS : owns
    USERS ||--o{ HERO_OWNERSHIP : unlocks
    USERS ||--o{ USER_SKILL_UNLOCKS : upgrades
    USERS ||--o{ USER_HERO_LOADOUTS : equips
    USERS ||--o{ USER_MILESTONE_REWARDS : claims
    USERS ||--o{ USER_WORD_MASTERY : tracks
    USERS ||--o{ MASTERY_RECALL_CHALLENGES : answers
    USERS ||--o{ RAID_SESSIONS : plays
    STAGES ||--o{ RAID_SESSIONS : configures
    BOSSES ||--o{ RAID_SESSIONS : challenges
    RAID_SESSIONS ||--o{ BOARD_SNAPSHOTS : records
    RAID_SESSIONS ||--o{ WORD_SUBMIT_EVENTS : logs
    RAID_SESSIONS ||--o{ CORE_WORD_GUESS_EVENTS : logs
    RAID_SESSIONS ||--o{ SKILL_CAST_EVENTS : logs
    VOCABULARY_WORDS ||--o{ USER_WORD_MASTERY : measured_by
    VOCABULARY_WORDS ||--o{ MASTERY_RECALL_CHALLENGES : prompts
```

---

## Chapter 08 — Backend Domain, Services, REST API Contract & Security

### 8.1. Kiến trúc Bảo mật JWT & Ownership (`P6.1`)
- **`SecurityConfig.java`:** Stateless (`SessionCreationPolicy.STATELESS`), vô hiệu hóa form login/HTTP basic, trả JSON `401` qua `RestAuthenticationEntryPoint` khi thiếu/sai/hết hạn JWT và JSON `403` khi vi phạm quyền truy cập.
- **`JwtTokenService.java`:** Ký & xác thực HS256 với claims `sub`, `userId`, `username`, `role`, `iat`, `exp` (mặc định `86400000 ms`). Bảo vệ LAZY `User.role` bằng `Hibernate.isInitialized` fallback `"USER"`.
- **`JwtAuthenticationFilter.java` + `SecurityPrincipalUtils.java`:** Đưa `AuthenticatedUserPrincipal(userId, username, role)` vào `SecurityContextHolder`; mọi endpoint `/api/v1/progression/**`, `/api/v1/mastery/**`, `/api/v1/account/{profile,loadout}`, `/api/v1/lex-raid/sessions/**`, `/api/v1/quiz/sessions/**` ép buộc `userId` khớp chủ sở hữu (`403` nếu cross-user/cross-session).
- **Lỗ hổng bảo mật cần khắc phục trước Prod Public (`ISSUE-PROD-001`):** `JwtTokenService.deriveKey` tự sinh `SecureRandom` 32 bytes trong RAM nếu `app.security.jwt-secret` rỗng — tiện cho unit test nhưng nguy hiểm nếu bật profile `prod` mà quên cấu hình `APP_JWT_SECRET`.

### 8.2. Bảng Hợp đồng REST API Chính thức

| Controller | Endpoint | Method | Auth | Chức năng & Ràng buộc Server |
| :--- | :--- | :---: | :---: | :--- |
| `HealthController` | `/api/health` | `GET` | Public | Kiểm tra tình trạng service |
| `HomeController` | `/api/v1/home/overview` | `GET` | Public | Tổng hợp thẻ game, leaderboard, thống kê trang chủ |
| `GameController` | `/api/v1/games`, `/featured` | `GET` | Public | Danh sách mini-game |
| `AuthController` | `/api/v1/auth/register`, `/login` | `POST` | Public | Mã hóa `BCrypt`, trả `AuthResponse` chứa JWT `accessToken` |
| `AccountController` | `/api/v1/account/options` | `GET` | Public | Danh sách avatar/unit mặc định |
| `AccountController` | `/api/v1/account/profile`, `/loadout` | `GET`, `PUT` | **JWT** | Hồ sơ RPG + cập nhật loadout cơ bản (không còn fallback user #1) |
| `ProgressionController` | `/api/v1/progression`, `/heroes`, `/skills` | `GET` | **JWT** | Trạng thái Ví SP, Hero ownership, cây 27 kỹ năng Lv0..3 |
| `ProgressionController` | `/api/v1/progression/skills/learn`, `/upgrade`, `/loadout` | `POST`, `PUT` | **JWT** | Khóa ví `UPDLOCK/PESSIMISTIC_WRITE`, kiểm tra prerequisite + Stage + Topic/Mastery; Loadout max `4 Active + 1 Ultimate` |
| `MasteryController` | `/api/v1/mastery` | `GET` | **JWT** | Lịch sử `UserWordMastery` (`timesAnsweredCorrect`, `timesReviewed`, `timesFound`) |
| `MasteryController` | `/api/v1/mastery/recall-challenge`, `/recall` | `POST` | **JWT** | Sinh câu hỏi 3 đáp án ẩn đáp án thật (UUID + 5m expiry + single-use), chấm qua `VocabularyWord` |
| `LexRaidController` | `/api/v1/lex-raid/stages`, `/recommended`, `/{id}`, `/{id}/runtime` | `GET` | Public | Tải Stage, Core Words, Topic vocab cho màn chơi |
| `LexRaidController` | `/api/v1/lex-raid/sessions/start` | `POST` | **JWT** | Nhận `playMode`, `heroCode`; khóa Stage nếu Campaign chưa clear stage trước; sinh 5-wave `encounterRoster` + board |
| `LexRaidController` | `/sessions/{id}`, `/sync`, `/finish` | `GET`, `POST` | **JWT** | `/sync` chống tamper `currentRound`; `/finish` idempotent tính XP/Coins/Stars; Practice không tăng `clearCount` |
| `LexRaidController` | `/sessions/{id}/submit-word` | `POST` | **JWT** | Xác thực tile path không trùng ô trên snapshot DB, kiểm tra DB Topic + `77,017` Global words, lưu `POST_SUBMIT` snapshot |
| `LexRaidController` | `/sessions/{id}/guess-core-word` | `POST` | **JWT** | Sinh `nextBoard` 1 lần + lưu `POST_CORE_GUESS` snapshot (mapped `'POST_SUBMIT'` theo constraint DB); không auto-win nếu Boss còn HP |
| `LexRaidController` | `/sessions/{id}/cast-skill` | `POST` | **JWT** | Idempotent theo `(raidSessionId, actionId)`; check Loadout/Hero/MP/CD; giới hạn 1 chiêu `0 MP` trước mỗi từ; multi-hit & wave transition trên server |
| `QuizController` | `/api/v1/quiz/sets`, `/sets/{id}` | `GET` | Public | Lấy bộ câu hỏi Quiz |
| `QuizController` | `/api/v1/quiz/sessions/start`, `/{id}/submit` | `POST` | **JWT** | Phiên Quiz có xác thực chủ sở hữu JWT |
| `VolcardController` | `/api/v1/volcard/topics`, `/sets`, `/cards` | `GET` | Public | Bộ thẻ Flashcard phân loại CEFR & IT Domain/Tier |
| `ViewController` | `/`, `/app/home`, `/app/auth`, `/app/minigame`, `/app/quiz`, `/app/memory`, `/app/speed-math`, `/app/code-puzzle`, `/app/volcard`, `/app/account` | `GET` | Public | Phục vụ trang HTML tĩnh khi chạy Spring Boot |

### 8.3. Luồng Tương tác Đầy đủ Full-Stack (`BACKEND_CONNECTED`)

```mermaid
sequenceDiagram
    actor Player
    participant FE as FrontEnd JS (api.js)
    participant Sec as JwtAuthFilter & Principal
    participant Prog as ProgressionServiceImpl
    participant Raid as LexRaidServiceImpl
    participant DB as SQL Server (P6_Test)

    Player->>FE: Đăng nhập (POST /auth/login)
    FE->>Sec: Credentials
    Sec-->>FE: HS256 JWT accessToken + userId
    Player->>FE: Mở Character Hall & nâng knight_slash Lv2
    FE->>Sec: POST /progression/skills/upgrade (Bearer JWT)
    Sec->>Prog: Verify userId == principal.userId
    Prog->>DB: PESSIMISTIC_WRITE wallet (3 SP -> 2 SP) + Lv2
    DB-->>FE: ProgressionSnapshotDto (SP=2)
    Player->>FE: Bắt đầu Stage 1 (Compiler Gate)
    FE->>Raid: POST /sessions/start {stageId:1, heroCode:"warrior", playMode:"CAMPAIGN"}
    Raid->>DB: Persist RaidSession (5-wave roster) + INITIAL BoardSnapshot
    Raid-->>FE: Board 5x5 + Wave 1/5 state
    Player->>FE: Nối từ trên bảng 5x5 -> POST /submit-word
    Raid->>DB: Validate path + Lexicon + giảm CD + hồi MP + cập nhật Wave/HP
    Player->>FE: Tung chiêu -> POST /cast-skill {actionId, skillCode}
    Raid->>DB: Idempotency check + trừ MP + splitMultiHitDamages + lưu SkillCastEvent
```

---

## Chapter 09 — Lex Raid Core Gameplay Loop, Balance & Boss Mechanics

### 9.1. Công thức Chiến đấu & Từ vựng (`LexRaidBalanceConfig.java` & `combat-balance.js`)

| Loại từ / Hành động | Điều kiện | Công thức Sát thương | Hồi Mana (`MAX_MANA = 6`) | Ảnh hưởng Mastery & DB |
| :--- | :--- | :--- | :---: | :--- |
| **Normal (Global)** | `>= 3` chữ cái (hoặc 2 chữ trong whitelist 24 từ) khớp `english-words.txt` | `base = len * 5 + combo * 2` | `clamp(floor(len / 2), 1, 6)` | Lưu `WordSubmitEvent` (DB `word_type = "NORMAL"`, DTO `wordCategory = "GLOBAL"`); không tăng Topic mastery |
| **Topic Word** | Khớp từ thuộc Topic/Set của Stage | `round(base * 1.30)` (`+30%` Topic Bonus) | `clamp(floor(len / 2) + 1, 1, 6)` | Lưu `VocabularyWord` link + tăng `UserWordMastery` + tính mở khóa `arcane_mage` (`topicWordsSolved`) |
| **Core Word Strike** | Đoán trúng từ khóa cốt lõi Stage | **Backend:** `max(55, max(configuredBonusDamage, len * 10))`<br>**Preview Demo (`minigame.js`):** `max(45, metrics.totalDamage + 24)` | `+2 MP` (`cap 6`) | Mở khóa Ultimate *Lexical Judgment* + nạp Core Word & bảng mới; **không** tự thắng ngay nếu Boss còn HP |
| **Chiêu `0 MP` (`Basic`)** | `knight_slash`, `quick_shot`, `spear_thrust`, `magic_bolt` | `14–24 DMG` theo Lv `1..3` | `0 MP` | Giới hạn tối đa `1` lần cast chiêu `0 MP` giữa các lần giải từ (`MAX_ZERO_MANA_CASTS_PER_TURN = 1`) |

### 9.2. Chuỗi 5 Wave & Độ khó Campaign vs Practice
- **Cấu trúc 5 Wave (`encounter-registry.js`):**
  1. **Wave 1 (`NORMAL`):** Scale HP `0.78x`, Shield `0.55x`, ATK `0.85x`.
  2. **Wave 2 (`NORMAL`):** Scale HP `0.88x`, Shield `0.70x`, ATK `0.92x`.
  3. **Wave 3 (`ELITE`):** Scale HP `1.00x`, Shield `0.95x`, ATK `1.05x`.
  4. **Wave 4 (`GUARDIAN`):** Scale HP `1.14x`, Shield `1.15x`, ATK `1.15x`.
  5. **Wave 5 (`CHAPTER_BOSS`):** Scale HP `1.32x`, Shield `1.35x`, ATK `1.30x`; kích hoạt `#bossEntranceBanner`, `#bossCrownBadge`, và **Phase 2** khi HP `< 50%`.
- **Campaign Timer (`combat-balance.js`):** Chapter 1 = `45s` (`3` hints), Chapter 2 = `38s` (`2` hints), Chapter 3 = `32s` (`2` hints), Chapter 4+ = `26s` (`1` hint). Đồng hồ chỉ chạy khi không transitioning/paused và tự tạm dừng khi mở modal hoặc chuyển tab.
- **Practice Mode (`mode=practice`):** Không giới hạn thời gian lượt, không tăng `clearCount` ở backend, cho phép mở pool Boss ngẫu nhiên.

### 9.3. Các Đặc tính Quái thú (`MONSTER_TRAITS` trong `encounter-registry.js`)
- `crabby` (`SHELL_GUARD`): Mỗi 3 lượt +8 Shield; yếu trước *Thunder Strike* (`x2` phá giáp).
- `slime` (`ACID_REGEN`): Hồi +8 HP/lượt trừ khi bị hiệu ứng `Burn` (*Fire Blade* / *Fireball*).
- `fierce` (`FRENZY_BITE`): Tăng +2 Rage; Phase 2 gây `x1.35` sát thương.
- `skeleton` (`BONE_ARMOR`): Kháng 20% từ thường (`x0.8`), nhận `x1.35` sát thương từ Topic Words.
- `pink` (`PRISM_COUNTER`): Từ 3–4 chữ nhận `x0.85`, từ `>= 5` chữ nhận `x1.25`.
- `totem1` / `totem2` / `totem3` (`RUNE_WARD`): Từ `>= 5` chữ cái phá xuyên Shield.
- `seashell` (`PEARL_VAULT`): Lượt chẵn mở vỏ (`x1.3` DMG), lượt lẻ đóng vỏ (`x0.8`).
- `cannon` (`BARRAGE_CHARGE`): Mỗi 2 lượt khai hỏa `x1.4` DMG.
- `captain` (`PIRATE_CAPTAIN`): Thủ lĩnh hải tặc Chapter Boss.

---

## Chapter 10 — RPG Catalog: 4 Heroes, 27 Skills, Evolution & 10 Animation Profiles

### 10.1. Danh sách Nhân vật (`RpgCatalogRegistry.java` & `raid-registry.js`)

| `heroId` | Tên & Archetype | Tầm đánh | HP / MP (`base -> max`) | Điều kiện Mở khóa | Backlog bị loại |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `warrior` | Knight (Warrior) — `MELEE` | Cận chiến | `112` HP / `6 → 8` MP | `STARTER` | — |
| `archer` | Ranger (Archer) — `RANGED` | Đứng xa (`movedX=0`) | `96` HP / `7 → 9` MP | `STARTER` | — |
| `lancer` | Vanguard (Lancer) — `MELEE` | Cận chiến | `118` HP / `6 → 8` MP | `STARTER` | — |
| `arcane_mage` | Arcane Mage — `RANGED` | Đứng xa (`movedX=0`) | `94` HP / `8 → 10` MP | `STAGE_AND_LEARNING`: Hoàn thành Stage 1 **và** giải `>= 1` từ Topic | `monk` (`LICENSE_PENDING`), `rogue` (`BACKLOG` 32x32 mismatch) |

### 10.2. Quy tắc Tiến hóa & Loadout
- Mỗi Skill nâng được từ **Lv 1 → Lv 2 → Lv 3** (tốn `1 SP`/cấp nếu đủ điều kiện).
- **Loadout hợp lệ cho mỗi Hero:** Tối đa **4 Active Slots + tối đa 1 Ultimate Slot** (`MAX_ACTIVE_LOADOUT = 4`, `MAX_ULTIMATE_LOADOUT = 1`), tất cả đều phải thuộc `allowedHeroes` của Hero đó và đã mở khóa (`level >= 1`).

### 10.3. Bảng Đầy đủ `27` Kỹ năng Công khai (`RpgCatalogRegistry.java`)

| # | `skillId` | Hero (`allowedHeroes`) | Branch | Tier | Mana / CD | Hits | Animation Profile | Unlock & Upgrade Guard |
| :-: | :--- | :--- | :--- | :-: | :---: | :-: | :--- | :--- |
| 1 | `knight_slash` | `warrior` | Sword Master | I | 0 / 0 | 1 | `MELEE_SLASH` | Starter |
| 2 | `heavy_slash` | `warrior` | Sword Master | II | 2 / 2 | 1 | `MELEE_SLASH` | Starter (pre: `knight_slash`; Lv2–3 Burn) |
| 3 | `phantom_dash` | `warrior` | Sword Master | II | 2 / 2 | 2 | `DASH_STRIKE` | Pre: `knight_slash` + Clear Stage 1 |
| 4 | `blade_storm` | `warrior` | Sword Master | III | 3 / 3 | 3 | `MULTI_HIT` | Starter (pre: `heavy_slash`, `minCombo: 2`) |
| 5 | `earthbreaker` | `warrior` | Sword Master | III | 3 / 3 | 1 | `GROUND_CAST` | Pre: `phantom_dash` + Clear Stage 4 (phá giáp `2.2x–3.0x`) |
| 6 | `royal_guard` | `warrior` (`warrior`, `lancer`) | Guardian | I | 1 / 2–1 | 1 | `SHIELD_CAST` | Starter (`75%–90%` block + reflect) |
| 7 | `shield_counter` | `warrior` | Guardian | II | 2 / 2 | 1 | `SHIELD_CAST` | Pre: `royal_guard` + Clear Stage 2 |
| 8 | `divine_aegis` | `warrior` | Guardian | III | 3 / 3–2 | 1 | `SHIELD_CAST` | Pre: `shield_counter` + Stage 2 + `>= 2` Unique Reviewed Words |
| 9 | `sacred_recovery` | `warrior` (`4` Heroes) | Holy Knight | I | 2 / 3–2 | 1 | `SELF_HEAL` | Starter (`+20/+28/+38 HP`) |
| 10 | `rune_prison` | `warrior` | Holy Knight | II | 2 / 3–2 | 1 | `GROUND_CAST` | Pre: `sacred_recovery` + Clear Stage 3 (`Frost` + Time Bonus) |
| 11 | `heavens_pillar` | `warrior` | Holy Knight | III | 3 / 3–2 | 3 | `CHANNEL_BEAM` | Pre: `rune_prison` + Clear Stage 5 |
| 12 | `lexical_judgment` | `warrior` (`warrior`,`archer`,`lancer`) | Legendary Ult | IV | 4 / 4–3 | 1 | `ULTIMATE` | Starter (`requiresCoreClue`); Lv2: Stage 1 + `>=1` Topic; Lv3: Stage 2 + `>=2` Unique Reviewed |
| 13 | `quick_shot` | `archer` | Marksman Path | I | 0 / 0 | 1 | `PROJECTILE` | Starter |
| 14 | `piercing_arrow` | `archer` | Marksman Path | II | 2 / 2–1 | 1 | `PROJECTILE` | Starter (pre: `quick_shot`; shield mult `1.8x–2.6x`) |
| 15 | `triple_shot` | `archer` | Marksman Path | III | 3 / 3–2 | 3 | `MULTI_HIT` | Starter (pre: `piercing_arrow`) |
| 16 | `celestial_arrow` | `archer` | Marksman Path | IV | 4 / 4–3 | 1 | `ULTIMATE` | Pre: `triple_shot` + Stage 2 & `>=2` Topic; Lv2: `>=3` Topic; Lv3: Stage 3 + `>=2` Reviewed |
| 17 | `spear_thrust` | `lancer` | Vanguard Path | I | 0 / 0 | 1 | `MELEE_SLASH` | Starter (shield mult `1.4x–1.9x`) |
| 18 | `impaling_charge` | `lancer` | Vanguard Path | II | 2 / 2–1 | 2 | `DASH_STRIKE` | Starter (pre: `spear_thrust`) |
| 19 | `iron_fortress` | `lancer` | Vanguard Path | III | 2 / 2–1 | 1 | `SHIELD_CAST` | Starter (pre: `impaling_charge`; `82%–94%` block) |
| 20 | `dragon_lance` | `lancer` | Vanguard Path | IV | 4 / 4–3 | 3 | `ULTIMATE` | Pre: `iron_fortress` + Stage 3 & `>=2` Topic; Lv2: `>=3` Topic; Lv3: Stage 4 + `>=2` Reviewed |
| 21 | `magic_bolt` | `arcane_mage` | Elementalist | I | 0 / 0 | 1 | `PROJECTILE` | Mage Starter |
| 22 | `fireball` | `arcane_mage` | Elementalist | II | 2 / 2–1 | 1 | `PROJECTILE` | Mage Starter (pre: `magic_bolt`; Lv2–3 Burn) |
| 23 | `arcane_beam` | `arcane_mage` | Elementalist | III | 3 / 3–2 | 3 | `CHANNEL_BEAM` | Pre: `fireball` + Mở khóa Arcane Mage (Stage 1) |
| 24 | `meteor_fall` | `arcane_mage` | Elementalist | IV | 4 / 4–3 | 1 | `ULTIMATE` | Pre: `arcane_beam` + Stage 2 & `>=2` Topic; Lv2: `>=3` Topic; Lv3: Stage 3 + `>=2` Reviewed |
| 25 | `fire_blade` | `shared` (`4` Heroes) | Elemental Spell | II | 2 / 2–1 | 1 | `MELEE_SLASH` | Starter (Burn 2–3T) |
| 26 | `frost_seal` | `shared` (`4` Heroes) | Elemental Spell | II | 2 / 3–2 | 1 | `GROUND_CAST` | Starter (Frost + Time Bonus `+4/+5/+6s`) |
| 27 | `thunder_strike` | `shared` (`4` Heroes) | Elemental Spell | III | 3 / 3–2 | 1 | `SKY_STRIKE` | Starter (Shield `2.0x–2.8x` + StunOnBreak) |

### 10.4. `10` Hồ sơ Hoạt ảnh (`ANIMATION_PROFILES` — P5-C)
1. `MELEE_SLASH` · 2. `DASH_STRIKE` (`pvfx-blink-dash`) · 3. `PROJECTILE` (tầm xa giữ nguyên `movedX=0`) · 4. `CHANNEL_BEAM` · 5. `GROUND_CAST` · 6. `SKY_STRIKE` · 7. `SHIELD_CAST` · 8. `SELF_HEAL` · 9. `MULTI_HIT` (rải số sát thương từng tick) · 10. `ULTIMATE`. Tất cả `10/10` đã đạt parity giữa Phaser 3 (`battle-scene.js`) và Canvas 2D Fallback (`raid-phaser-embed.js` với `?renderer=canvas`) và đều quay về `IDLE` với `activeTempObjects === 0`.

---

## Chapter 11 — Vocabulary Engine, Global Lexicon, Common Pool & Mastery Recall

1. **Nguyên tắc Hai Trục Độc Lập (`docs/P2_VOCABULARY_DESIGN.md`):**
   - **Trục 1 — CEFR (`A1..C2`, `null` nếu chưa xác minh):** Độ khó ngôn ngữ tổng quát.
   - **Trục 2 — IT Taxonomy (`35` Domains × `4` Tiers):** Phân loại chuyên ngành CNTT (`IT_PROG_FUND`, `IT_OOP`, `IT_NETWORKS`, `IT_BACKEND_API`, v.v.).
2. **Dữ liệu Từ vựng SQL Server Seed (`P2_VOCABULARY_AUDIT.md` & `sqlcmd` live):**
   - `9` Topics, `17` Sets (`16` English `2,096` từ + `1` Japanese `2` từ = `2,098` từ). Backend luôn lọc `language_code = 'en'` trong Lex Raid để từ tiếng Nhật không lọt vào trận.
3. **Offline English Lexicon & Common Pool (`lexicon-manifest.json`):**
   - **Global Lexicon (`english-words.txt`):** **`77,017`** từ (`SHA-256: 78be2d1a0deba7b555e46da427631f6b8eb6898c905e347929b68ee1d9f0bde7`), ghép từ `en-wl` (`76,993` từ `>= 3` chữ cái) + **`24`** từ 2 chữ cái whitelist (`AS`, `AT`, `BE`, `BY`, `DO`, `GO`, `HE`, `HI`, `IF`, `IN`, `IS`, `IT`, `ME`, `MY`, `NO`, `OF`, `ON`, `OR`, `OX`, `SO`, `TO`, `UP`, `US`, `WE`).
   - **Common Vocabulary Pool (`common-words.txt`):** **`2,789`** từ thông dụng (`SHA-256: f69c37ab74821f452ef1b0cffd57c21bf2861dba659add1d2362cf9032136ad9`), sinh bảng chữ cái đạt **100/100 seed khả giải** (`minCommon: 95`).
4. **Word Mastery Recall Integrity (`MasteryServiceImpl.java` & `account.js`):**
   - Bấm TTS (*Nghe phát âm*) chỉ tăng `pronunciationPlays`, hoàn toàn **không** cộng `uniqueReviewedWords` hoặc `masteredWords`.
   - Recall Challenge sinh `challengeId` (UUID), `options_json` (3 lựa chọn tiếng Anh ẩn đáp án đúng), thời hạn **5 phút**, đánh dấu `consumed_at` sau 1 lần dùng (single-use), và không bao giờ hạ cấp từ `MASTERED` khi đoán nhầm lần sau.

---

## Chapter 12 — Pixel UI Design System, Theme Tokens, Typography & Viewports

### 12.1. Hệ màu Semantic (`src/main/resources/FrontEnd/assets/css/theme.css`)
- **Daylight ("Sáng Ấm Cozy" — `[data-theme="daylight"]`):** Backdrop `#F3EEDC`, Card `#FFF7E6`, Accent Sage `#738F62`, Gold `#C4A16A`, Ink `#4D3927` (`9.4:1`–`10.1:1`).
- **Moonlight ("Tối Thư Giãn Cozy" — `[data-theme="moonlight"]`):** Backdrop `#212A34`, Card `#34424B`, Accent `#526B8A`, Ink Cream `#E6D7B7` (`7.6:1`–`10.7:1`), Muted Sage `#A9C0AC` (`5.5:1`). Các tấm gỗ `.pixel-panel-wood` (`#352317`) và thẻ `#faebd2` giữ nguyên độ nét, không bị filter đảo màu.
- **Combat Arena Lock (`[data-theme="combat"]`):** `/app/minigame` tự khóa vào `combat` mà không ghi đè lựa chọn `localStorage('glp.theme')` của người dùng khi quay về 8 trang khác (`theme-system.js`).
- **Tương phản đã kiểm toán:** `audit_contrast_chromium.js` đạt **`issues=0`** trên cả 9 trang + toàn bộ 6 tab Character Hall.

### 12.2. Typography Stack (`P4B_TYPOGRAPHY_RESEARCH.md`)
- `--font-pixel: 'Silkscreen', monospace`: Nhãn thương hiệu ASCII, HUD, Turn, Timer, Combo, Board Tiles, Badge ngắn.
- `--font-display` / `--font-body: 'Be Vietnam Pro', system-ui, sans-serif`: Tiêu đề tiếng Việt, nút CTA, giải thích nghĩa, mặt trước thẻ Volcard (`fitFlashWord()` giữ `white-space: normal`, không `ellipsis`).
- `--font-mono: 'JetBrains Mono', 'VT323', monospace`: Code Puzzle và số liệu cần phân biệt `O0`/`I1l`/`rn`.

### 12.3. Trang Giao diện (`10` HTML) & `9` Viewports Nghiệm thu
- **7 Trang Indexable SEO:** `/` (`home.html`), `/app/minigame`, `/app/volcard`, `/app/quiz`, `/app/memory`, `/app/speed-math`, `/app/code-puzzle`.
- **3 Trang `noindex, nofollow`:** `/app/account` (6 Tabs: Heroes & Avatar, Skill Tree, Spellbook & Dummy, Loadout 4+1, Chapter Map, Word Mastery), `/app/auth`, `/app/typography` (`typography-specimen.html`).
- **6 Tab Character Hall (`account.html`):** Heroes & Avatar, Skill Tree, Spellbook & Dummy (đặt Training Dummy tách biệt), Loadout (`4+1`), Chapter Map (Stage `1..5`), Word Mastery Recall.
- **`9/9` Viewports kiểm chứng trên Chromium không vỡ/overflow:** `320x568`, `360x740`, `390x844`, `412x915`, `430x932`, `768x1024`, `1024x768`, `1366x768`, `1440x900` (và `1920x1080`). Canvas trận đấu dùng `960x360` (`groundY = 302`) với `position: absolute; inset: 0; object-fit: contain`.

---

## Chapter 13 — Visual Assets, Third-Party Licenses & Backlog Exclusions

| Bộ Tài nguyên | Số lượng Tích hợp | Phân loại Giấy phép | Bắt buộc Attribution / Ràng buộc |
| :--- | :---: | :--- | :--- |
| **Pixel Art Waterfall v1.0** | `2` files | Permitted w/ Attribution | Ghi công bắt buộc: **`Waterfall pixel art by Burcu Sak`** |
| **Kenney Pixel UI (`9-Slice/Ancient`)** | `8` slices | **CC0 1.0 Public Domain** | Miễn phí thương mại/cá nhân |
| **Sword Slash Pixel FX v1** | `3` files | **CC0 1.0 Public Domain** | Đính kèm clean sheet + wav |
| **Tiny Pixel FX Vol.1** | `15` sheets | **CC0 1.0 Public Domain** | 32x32 8-frame effects |
| **Ansimuz Worlds** (`Tall Forest`, `Mountain Dusk`, `GothicVania`) | World layers | **CC0 / Public Domain** | Dùng cho `world-environment.js` |
| **PVFX Foundry (P5)** | `12` sheets | **CC0 1.0 Public Domain** | Beams, runes, shields, meteor (`assets/effects/vfx/p5/pvfx-*.png`) |
| **Byte Progression Kit (P5)** | `13` textures | **CC-BY-4.0** | Ghi công: **`"Byte Progression Kit" by Oğuzhan Girgin (CC-BY-4.0)`** |
| **Kibyra Fantasy UI Pack** | `30` icons | Free Project Use | Cấm phân phối lại raw pack |
| **Mira Forge Fire/Projectiles/Spells** | `6` (P4-B.2) + `12` (P5) | Free Project Use | Non-AI procedural; cấm phân phối lại raw pack |
| **Top-Down Monsters LITE v1** | `slime`, `skeleton` | Free Project Use | Cấm bán lại pack / NFT |
| **Free Arcane Mage v1.1 (NightCat)** | `9` strips (`210x180`, anchor `105,166`) + `1` portrait | Free/Commercial Game Use | Bảo toàn `AI_DISCLOSURE.txt`; cấm phân phối riêng lẻ raw sprite |
| **Questwood Pixel UI v1.2** | `16` textures | Permitted Project Use | Bảo toàn AI-assisted disclosure |
| **Backlog Đã Cô Lập (`UI Extra/`)** | `428` Tiny Swords + `monk` + `rogue` | `LICENSE_PENDING` / `BACKLOG` | `.gitignore` & `.vercelignore` chặn tuyệt đối không commit/deploy |

Tổng kiểm toán đĩa gần nhất (P5.1 `check_case_sensitivity.py`): **`544`** file asset on disk, **`134`** URL trong Phaser config, **`0` missing**, **`0` case mismatches**.

---

## Chapter 14 — AI Agent Pack, Skills, Rules & Prompt Inventory

Toàn bộ cấu hình Agent & Skill của dự án nằm tập trung trong thư mục **`Agent & Skill/`** (lưu ý: `MASTER_AGENT.md` **không tồn tại** trong repo; các thư mục `.claude/`, `.gemini/`, `.github/` **không tồn tại** ở root repository mà chỉ nằm dưới `Agent & Skill/`).

> **Phân biệt Kỹ thuật Quan trọng cho AI Mới:** Các file `.agents/`, `.claude/`, `.gemini/` trong `Agent & Skill/` là **bộ hướng dẫn/vai trò cục bộ của repository** (đọc và áp dụng tuần tự làm checklist chuyên môn), **không phải** registered `TypeName` của runtime subagent Antigravity (`self`, `research`, `browser`, v.v.).

### 14.1. Antigravity Pack v2 (`Agent & Skill/.agents/`)
- **6 Project Rules (`.agents/rules/`):**
  1. `00-safety-boundaries.md` — Ranh giới bất biến: không thay thế stack, không phá gameplay/DB hiện hành.
  2. `10-pixel-mobile-ui.md` — UI pixel, mobile battle no-scroll, tap targets `>= 40px`.
  3. `20-phaser-animation.md` — Pivot/feet anchor, animation FSM, Canvas 2D fallback parity.
  4. `30-spring-sqlserver.md` — Quy tắc Spring Boot, JPA locking, SQL Server an toàn & bảo mật.
  5. `40-skill-supply-chain.md` — Chặn cài skill/MCP ngoài luồng chưa kiểm tra.
  6. `50-git-workflow.md` — Quy tắc commit/nhánh sạch sẽ.
- **4 Antigravity Role Agents (`.agents/agents/`):** `mobile-battle-tester.md`, `phaser-3-sprite-investigator.md`, `pixel-layout-auditor.md`, `sqlserver-backend-reviewer.md`.
- **6 Antigravity Skills (`.agents/skills/*/SKILL.md`):** `mobile-battle-viewport`, `phaser3-sprite-alignment`, `pixel-design-review`, `safe-sqlserver-changes`, `vetted-skill-install`, `visual-regression-browser`.

### 14.2. Gemini CLI & Claude Code Pack v1 (`Agent & Skill/.gemini/` & `.claude/`)
- **6 Role Agents:** `english-it-curriculum.md`, `mobile-game-ux.md`, `pixel-ui-director.md`, `qa-release-guardian.md`, `spring-architecture-devops.md`, `sprite-animation-engineer.md`.
- **7 Skills:** `cefr-it-lexicon`, `game-e2e-accessibility`, `learning-combat-loop`, `mobile-word-battle`, `phaser-sprite-pivots`, `pixel-visual-system`, `spring-docker-vercel`.

### 14.3. Prompts & Scripts trong Pack
- **Prompts (`Agent & Skill/prompts/`):** `MASTER_PROMPT.md`, `PHASE_0_PIXEL_UI.md`, `ANTIGRAVITY_P0_START.md`.
- **Scripts (`Agent & Skill/scripts/`):** `audit_pixel_assets.py`, `check_dom_refs.py`, `chromium_p4b_acceptance.js`, `chromium_p4b2_acceptance.js`, `playwright_p0_acceptance.js`, `test_p0_verification.py`, `validate_antigravity_pack.py`.

---

## Chapter 15 — Local Environment Setup, Runbooks & Tooling Scripts

### 15.1. Biến Môi trường Chuẩn (KHÔNG lưu giá trị thật trong Git/Docs)

| Biến Môi trường | Mục đích | Giá trị Mẫu / Placeholder |
| :--- | :--- | :--- |
| `SPRING_DATASOURCE_URL` | Chuỗi JDBC tới SQL Server | `jdbc:sqlserver://localhost:1433;databaseName=GamifiedLearningPlatform_P6_Test;encrypt=false;trustServerCertificate=true` |
| `SPRING_DATASOURCE_USERNAME` | Login SQL Server (test hoặc dev) | `CONFIGURE_IN_ENVIRONMENT` |
| `SPRING_DATASOURCE_PASSWORD` | Mật khẩu DB cục bộ | `REPLACE_WITH_LOCAL_SECRET` |
| `APP_JWT_SECRET` | Khóa bí mật ký HS256 JWT (`>= 32` chars) | `REPLACE_WITH_LOCAL_SECRET` |
| `APP_CORS_ALLOWED_ORIGINS` | Danh sách Origin cho phép gọi API | `http://localhost:8080,http://127.0.0.1:8080` |
| `SPRING_PROFILES_ACTIVE` | Profile Spring (`dev` / `prod`) | `dev` |

### 15.2. Lệnh Chạy & Kiểm thử Chuẩn (Windows PowerShell)

```powershell
# 1. Chạy Java Mockito + JWT Unit Suite (không cần kết nối DB)
.\mvnw.cmd test "-Dtest=*ServiceTest,*ProgressionTest,*GlobalLexiconTest,*CombatTest,JwtSecurityTest"

# 2. Chạy Live SQL Server + HTTP Integration Test (cần set SPRING_DATASOURCE_* & APP_JWT_SECRET trỏ vào P6_Test)
.\mvnw.cmd test "-Dtest=MainTests,P61SqlServerIntegrationTest"

# 3. Chạy Kiểm tra Tĩnh & An toàn Repo
python src\main\resources\tools\test_p4b_verification.py
python src\main\resources\tools\check_case_sensitivity.py
python src\main\resources\tools\git_security_scanner.py

# 4. Chạy Static Preview Server (port 8080 mặc định) & Kiểm định Trình duyệt / SEO / Contrast
node preview-server.js
node src\main\resources\tools\verify_seo.js
node src\main\resources\tools\audit_contrast_chromium.js
node "Agent & Skill\scripts\chromium_p4b2_acceptance.js"
```

> **Ghi chú E2E Full-Stack (`ISSUE-QA-002`):** Hai script `verify_p61_fullstack_e2e.js` (kiểm thử Spring Boot + SQL Server + 2 Chrome contexts) và `verify_live_prod.js` (probe Production `demo-static`) hiện nằm ở thư mục scratch cục bộ ngoài Git cho tới khi được chuyển vào repo ở `P6.2`. Để verify `ISSUE-PROD-001` ở `P6.2`, cần bổ sung unit test trong `JwtSecurityTest` kiểm tra từ chối khởi động profile `prod` khi `APP_JWT_SECRET` rỗng hoặc `< 32` ký tự.

### 15.3. Kho Công cụ Kiểm định (`20` scripts trong `src/main/resources/tools/`)
`audit_assets.py`, `audit_contrast_chromium.js`, `audit_p5_assets.py`, `audit_ui_extra.py`, `audit_vocabulary_db.py`, `build_common_vocab.py`, `build_en_wl_lexicon.py`, `check_case_sensitivity.py`, `curate_p4b2_assets.py`, `generate_portraits.py`, `git_security_scanner.py`, `optimize_logo.py`, `probe_deployment.py`, `smoke_check.py`, `test_p4b_verification.py`, `test_security_scanner.py`, `test_typography.py`, `test_vocabulary_importer.py`, `verify_seo.js`, `vocabulary_importer.py`.

---

## Chapter 16 — Git Workflow, Branching, Vercel Hosting & Technical SEO

### 16.1. Nhánh Git Hiện có & Quy chuẩn
- **`main`:** Nhánh gốc lịch sử.
- **`feature/p4b3-rpg-combat-learning`:** Nhánh tích hợp & phát hành **duy nhất** đang dùng cho P4-B.3, P5, P5.1, P6, P6.1 và Handover này.
- Các nhánh lịch sử được giữ tham chiếu: `feature/p1-pixel-rpg-java21`, `feature/p2-vocabulary-cefr-it`, `feature/p3-rpg-progression`, `feature/p4-vercel-preview`, `feature/p4b-fantasy-pixel-redesign`, `feature/p4b2-kingdom-of-words`.
- **Commit Convention:** `<type>(<scope>): <description>` (ví dụ `feat(security): ...`, `fix(p6.1): ...`, `docs(handover): ...`). Trước mỗi lần commit bắt buộc chạy `python src\main\resources\tools\git_security_scanner.py` và `git diff --check`.

### 16.2. Vercel Deployment & Technical SEO (`src/main/resources/FrontEnd/vercel.json`)
- **Domain Canonical:** `https://gamified-learning-platform-sandy.vercel.app`.
- **Production Guard (`demo-static`):** Deployment ID ổn định ở P4-B.3 (`dpl_HsUgDxCtZ6TkdBKsadrYqRD8PR2m`, rollback `dpl_6Y5RBeGt29g2QvEU59ccvvFa2kPk`) và bản P5.1 đang live (`build-info.json` `codeCommit: "5906f12"`, `mode: "demo-static"`).
- **Routing & 404 Cleanliness:** `/app` và `/app/` redirect `permanent: true` về `/`. Tuyệt đối không dùng catch-all `* -> home.html` vì `/api/**` cần trả về HTTP `404` thật để kích hoạt Preview Fallback trong `api.js`. Các đường dẫn không tồn tại trả về HTTP `404` kèm `404.html`.
- **SEO Matrix:**
  - `sitemap.xml` chứa `7` URL indexable công khai.
  - `robots.txt` cấu hình `Allow: /` để bot đọc được `<meta name="robots" content="noindex, nofollow">` trên `/app/account`, `/app/auth`, `/app/typography`.
  - Mọi trang indexable có `canonical`, OpenGraph (`og-preview.png` 1200×630), Twitter Card và JSON-LD Schema.org.

---

## Chapter 17 — Quality Assurance Ledger & Verification Evidence Matrix

| Hạng mục Kiểm thử | Lần chạy mới nhất | Kết quả Thực tế Quan sát | Phân loại Bằng chứng |
| :--- | :---: | :--- | :---: |
| **Java Unit + JWT Security Suite** (`*ServiceTest,*ProgressionTest,*GlobalLexiconTest,*CombatTest,JwtSecurityTest`) | P6.1 (`2026-11-28`) | **`41/41` PASS**, `0` failures, `0` skipped | `UNIT PASS` |
| **SQL Server & HTTP Auth Integration** (`MainTests`, `P61SqlServerIntegrationTest`) | P6.1 (`2026-11-28`) | **`2/2` PASS** trên `GamifiedLearningPlatform_P6_Test` (JWT `401/403`, 4-thread `UPDLOCK`, 5-wave, `cast-skill` `actionId`, Recall UUID/expiry/single-use) | `SQL INTEGRATION PASS` + `HTTP INTEGRATION PASS` |
| **T-SQL Up / Rollback / Idempotent** (`P6_1_MIGRATION_*.sql`) | P6.1 (`2026-11-28`) | `Up -> Rollback -> Up -> Up` exit code `0` trên `P6_Test`; bảo toàn `159` `raid_sessions` gốc | `SQL INTEGRATION PASS` (trên `P6_Test`) |
| **Static Verification & Case Map** (`test_p4b_verification.py`, `check_case_sensitivity.py`) | P6.1 (`2026-11-28`) | **`43/43` PASS**, `544` files on disk, `134` Phaser URLs, `0` missing, `0` case mismatch | `STATIC PASS` |
| **Local Full-Stack Chromium E2E** (`verify_p61_fullstack_e2e.js` @ `127.0.0.1:18080`) | P6.1 (`2026-11-28`) | Context 1 nâng `knight_slash Lv2` (`3->2 SP`) + Stage 1 `BACKEND_CONNECTED`; Context 2 re-login đọc từ SQL Server vẫn giữ `2 SP` & `Lv 2` | `LOCAL E2E PASS` |
| **Extended Chromium 27 Skills & 10 Profiles** (`chromium_p4b2_acceptance.js`) | P5.1 (`2026-11-27`) | **`Total failures: 0`**, `27/27` skills scale `Lv1->3`, `10/10` Canvas profiles, `activeTempObjects = 0` qua 5 trận liên tiếp | `BROWSER PASS` |
| **Scoped Contrast Audit** (`audit_contrast_chromium.js`) | P5.1 (`2026-11-27`) | **`issues = 0`** cả Daylight, Moonlight (gồm 6 tab `/app/account`) và Combat | `BROWSER PASS` |
| **Technical SEO & Routing** (`verify_seo.js`) | P5.1 (`2026-11-27`) | `11` routes + `sitemap` + `robots` + `404` + JSON-LD + `og:image` hợp lệ | `HTTP PASS` |
| **Vercel Live Production Probe** (`verify_live_prod.js`) | P6.1 (`2026-11-28`) | HTTP `200`, `codeCommit: 5906f12`, `failedAssets: 0`, Stage Guard & Demo Hall ổn định | `PRODUCTION VERIFIED` (`DEMO_STATIC`) |
| **Original DB Migration & Public Backend Prod** | `2026-11-28` | Chưa chạy trên `GamifiedLearningPlatform` gốc & chưa deploy Spring Boot công khai | **`NOT TESTED` / `BLOCKED`** |

---

## Chapter 18 — Source-of-Truth Discrepancies & Parity Audits

AI Agent mới bắt buộc lưu ý **6 sai lệch đã phát hiện** giữa tài liệu cũ và thực tế code/DB để không suy diễn sai:

| # | Mục so sánh | Tài liệu cũ nói gì | Thực tế Verified (`2026-11-28`) | Nguồn Đúng (Source of Truth) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | **Số bảng trong DB gốc `GamifiedLearningPlatform`** | `docs/P6_DATABASE_AUDIT.md` ghi `55` base tables | Truy vấn trực tiếp `INFORMATION_SCHEMA.TABLES` qua `sqlcmd -E` trả về **`57` base tables** (`56` + `sysdiagrams`) và `64` trên `GamifiedLearningPlatform_P6_Test` | Output `sqlcmd` trực tiếp |
| 2 | **Số lượng kỹ năng RPG** | `docs/P5_SKILL_DESIGN.md` ghi `22 Active Skills` ở tiêu đề mục 3 | Thực tế `RpgCatalogRegistry.java` & `raid-registry.js` định nghĩa tổng cộng **`27` kỹ năng** (`22` chiêu chính các nhánh Hero + `1` `earthbreaker` + `1` `lexical_judgment` + `3` shared Elemental Spells `fire_blade`, `frost_seal`, `thunder_strike`) | `RpgCatalogRegistry.java` & `raid-registry.js` |
| 3 | **Sát thương Core Word Strike** | P5 yêu cầu parity `>= 55` | Backend `LexRaidBalanceConfig.computeCoreWordDamage` tính **`max(55, max(configuredBonus, len*10))`**, còn Frontend `minigame.js:1840` Preview Mode tính **`Math.max(45, metrics.totalDamage + 24)`** (lệch ngưỡng sàn `45` vs `55`) | `LexRaidBalanceConfig.java` vs `minigame.js` (`ISSUE-COMBAT-002`) |
| 4 | **Bảng Chapter Rules & Stages** | `combat-balance.js` định nghĩa timer `chapterRules` cho Chapters `1..4` | `raid-registry.js` có `5` Chapter Stages (`1..5`, Stage 5 dùng fallback rule Chapter 4+), còn SQL Server `dbo.stages` có **`20` rows** (`stage_id = 1..6, 8..21`, khuyết ID `7`) | `dbo.stages` & `raid-registry.js` (`ISSUE-STAGE-001`) |
| 5 | **Vị trí thư mục `.agents`/`.claude`/`.gemini`** | `README_VI.md` hướng dẫn copy ra thư mục gốc project | Trong repo hiện tại, các thư mục này chỉ nằm bên trong **`Agent & Skill/`**, chưa copy ra repo root | File tree thực tế repo |
| 6 | **Monster Traits Wave 1–4** | `encounter-registry.js` dùng pool ngẫu nhiên ở Practice & áp 11 `MONSTER_TRAITS` | `LexRaidServiceImpl.buildEncounterRoster` dùng 4 quái Wave cố định (`WAVE_SCOUT`, `WAVE_ACOLYTE`, `WAVE_WARDEN`, `WAVE_ELITE`) trước Boss Wave 5 | `LexRaidServiceImpl.java` (`ISSUE-COMBAT-001`) |

---

## Chapter 19 — Open Issues, Risks & Technical Debt Register (`ISSUE-*`)

| Issue ID | Severity | Lĩnh vực | Mô tả & Bằng chứng | Hướng xử lý Đề xuất |
| :--- | :---: | :---: | :--- | :--- |
| **`ISSUE-PROD-001`** | **HIGH** | Security | `JwtTokenService.deriveKey` sinh ngẫu nhiên `SecureRandom` key nếu `app.security.jwt-secret` trống -> mọi token mất hiệu lực khi restart và mất kiểm soát ở profile `prod` | Thêm fail-fast validation (`@PostConstruct` hoặc `Environment`) từ chối khởi động `prod` nếu `APP_JWT_SECRET` thiếu hoặc `< 32` ký tự |
| **`ISSUE-PROD-002`** | **HIGH** | Infra | Vercel chỉ host static demo (`5906f12`); Backend + SQL Server mới chạy ở `127.0.0.1` | Chọn hạ tầng cloud (Azure App Service/Container + Azure SQL hoặc VPS Docker), cấu hình TLS & `APP_CORS_ALLOWED_ORIGINS` |
| **`ISSUE-DB-001`** | **HIGH** | Database | `P6_1_MIGRATION_ROLLBACK.sql` dùng `DROP TABLE` và khôi phục `CK_word_submit_events_word_type` không có `'GLOBAL'` — sẽ mất dữ liệu hoặc lỗi constraint nếu chạy sau khi có user thật | Chỉ dùng Rollback cho test/recovery khẩn cấp sau khi archive; với Prod thật dùng forward-fix migration |
| **`ISSUE-DB-002`** | **MED** | Database | DB gốc `GamifiedLearningPlatform` vẫn ở schema P0–P3 (`57` bảng), chưa chạy `P6_1_MIGRATION_UP.sql` | Chạy `BACKUP COPY_ONLY` + `P6_1_MIGRATION_UP.sql` lên DB gốc ngay trước khi go-live Backend thật |
| **`ISSUE-COMBAT-001`** | **MED** | Gameplay Parity | Frontend `encounter-registry.js` có 11 Monster Traits + damage modifiers chưa chạy đồng bộ trong `LexRaidServiceImpl` Wave 1–4 | Cổng hóa trait modifiers vào `LexRaidServiceImpl` ở P7 nếu muốn Campaign online có full trait parity |
| **`ISSUE-COMBAT-002`** | **LOW** | Gameplay Parity | Sàn Core damage Preview Mode `minigame.js:1840` (`45`) lệch Backend `LexRaidBalanceConfig` (`55`) | Đồng bộ `Math.max(55, ...)` trong `minigame.js` để thống nhất cảm giác đánh giữa Demo và Server |
| **`ISSUE-STAGE-001`** | **MED** | Data Sync | `dbo.stages` có `20` rows (`1..6, 8..21`), trong khi Character Hall `CHAPTER_STAGES` hiện hiển thị `5` Chapters | Quy hoạch mapping giữa `20` DB stage IDs và UI Chapter Map (`Chapter 1..5` + Bonus/Chapters `6..12`) |
| **`ISSUE-QA-001`** | **LOW** | Automation | Hiện chưa có GitHub Actions CI tự động chạy `mvnw test`, `test_p4b_verification.py`, `check_case_sensitivity.py`, `git_security_scanner.py` trên mỗi PR | Bổ sung workflow CI tĩnh (không cần DB thật cho Unit + Static checks) |
| **`ISSUE-QA-002`** | **MED** | Repo Hygiene | Hai script E2E mới nhất (`verify_p61_fullstack_e2e.js`, `verify_live_prod.js`) nằm ở thư mục scratch Antigravity ngoài Git | Dọn bỏ giá trị cứng local và đưa vào `src/main/resources/tools/` hoặc `Agent & Skill/scripts/` ở phase dọn repo kế tiếp |
| **`ISSUE-ASSET-001`** | **LOW** | Licensing | `UI Extra/` chứa `428` file chưa rõ license (`monk`, `rogue` vẫn bị khóa ngoài game) | Giữ nguyên `.gitignore`; chỉ mở Hero mới khi có gói asset có `LICENSE` rõ ràng |

---

## Chapter 20 — Release Gates & Post-P6.1 Roadmap

| Giai đoạn | Mục tiêu Trọng tâm | Entry Criteria | Exit Gates Bắt buộc |
| :--- | :--- | :--- | :--- |
| **P6.2 — Prod Readiness Hardening** | Khắc phục `ISSUE-PROD-001` (JWT secret fail-fast), đồng bộ `ISSUE-COMBAT-002`, chuyển E2E scripts vào repo (`ISSUE-QA-002`), thiết lập CI Unit+Static (`ISSUE-QA-001`) | Hiện trạng P6.1 PASS (`1133db3`) | Spring Boot `prod` profile fail-fast nếu thiếu secret; `mvnw test` + static CI PASS |
| **P6-Prod — Public Backend Go-Live** | Host Spring Boot + SQL Server production; chạy `P6_1_MIGRATION_UP.sql` trên DB production sau `BACKUP COPY_ONLY`; kết nối Vercel Frontend tới API Gateway TLS | Quyết định hạ tầng Cloud & `ISSUE-PROD-001` xong | Full-stack Chromium E2E trên staging/prod PASS, `401/403` ownership verified, zero downtime DB |
| **P7 — Rich Combat Parity & Chapters 6+** | Chuyển 11 Monster Traits sang Backend Authoritative; mở rộng Chapter Map khớp với `dbo.stages` (`20` stages) | P6-Prod ổn định | Parity test Frontend Demo = Server Authoritative `100%` |
| **P8 — Adaptive Learning & Analytics** | Spaced Repetition System (SRS) dựa trên `user_word_mastery`, dashboard phân tích CEFR & IT Domains yếu | P6-Prod có dữ liệu `mastery_recall_challenges` | Recall retention metrics & anti-farm telemetry PASS |
| **P9 — Social / Seasonal / Hero mới** | Cân nhắc thêm Hero mới (chỉ khi có asset đủ license) & Bảng xếp hạng mùa giải dựa trên `vw_latest_ranked_scores` | Audit license clean (`0` `LICENSE_PENDING`) | Performance & Security Audit PASS |

---

## Chapter 21 — AI Engineering Rules & Verification Evidence Policy

1. **Nguyên tắc Đọc Ít – Đọc Đúng (`Agent & Skill` + Antigravity Guidelines):** Tìm vị trí bằng search trước, chỉ đọc phạm vi dòng cần sửa; không đọc lại từ vựng thô (`english-words.txt`), vendor (`phaser.min.js`), hoặc `UI Extra/`.
2. **Không Sửa Lịch sử & Nhánh Git:** Tuyệt đối không tạo nhánh mới, không `git push --force`, không xóa các file `docs/` cũ, không sửa DB gốc `GamifiedLearningPlatform` khi chưa có lệnh phê duyệt tường minh.
3. **Không Vờ Chạy Test (Anti-Hallucination):**
   - `STATIC PASS` (regex/Python) không bao giờ được gọi là `BROWSER PASS`.
   - Mockito test không bao giờ được gọi là `SQL INTEGRATION PASS`.
   - Local E2E (`127.0.0.1`) không bao giờ được báo cáo là `PRODUCTION VERIFIED` cho Backend.
4. **Quy tắc Cài Skill / Tool Ngoài (`40-skill-supply-chain.md`):** Không tự tải/cài skill hay MCP bên thứ ba mà chưa kiểm tra mã nguồn và xin phép người dùng.

---

## Chapter 22 — Prompt Engineering Playbook cho dự án Lex Raid

### 22.1. Mẫu Prompt — Backend & SQL Server Task
```text
Đọc MASTER_HANDOVER.md (Chapters 04, 07, 08, 18, 19) và Agent & Skill/.agents/rules/30-spring-sqlserver.md.
Nhánh hiện tại: feature/p4b3-rpg-combat-learning (không tạo nhánh mới).
Mục tiêu: [MÔ TẢ TASK BACKEND/DB].
Ràng buộc: Không sửa DB gốc GamifiedLearningPlatform; mọi thay đổi DDL phải có Up + Rollback idempotent thử trên GamifiedLearningPlatform_P6_Test; mọi endpoint session/user phải kiểm tra SecurityPrincipalUtils + PESSIMISTIC_WRITE khi chạm wallet/state.
Kiểm chứng bắt buộc: mvnw.cmd test (Unit + P61SqlServerIntegrationTest) và phân loại bằng chứng rõ ràng.
```

### 22.2. Mẫu Prompt — Frontend / Phaser / Pixel UI Task
```text
Đọc MASTER_HANDOVER.md (Chapters 09, 10, 12, 13, 18) và rules 10-pixel-mobile-ui.md + 20-phaser-animation.md.
Mục tiêu: [MÔ TẢ TASK UI / PHASER].
Ràng buộc: Giữ nguyên Vanilla JS + Phaser 3; không chạm UI Extra/; giữ fit viewport 9/9 từ 320x568 tới 1920x1080; giữ 0 lỗi tương phản cả Daylight, Moonlight và Combat; đồng bộ Canvas 2D fallback (?renderer=canvas).
Kiểm chứng bắt buộc: test_p4b_verification.py, check_case_sensitivity.py, audit_contrast_chromium.js và chromium_p4b2_acceptance.js.
```

---

## Chapter 23 — Security, Secret Hygiene & Production Guardrails

1. **Secret Scan Bắt buộc:** Trước mọi `git commit` / `git push`, chạy `python src\main\resources\tools\git_security_scanner.py` và `git diff --check`. Không bao giờ đưa password SQL (`sa` hay `lexraid_p6_test`), JWT key, `.env`, `.bak`, hoặc email/credential cá nhân vào repo hay Markdown.
2. **Bảo vệ Database Gốc:** Kết nối dev/test chỉ trỏ về `GamifiedLearningPlatform_P6_Test` với user đặc quyền riêng (`lexraid_p6_test`) chỉ trên DB test; luôn tạo `BACKUP DATABASE ... WITH COPY_ONLY` + `RESTORE VERIFYONLY` trước mọi thao tác schema.
3. **Bảo vệ Vercel Production:** `demo-static` phục vụ người dùng công khai với zero PII/zero DB exposure. Khi tích hợp API thật ở `P6-Prod`, bắt buộc xử lý `ISSUE-PROD-001` (fail-fast `APP_JWT_SECRET`), khóa `APP_CORS_ALLOWED_ORIGINS` về đúng `https://gamified-learning-platform-sandy.vercel.app`, và bật HTTPS/TLS đầu cuối.

---

## Chapter 24 — Troubleshooting Guide (SQL Server, JWT, Phaser, Vercel, Contrast)

| Triệu chứng Lỗi | Nguyên nhân Đã Gặp Thực tế | Cách Khắc phục Chuẩn |
| :--- | :--- | :--- |
| `ErrorCode: 18456 Login failed` khi chạy `MainTests` | Chưa export `SPRING_DATASOURCE_PASSWORD` hoặc kết nối sai DB name | Kiểm tra `MSSQL$SQL2022` running (`port 1433`), set đủ `SPRING_DATASOURCE_*` trong env tạm, **không** reset pass `sa` |
| `LazyInitializationException` khi ký JWT lúc `/login` | `User.role` là `LAZY` và `spring.jpa.open-in-view=false` | Đã fix trong `JwtTokenService.generateTokenWithTtl` bằng `Hibernate.isInitialized(user.getRole())` |
| `CHECK constraint CK_board_snapshots_reason_code` conflict | Code truyền `"SESSION_START"` thay vì tập cho phép DB (`'INITIAL'`, `'POST_SUBMIT'`, `'MANUAL_SAVE'`, `'POST_BOSS_ACTION'`, `'POST_REFILL'`) | Chỉ ghi `'INITIAL'`, `'POST_SUBMIT'`, `'MANUAL_SAVE'` trong `LexRaidServiceImpl` |
| `CHECK constraint CK_user_loadouts_unit` hoặc `CK_word_submit_events_word_type` | Thiếu `'ARCANE_MAGE'` hoặc `'GLOBAL'` trên DB cũ | Chạy `P6_1_MIGRATION_UP.sql` trên DB test (hoặc map `word_type="NORMAL"` khi tương thích legacy) |
| Sprite bị cắt chân trên `768x1024` / `1024x768` hoặc Archer/Mage đi vào cận chiến | CSS Grid không giữ aspect ratio `960:420` hoặc thiếu check `isRanged` trong Animation Profile | Giữ `position: absolute; inset: 0; object-fit: contain` và kiểm tra `ANIMATION_PROFILES[profile].isRanged` trong `battle-scene.js` |
| API Vercel fallback báo `SyntaxError: JSON.parse` | Rewrite catch-all trả `home.html` (`200`) cho `/api/**` | Giữ `src/main/resources/FrontEnd/vercel.json` không có wildcard `* -> home.html` |
| Từ `Silkscreen` bị vỡ dấu tiếng Việt / chữ Flashcard bị `...` | Dùng `Silkscreen` cho chữ tiếng Việt hoặc dùng `text-overflow: ellipsis` | Tách `Be Vietnam Pro` cho tiêu đề/Volcard và dùng `fitFlashWord()` với `white-space: normal` |

---

## Chapter 25 — New AI Agent Onboarding Checklist

Một AI Agent mới tiếp nhận dự án cần làm đúng `6` bước sau trước khi viết dòng code đầu tiên:

1. **Đọc ngữ cảnh cốt lõi:** Đọc trọn vẹn `MASTER_HANDOVER.md` này, sau đó đọc thêm `docs/CURRENT_STATE.md` và `docs/TASK_TRACKER.md` nếu cần chi tiết phụ lục.
2. **Xác nhận trạng thái Git:** Chạy `git status --short`, `git branch -a`, `git log -n 5 --oneline` — xác nhận đang ở `feature/p4b3-rpg-combat-learning` và sạch sẽ.
3. **Đọc quy tắc theo phạm vi:** Chỉ đọc rule tương ứng trong `Agent & Skill/.agents/rules/` (`10-*`, `20-*`, `30-*`, `40-*`, `50-*`) và các file code mục tiêu liệt kê ở Chapter 06.
4. **Kiểm tra Môi trường:** Chạy `mvnw.cmd test "-Dtest=*ServiceTest,*ProgressionTest,*GlobalLexiconTest,*CombatTest,JwtSecurityTest"` và `python src\main\resources\tools\test_p4b_verification.py` để xác nhận baseline xanh.
5. **Kiểm tra ranh giới DB & Prod:** Không chạm `GamifiedLearningPlatform` (57 bảng gốc) và không deploy đè Vercel `demo-static` nếu nhiệm vụ chỉ là phát triển local.
6. **Báo cáo trung thực:** Gắn đúng nhãn chứng nhận từ Bảng Evidence Taxonomy đầu tài liệu cho mọi kết quả.

---

## Chapter 26 — Ready-to-Use AI Handover Prompt (Copy-Paste)

Sao chép nguyên văn đoạn sau để khởi tạo phiên làm việc cho một AI mới (ChatGPT / Claude / Gemini / Antigravity):

```text
Bạn đang tiếp quản dự án Gamified Learning Platform — Lex Raid ("Kingdom of Words") tại repository GitHub Mky0611/GamifiedLearningPlatform, nhánh duy nhất `feature/p4b3-rpg-combat-learning`.

Bước 1: Đọc toàn bộ file `MASTER_HANDOVER.md` ở thư mục gốc repository trước khi đọc code hoặc đề xuất kiến trúc.
Bước 2: Tóm tắt nhanh hiện trạng sau Phase P6.1 (Unit 41/41 PASS, Live SQL + HTTP Auth IT 2/2 PASS trên `GamifiedLearningPlatform_P6_Test`, Static 43/43 PASS, Local E2E BACKEND_CONNECTED PASS, Vercel Production giữ `demo-static` `5906f12`, Database gốc `GamifiedLearningPlatform` 57 bảng được bảo toàn) và liệt kê các Open Issues (`ISSUE-PROD-001`, `ISSUE-PROD-002`, `ISSUE-DB-001/002`, `ISSUE-COMBAT-001/002`, `ISSUE-QA-002`).
Bước 3: Tuân thủ tuyệt đối các ranh giới: không rewrite sang React/Next.js, không bỏ SQL Server, không reset pass `sa`, không tạo nhánh Git mới, không sửa DB gốc khi chưa có lệnh phê duyệt, luôn chạy `git_security_scanner.py` trước commit, và phân biệt rạch ròi `STATIC PASS` / `UNIT PASS` / `SQL INTEGRATION PASS` / `BROWSER PASS` / `PRODUCTION VERIFIED` / `NOT TESTED`.

Nhiệm vụ tiếp theo của bạn là: [ĐIỀN MỤC TIÊU CỤ THỂ — ví dụ P6.2 Hardening: xử lý ISSUE-PROD-001, ISSUE-COMBAT-002, ISSUE-QA-002].
```

---

## Chapter 27 — Document Maintenance Policy & Ownership

- **Chủ sở hữu & Phê duyệt cuối:** Chủ repository `Mky0611`.
- **Sự kiện Bắt buộc Cập nhật `MASTER_HANDOVER.md`:**
  1. Hoàn tất một Phase hoặc bản sửa nóng thay đổi schema DB, REST API contract, Hero/Skill catalog hoặc chế độ Production (`demo-static` -> `BACKEND_CONNECTED`).
  2. Giải quyết xong hoặc phát sinh mới một `ISSUE-*` hay sai lệch Source-of-Truth (Chapter 18–19).
  3. Thay đổi cấu hình Vercel, SEO hoặc quy trình kiểm thử tự động.
- **Quy tắc Vệ sinh Trước khi Commit Handover:**
  - Chạy `python src\main\resources\tools\git_security_scanner.py` (kết quả bắt buộc `0` phát hiện).
  - Chạy `git diff --check` (0 lỗi khoảng trắng / conflict markers).
  - Kiểm tra mọi liên kết Mục lục `#chapter-xx--...` trỏ đúng heading thực tế và không đưa vào bất kỳ secret, token, password, hoặc đường dẫn credential nội bộ nào.
