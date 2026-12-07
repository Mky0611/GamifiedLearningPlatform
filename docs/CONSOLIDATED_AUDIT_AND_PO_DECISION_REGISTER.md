# Consolidated Technical Audit & Product Owner Decision Register (Stage 1–3)

- **Document Role:** Authoritative Consolidation of Stage 1, Stage 2, and Stage 3 Technical Audits & PO Governance Register
- **Mode:** `AUDIT AND DOCUMENTATION ONLY` (no code, SQL, config, or deployment modifications performed)
- **Repository:** `https://github.com/Mky0611/GamifiedLearningPlatform.git`
- **Branch:** `feature/p4b3-rpg-combat-learning` (tracking `origin/feature/p4b3-rpg-combat-learning`)
- **Verified Baseline Commit (`HEAD`):** `2d65b2158a99444b2437f03f21aa45e542423dcd`
- **Audit Consolidation Date:** `2026-12-07`
- **Target Output File:** `docs/audits/CONSOLIDATED_AUDIT_AND_PO_DECISION_REGISTER.md`

> [!IMPORTANT]
> This report consolidates findings `F-01` through `F-37` and separates **verified source/test facts** from **conditional issues**, **unreproduced hypotheses**, **engineering recommendations**, and **Product Owner decisions (`D-01` through `D-16`)**. No unresolved PO decision has been decided or approved in this document; all PO decisions carry status `PENDING PO DECISION`.

---

## 1. Executive Summary

### What is the current technical state?
At commit `2d65b2158a99444b2437f03f21aa45e542423dcd` on `feature/p4b3-rpg-combat-learning`, **Lex Raid / GamifiedLearningPlatform** is a dual-mode architecture comprising a **Spring Boot 4.2.0 / Java 21** REST backend targeting **Microsoft SQL Server** (`GamifiedLearningPlatform` primary DB; `GamifiedLearningPlatform_P6_Test` integration test DB) and a **Vanilla JavaScript + Phaser 3** static frontend under `src/main/resources/FrontEnd`. The Vercel deployment configuration (`vercel.json`, `src/main/resources/FrontEnd/vercel.json`) deploys the static frontend only without a backend API proxy, while the full-stack application runs when the Spring Boot server serves static assets and `/api/*` together locally.

Since P3–P6.1 stabilization, backend security and state integrity have materially improved in source code (fail-fast `DatasourceSafetyPostProcessor`, `JwtAuthenticationFilter` token revocation lookup + `ACTIVE` user check, `PESSIMISTIC_WRITE` row locks on game/raid session settlement, `CAST_SKILL` server validation with `actionId` idempotency, and server-side Quiz completion reward ledger entries). However, significant **security, gameplay-authority, client/server split-brain, learning-pedagogy, and operational hygiene** gaps remain.

### What are the most serious risks?
1. **Gameplay Answer Exposure (`CF-01` / `F-01`, `CF-18` / `F-35`):** `GET /api/v1/lex-raid/stages/{stageId}/runtime` is `permitAll` and returns plaintext `coreWord`, `activeCoreWord`, and `coreWords`, alongside `submitWord` and `guessCoreWord` responses; separately, Volcard keeps the flashcard word visible alongside the Recall challenge UI.
2. **Client-Authoritative Raid Combat & Wave/Core-Word Transition Defects (`CF-07` / `F-06`, `F-21`):** Enemy turns, player HP damage, turn counting, and defeat triggers run exclusively client-side in `minigame.js`; `BossActionEvent` and `RaidRound` entities/repositories are unused; `submitWord` omits Wave 1–4 death/spawn transitions because the backend resets `bossHpRemaining` to the next wave's `maxHp` on kill; and `guessCoreWord` hardcodes `state.bossHp = 0` and triggers immediate victory when `currentCoreIndex` does not advance.
3. **Client/Server State Split-Brain & Shared LocalStorage (`CF-25` / `F-20`, `CF-27` / `F-23`, `CF-17` / `F-22`):** Account Preferences and Progression Loadouts write to competing APIs (`/api/v1/account/loadout` vs `/api/v1/progression/loadout`), coercing `arcane_mage` to `warrior`; global un-namespaced `localStorage` keys leak state across accounts/Demo mode and wipe reviewed/mastered lists when hydrated with `masterySummary = null`; Character Hall Word Mastery reads `glp.wordJournal` instead of `/api/v1/mastery` and falls back by array index `liveMastery.items[idx]`, risking wrong-`wordId` submissions.
4. **Practice/Campaign Contract Bypass (`CF-12` / `F-24`, `CF-13` / `F-36`):** Backend `PRACTICE` raids still grant full XP and Coins despite UI copy stating `"không tính thưởng xếp hạng"`; mid-battle mode toggling lets Campaign sessions switch client-side to Practice hints/unlimited timer while finishing on the server as `CAMPAIGN`; and `?mode=practice` opens locked stages directly.
5. **Authentication, Privacy & Test DB Guardrail Gaps (`CF-02` / `F-13`, `CF-03` / `F-04`, `CF-06` / `F-15`):** Login errors enumerate whether a username/email exists; there is zero login rate-limiting or lockout; `/api/v1/home/overview` exposes `userId`, `username`, and `coins` publicly; JWT bearer tokens reside in `localStorage` with custom regex parsing; and `P61SqlServerIntegrationTest` (and `MainTests`) lacks an internal `SELECT DB_NAME()` guard against `GamifiedLearningPlatform`.

### What has actually been tested?
- **Historical Stage 3 Local Verification (`2026-12-07`, recorded in `docs/audits/STAGE_3_FRONTEND_API_AUDIT.md` & `target/surefire-reports/*.txt`):**
  - JavaScript syntax (`node --check` on Node `v24.15.0`): **23/23 files reported PASS**.
  - Python security scanner tests (`src/main/resources/tools/test_security_scanner.py`): **16/16 reported PASS**.
  - Java DB-free unit tests (`mvn.cmd -o test` on JetBrains JDK `25.0.2` with `-javaagent:...\byte-buddy-agent-1.18.17.jar`): **11 test classes, 48 tests PASS** (`target/surefire-reports/` timestamps `2026-12-07T11:32:54–58`).
- **Historical Earlier Surefire Reports (`2026-12-05T21:10:56–21:11:01`):** `MainTests`, `P2VolcardQuizIntegrationTest`, `P3RpgIntegrationTest`, `P3SecurityIntegrationTest`, `P61SqlServerIntegrationTest` have older passing logs from P6.1 dev execution (not rerun in Stage 3 or this consolidation).
- **This Consolidation Task:** Performed static inspection and Git/file verification only; **zero tests were executed or rerun**.

### What has not been verified?
- Spring Boot full-context & SQL Server integration tests on the final Stage 3/baseline pass (`NOT VERIFIED`).
- Live headless/real Browser E2E gameplay workflows (`NOT VERIFIED`).
- Live HTTP API end-to-end flows against a running Spring Boot + SQL Server instance (`NOT VERIFIED`).
- Live Vercel production deployment behavior (`NOT VERIFIED`).
- Concurrent runtime race-condition reproduction (`F-07`, `F-31`) and multi-wave live combat progression (`F-21`) remain **unreproduced at runtime**.

### What decisions must the PO make before implementation?
All **16 PO Decisions (`D-01` through `D-16`)** require explicit PO sign-off before permanent engineering or product-behavior changes, especially **Practice reward policy (`D-01`)**, **Raid combat authority (`D-02`)**, **Mastery criteria (`D-03`)**, **Core Word visibility (`D-04`)**, **Vocabulary identity scope (`D-05`)**, **Loadout API ownership (`D-07`)**, **Vercel static vs full-stack production topology (`D-08` & `D-13`)**, **Leaderboard privacy (`D-09`)**, and **Auth/Lockout policy (`D-10`)**.

### Is the project ready for full-stack production deployment?
**No (`NOT READY FOR FULL-STACK PRODUCTION`).** Public full-stack availability is unverified and currently lacks an API proxy/routing layer on Vercel (`F-05`/`F-26`), hosted Spring Boot + TLS SQL Server deployment verification (`D-08`/`D-13`), server-authoritative combat & answer protection (`F-01`/`F-06`/`F-21`), auth brute-force controls (`F-04`/`F-13`), frontend/backend state unification (`F-20`/`F-22`/`F-23`), and post-Stage-3 SQL + browser E2E verification. If the PO intends Vercel to remain a **Static Demo Preview only** (`D-08` Option A), static hosting is architecturally intentional as a demo showcase, though client-state leaks (`F-23`), mastery UI bugs (`F-22`), Quiz Demo UX (`F-27`), and preview gameplay edge cases still warrant cleanup.

---

## 2. Audit Scope and Baseline

### Verified Repository & Working Tree Snapshot (Recorded Before & After Audit)
| Property | Observed State at Consolidation | Notes |
|---|---|---|
| Local Workspace | `d:\Program Files\HFR\PE_Test\GamifiedLearningPlatform` | Read-only audit + single new doc |
| Git Remote Target | `https://github.com/Mky0611/GamifiedLearningPlatform.git` | No push/fetch mutations run |
| Branch | `feature/p4b3-rpg-combat-learning` (upstream `origin/feature/p4b3-rpg-combat-learning`) | Matches expected feature branch |
| `HEAD` SHA | `2d65b2158a99444b2437f03f21aa45e542423dcd` | Exact match to expected baseline |
| Staged Changes (`git diff --cached --stat`) | Empty (`0` files) | Preserved untouched |
| Tracked Modified Files (`git diff --stat`) | Empty (`0` files) | Preserved untouched |
| Untracked Files Count | `215` (pre-report) | Preserved untouched (logs, QA assets, `claude-paste/`) |
| Ignored Files Count | `14,175` (`node_modules`, `target/`, browser profiles, etc.) | Preserved untouched |
| `process.md` | Not present in repo | Per rule 3.1, not created |
| Target Output Pre-check | `docs/audits/CONSOLIDATED_AUDIT_AND_PO_DECISION_REGISTER.md` did not exist (`False`) | Created cleanly without overwriting |

### Baseline & Documentation Discrepancies Identified
1. **Stale Commit References in Status Docs:** `docs/CURRENT_STATE.md` cites `0cf8e510` and `DEPLOYMENT_STATUS.md` cites `c3cb4a43`, whereas actual `HEAD` is `2d65b2158a99444b2437f03f21aa45e542423dcd`. Both status docs lag behind recent commits.
2. **Canonical URL Spelling Divergence:** Prompt context lists `https://gamifiedlearning-platform-sandy.vercel.app/` (no hyphen after `gamified`), whereas `DEPLOYMENT_STATUS.md`, `MASTER_HANDOVER.md`, and structured JSON-LD in `src/main/resources/FrontEnd/src/pages/volcard.html:26` record `https://gamified-learning-platform-sandy.vercel.app/`.
3. **Database Table Count Divergence:** `docs/P6_DATABASE_AUDIT.md` vs `MASTER_HANDOVER.md` differ between `55` vs `57` base tables (`64` tables on `GamifiedLearningPlatform_P6_Test` after P3/P6.1 migrations).
4. **Historical Bug Resolution Lag (`BUG-013`):** Historical `qa-reports/full-product-audit/2026-12-04/BUG_BACKLOG.md` logged `BUG-013` (missing Quiz `RewardTransaction`), which has already been fixed in current source (`QuizServiceImpl.java:193-205` creates `"QUIZ_COMPLETE"` `RewardTransaction`), as also covered under `CF-10` / `F-07`.

---

## 3. Evidence Sources

### Available and Directly Inspected Materials
1. **Stage 1 Inspection Record (Preserved in Session History & Extracted Scratch):** Claude Stage 1 Parts 1–3 covering file inventory, config/env, `SecurityConfig`, `DatasourceSafetyPostProcessor`, `JwtTokenService`, `AuthService`, `AccountController`, `MasteryService`, `QuizService`, SQL migrations, and controller endpoints.
2. **Stage 3 Report:** `docs/audits/STAGE_3_FRONTEND_API_AUDIT.md` (443 lines) — covering `F-20` through `F-37`, Stage 2 cross-checks (`F-01, F-02, F-03, F-06, F-07, F-09`), API contract mapping, and Stage 3 test execution log summary.
3. **Project Status, Handover & QA Documents:**
   - `docs/CURRENT_STATE.md`, `docs/TASK_TRACKER.md`, `DEPLOYMENT_STATUS.md`, `MASTER_HANDOVER.md`, `docs/VERCEL_DEPLOYMENT.md`, `docs/CHANGELOG_DEV.md`
   - `docs/P2_VOCABULARY_AUDIT.md`, `docs/P5_CHECKPOINT.md`, `docs/P6_DATABASE_AUDIT.md`, `docs/P6_API_CONTRACT.md`, `docs/P6_QA_REPORT.md`, `docs/P6_CHECKPOINT.md`, `docs/P6_EXECUTION_PLAN.md`
   - `qa-reports/full-product-audit/2026-12-04/*`, `qa-reports/p3-stabilization/2026-12-04/*`, `qa-reports/p5-christmas-pixel-festival/2026-12-05/*`
4. **Direct Static Source, SQL & Configuration Verification:**
   - Backend Java: `LexRaidServiceImpl.java` (`1,993` lines), `ProgressionServiceImpl.java` (`624` lines), `MasteryServiceImpl.java`, `VolcardServiceImpl.java`, `QuizServiceImpl.java`, `AccountServiceImpl.java`, `AuthServiceImpl.java`, `HomeServiceImpl.java`, `GameServiceImpl.java`, `RpgProgressionServiceImpl.java`, `EnglishLexiconService.java`, `JwtTokenService.java`, `JwtAuthenticationFilter.java`, `SecurityConfig.java`, `CorsConfig.java`, `DatasourceSafetyPostProcessor.java`, `RpgCatalogRegistry.java`, controllers (`AuthController`, `AccountController`, `HomeController`, `GameController`, `HealthController`, `LexRaidController`, `MasteryController`, `ProgressionController`, `QuizController`, `VolcardController`), entities (`BossActionEvent`, `RaidRound`, `MasteryRecallChallenge`, `RewardTransaction`, `UserHeroLoadout`, `UserWordMastery`, `VocabularySet`, `VocabularyTopic`, `VocabularyWord`), repositories, and DTOs.
   - Frontend Static Assets: `src/main/resources/FrontEnd/assets/js/{api.js, auth.js, home.js, account.js, minigame.js, progression-store.js, raid-registry.js, volcard.js, games-lite.js}`, HTML (`auth.html`, `volcard.html`).
   - Deployment & Tooling: `pom.xml`, `.env.example`, `src/main/resources/application*.properties`, `vercel.json`, `src/main/resources/FrontEnd/vercel.json`, `preview-server.js`, `src/main/resources/preview-server.js`, `src/main/resources/tools/test_security_scanner.py`.
   - SQL Schemas & Migrations: `docs/sql/{P3_SECURITY_MIGRATION_UP.sql, P4_CONTENT_MIGRATION_UP.sql, P6_1_MIGRATION_UP.sql}`, `claude-paste/nhom1_script_GPL_v2_ddl_no_inserts.sql`.
   - Historical Test Artifacts: `target/surefire-reports/*.txt` and `target/surefire-reports/TEST-*.xml`.

### Unavailable Audit Materials (Recorded Transparently)
- **Stage 2 Verbatim Report ("Document A / Document B"):** **UNAVAILABLE IN REPOSITORY** (`INSUFFICIENT EVIDENCE — REQUIRES FURTHER VERIFICATION` for any claim relying solely on missing Stage 2 narrative prose). Recursive workspace search across root `.`, `docs/`, `claude-paste/`, and `qa-reports/` confirmed that standalone Stage 2 Markdown/text report files are not stored in the repository (only indirect Stage 2 re-evaluations in `docs/audits/STAGE_3_FRONTEND_API_AUDIT.md` and Stage 2 finding definitions `F-01` through `F-19` summarized in the consolidation brief exist).
- **Mitigation Applied:** Rather than fabricating missing Stage 2 text, **every single finding `F-01` through `F-19` was independently re-verified directly against current Java source, SQL DDL/migrations, config files, and tests at `HEAD` `2d65b215`**.

---

## 4. Consolidation Method

1. **Zero Silent Omissions:** Every finding ID from `F-01` through `F-37` is mapped to **exactly one primary consolidated finding (`CF-01` through `CF-33`)**. Cross-cutting secondary influences are captured explicitly without duplicating primary ownership.
2. **Evidence-First Deduplication:** Findings were merged **only** when static source inspection proved the exact same root defect or deployment topology (`F-08 ↔ F-33`, `F-05 ↔ F-26`, `F-06 ↔ F-21`, `F-11 ↔ F-19`). Related findings with distinct root causes or separate code owners (`F-09` vs `F-22`, `F-03` vs `F-35`, `F-02` vs `F-24`, `F-06/F-21` vs `F-31`) were kept separate and cross-linked.
3. **Strict Evidence Labeling:** Each consolidated finding receives one primary classification:
   - `VERIFIED — STATIC SOURCE EVIDENCE`
   - `TEST VERIFIED`
   - `CONDITIONAL`
   - `HYPOTHESIS — NEEDS REPRODUCTION`
   - `DOCUMENTATION ONLY`
4. **Independent Severity Normalization:** Severities were normalized from scratch (`P0 — Critical`, `P1 — High`, `P2 — Medium`, `P3 — Low`) based on current impact, exploitability, and playability—never blindly inherited:
   - **`CF-07` (`F-06`, `F-21`) rated `P1 — High` (not `P0`):** Current Raid sessions remain playable and completable through Campaign & Demo flows with backend wave HP/mana/cooldown checks, and database corruption is not proven; however, client-controlled defeat/HP loss plus confirmed `submitWord`/`guessCoreWord` wave transition desyncs materially break combat integrity.
   - **`CF-29` (`F-05`, `F-26`) rated `P2 — Medium (Conditional Blocker on D-08)`:** Static-only Vercel hosting is an intentional architectural mode under Demo-only framing and becomes a deployment blocker only if full-stack public production (`D-08`) is required.
   - **`CF-22` (`F-17`) classified `CONDITIONAL` (`P3 — Low`):** Manifests only when an active topic contains inactive sets or inactive words.
   - **`CF-23` (`F-16`) rated `P2 — Medium`:** Identified primarily as a future scalability hazard rather than an observed latency failure on current data volumes.
5. **Explicit Non-Findings / Design Clarifications:**
   - **Non-adjacent board tile paths:** `LexRaidServiceImpl.pathFormsWord:1252-1268` and `pathMatchesBoard:1270-1291` intentionally allow selecting non-adjacent distinct tiles anywhere on the board per game rules; this is **not** flagged as a defect.
   - **2-Letter Common Whitelist:** `EnglishLexiconService.TWO_LETTER_COMMON_WHITELIST:24-27` (24 common words such as `AM`, `IS`, `TO`) reflects an intentional rule adjustment; line `54` contains a redundant `|| true` inside a `TWO_LETTER_COMMON_WHITELIST.contains(normalized)` guard, which is a minor code-cleanliness note rather than an exploitable vulnerability.

---

## 5. Overall Risk Assessment

| Domain | Risk Level | Summary Justification |
|---|---|---|
| **Security & Data Integrity** | **High (`P1`)** | Unauthenticated `coreWord` leak (`CF-01`), login user enumeration + zero brute-force throttling + public leaderboard metadata (`CF-03`), custom regex JWT + `localStorage` XSS exposure (`CF-02`), missing `DB_NAME()` assertion on `P61SqlServerIntegrationTest` (`CF-06`), and unguarded raw exception leak in `AccountController` (`CF-04`). |
| **Raid Combat & Server Authority** | **High (`P1`)** | Player HP, enemy attacks, turn counter, and defeat remain browser-driven (`CF-07`); `BossActionEvent`/`RaidRound` unused; `submitWord` skips Wave 1–4 death transitions; `guessCoreWord` can prematurely trigger Victory; `submitWord` ignores `actionId` (`CF-08`); no open-session cap/cleanup (`CF-09`). |
| **Frontend State & Account Consistency** | **High (`P1`)** | Competing `/account/loadout` and `/progression/loadout` endpoints coerce `arcane_mage` (`CF-25`); shared `localStorage` leaks user state across logins & loses mastery word lists (`CF-27`); Character Hall Word Mastery index fallback risks submitting wrong `wordId` (`CF-17`); optimistic mutations lack rollback (`CF-28`); avatar sprites swapped (`CF-26`). |
| **Economy, Progression & Learning Integrity** | **Medium–High (`P1` / `P2`)** | Practice vs Campaign reward/rule contradiction & mid-run toggle (`CF-12`); uncapped Quiz/Practice farming with zero coin sinks (`CF-11`); mastery awarded by discovery without Recall or SRS demotion (`CF-15`); unvalidated Recall options (`CF-16`); `TOP 40` alphabetical bias (`CF-20`); Volcard UI shows answer on screen (`CF-18`); SP/HUD mismatches (`CF-14`); Quiz Demo OOP mismatch (`CF-24`). |
| **Deployment & Production Readiness** | **Blocked Pending PO (`D-08`/`D-13`)** | Vercel hosts static files only (`CF-29`); preview server tooling has minor edge bugs (`CF-31`); home overview lacks empty-stage guard and `/games/featured` is missing `permitAll` (`CF-30`); zero live production API, browser E2E, or current-baseline SQL IT runs exist. |

**Severity Distribution across `33` Consolidated Findings (`CF-01`–`CF-33`):**
- **P0 — Critical:** `0` confirmed unconditional P0s (`CF-06`/`F-15` carries high primary-DB risk if invoked unsafely; `CF-29`/`F-05,F-26` becomes deployment blocker if `D-08` requires immediate public full-stack).
- **P1 — High:** `9` (`CF-01`, `CF-02`, `CF-03`, `CF-06`, `CF-07`, `CF-12`, `CF-17`, `CF-25`, `CF-27`).
- **P2 — Medium:** `21` (`CF-04`, `CF-05`, `CF-08`, `CF-09`, `CF-10`, `CF-11`, `CF-13`, `CF-14`, `CF-15`, `CF-16`, `CF-18`, `CF-19`, `CF-20`, `CF-21`, `CF-23`, `CF-24`, `CF-26`, `CF-28`, `CF-29` [conditional], `CF-30`, `CF-33`).
- **P3 — Low:** `3` (`CF-22` [conditional], `CF-31`, `CF-32`).

*(Count check: 9 + 21 + 3 = **33** Consolidated Findings.)*

---

## 6. Consolidated Finding Register (`F-01` to `F-37`)

### Master Summary Table

| Consolidated ID | Original IDs | Title | Severity | Evidence | Affected area | PO decision required? |
|---|---|---|---|---|---|---|
| **CF-01** | `F-01` | Public Raid runtime and combat action responses expose plaintext Core Words | P1 — High | `VERIFIED — STATIC SOURCE EVIDENCE` | Raid API / `LexRaidServiceImpl`, `minigame.js` | Yes (`D-04`) |
| **CF-02** | `F-13` | Custom regex JWT, secret defaults, stale role claims & `localStorage` token storage | P1 — High | `VERIFIED — STATIC SOURCE EVIDENCE` | Auth / `JwtTokenService`, `JwtAuthenticationFilter`, `api.js` | Yes (`D-10`) |
| **CF-03** | `F-04` | Login username enumeration, missing rate limiting/lockout & public user metrics | P1 — High | `VERIFIED — STATIC SOURCE EVIDENCE` | Auth & Home / `AuthServiceImpl`, `HomeServiceImpl`, `SecurityConfig` | Yes (`D-09`, `D-10`) |
| **CF-04** | `F-08`, `F-33` | `AccountController` exposes raw root exception messages to clients | P2 — Medium | `VERIFIED — STATIC SOURCE EVIDENCE` | Account REST / `AccountController` | No |
| **CF-05** | `F-29` | Frontend vs backend registration validation mismatch & expired JWT 401 on `/logout` | P2 — Medium | `VERIFIED — STATIC SOURCE EVIDENCE` | Auth UI & Filter / `AuthRegisterRequest`, `auth.html`, `api.js`, `JwtAuthenticationFilter` | Optional (`D-10`) |
| **CF-06** | `F-15` | `P61SqlServerIntegrationTest` (and `MainTests`) lack `DB_NAME()` assertion; JDBC `database=` alias gap | P1 — High | `VERIFIED — STATIC SOURCE EVIDENCE` | Test & DB Safety / `P61SqlServerIntegrationTest`, `DatasourceSafetyPostProcessor` | No |
| **CF-07** | `F-06`, `F-21` | Client-side Raid combat authority, Wave 1–4 transition desync, premature Core Word win & unused combat tables | P1 — High | `VERIFIED — STATIC SOURCE EVIDENCE` | Raid Combat / `LexRaidServiceImpl`, `minigame.js`, `BossActionEvent`, `RaidRound` | Yes (`D-02`) |
| **CF-08** | `F-31` | `submitWord` ignores optional `actionId`; unguarded sequential/retry edge cases & ignored `/finish` client totals | P2 — Medium | `VERIFIED — STATIC SOURCE EVIDENCE` | Raid Idempotency / `LexRaidSubmitWordRequest`, `LexRaidServiceImpl`, `minigame.js` | No (ties to `D-02`/`D-15`) |
| **CF-09** | `F-14` | Unbounded open `GameSession`/`RaidSession` creation and no TTL/abandonment cleanup | P2 — Medium | `VERIFIED — STATIC SOURCE EVIDENCE` | Session Lifecycle / `LexRaidServiceImpl`, `QuizServiceImpl` | Yes (`D-15`) |
| **CF-10** | `F-07` | Reward idempotency depends on app-level JPA locking without DB unique constraint on `reward_transactions` | P2 — Medium | `VERIFIED — STATIC SOURCE EVIDENCE` | Reward Ledger / `RewardTransaction`, DDL, `LexRaidServiceImpl`, `QuizServiceImpl` | No |
| **CF-11** | `F-02` | Uncapped Practice/Raid/Quiz reward farming and absence of Coin spending sink | P2 — Medium | `VERIFIED — STATIC SOURCE EVIDENCE` | Economy / `QuizServiceImpl`, `LexRaidServiceImpl`, `RpgProgressionServiceImpl` | Yes (`D-01`, `D-16`) |
| **CF-12** | `F-24` | Practice Mode awards SQL XP/Coins contradicting UI copy & mid-run toggle keeps `CAMPAIGN` settlement | P1 — High | `VERIFIED — STATIC SOURCE EVIDENCE` | Practice vs Campaign / `minigame.js`, `LexRaidServiceImpl` | Yes (`D-01`) |
| **CF-13** | `F-36` | `?mode=practice` bypasses Campaign Stage 2–6 unlock locks in UI and backend `startSession` | P2 — Medium | `VERIFIED — STATIC SOURCE EVIDENCE` | Stage Progression / `minigame.js`, `account.js`, `LexRaidServiceImpl` | Yes (`D-01`, `D-04`) |
| **CF-14** | `F-30` | Stage 5–6 Skill Point reward mismatch (`+3` backend vs `+4` frontend) & HUD `/5` vs `10`/`99` turns | P2 — Medium | `VERIFIED — STATIC SOURCE EVIDENCE` | Progression & Raid HUD / `ProgressionServiceImpl`, `raid-registry.js`, `minigame.js` | Yes (`D-11`) |
| **CF-15** | `F-03` | Word Mastery promotes to `MASTERED` from discovery without Recall; no demotion or SRS schedule | P2 — Medium | `VERIFIED — STATIC SOURCE EVIDENCE` | Mastery System / `LexRaidServiceImpl`, `MasteryServiceImpl`, `UserWordMastery` | Yes (`D-03`) |
| **CF-16** | `F-09` | Recall Challenge does not validate option membership, creates unbounded rows & sorts Top-40 distractors | P2 — Medium | `VERIFIED — STATIC SOURCE EVIDENCE` | Recall API / `MasteryServiceImpl`, `MasteryRecallChallenge` | Optional (`D-03`, `D-06`) |
| **CF-17** | `F-22` | Character Hall Word Mastery reads `localStorage['glp.wordJournal']` & falls back to `liveMastery.items[idx]` | P1 — High | `VERIFIED — STATIC SOURCE EVIDENCE` | Account Mastery UI / `account.js` | No |
| **CF-18** | `F-35` | Volcard displays target English word on card while prompting SQL Recall multiple-choice options | P2 — Medium | `VERIFIED — STATIC SOURCE EVIDENCE` | Volcard UI / `volcard.html`, `volcard.js` | No (aligns with `D-03`) |
| **CF-19** | `F-10` | Vocabulary identity & mastery keyed per `vocabulary_set_id` rather than normalized word globally | P2 — Medium | `VERIFIED — STATIC SOURCE EVIDENCE` | Vocab Schema / `VocabularyWord`, `UserWordMastery`, DDL, `progression-store.js` | Yes (`D-05`) |
| **CF-20** | `F-11`, `F-19` | Deterministic `TOP 40 OrderByWordTextAsc` query biases Raid words, bonus tiles & Recall distractors | P2 — Medium | `VERIFIED — STATIC SOURCE EVIDENCE` | Vocab Queries / `LexRaidServiceImpl`, `MasteryServiceImpl`, `VocabularyWordRepository` | Yes (`D-06`) |
| **CF-21** | `F-32` | Volcard `getCards` lacks `vocabulary_sets.is_active` check & `getTopics` does not mask empty topics | P2 — Medium | `VERIFIED — STATIC SOURCE EVIDENCE` | Volcard / `VolcardServiceImpl`, `volcard.js` | No |
| **CF-22** | `F-17` | `VolcardServiceImpl.getTopics()` `totalWords` counts words without filtering inactive sets or inactive words | P3 — Low | `CONDITIONAL` | Volcard Counts / `VolcardServiceImpl`, `VocabularyWordRepository` | No |
| **CF-23** | `F-16` | Volcard `getCards` fetches full set into JVM heap before CEFR/search filtering & pagination | P2 — Medium | `VERIFIED — STATIC SOURCE EVIDENCE` | Volcard Scalability / `VolcardServiceImpl`, `VocabularyWordRepository` | No |
| **CF-24** | `F-27` | Quiz Demo loads real SQL `QuizSet` titles via public API but always serves hardcoded OOP questions | P2 — Medium | `VERIFIED — STATIC SOURCE EVIDENCE` | Quiz UI / `games-lite.js` | Yes (`D-12`) |
| **CF-25** | `F-20` | Split-brain loadout persistence across `/account/loadout` & `/progression/loadout` downgrades `arcane_mage` | P1 — High | `VERIFIED — STATIC SOURCE EVIDENCE` | Account & Loadout / `AccountServiceImpl`, `ProgressionServiceImpl`, `account.js` | Yes (`D-07`) |
| **CF-26** | `F-34` | Avatar key/name/sprite mapping mismatches between backend `AccountServiceImpl` and frontend `api.js`/`account.js` | P2 — Medium | `VERIFIED — STATIC SOURCE EVIDENCE` | Avatar Mapping / `AccountServiceImpl`, `account.js`, `api.js` | No (ties to `D-07`) |
| **CF-27** | `F-23` | Un-namespaced `localStorage` keys leak state across accounts/Demo & `home.js` hydration wipes word lists | P1 — High | `VERIFIED — STATIC SOURCE EVIDENCE` | Client State / `progression-store.js`, `api.js`, `home.js`, `account.js`, `minigame.js` | No |
| **CF-28** | `F-25` | Optimistic LocalStorage loadout/skill mutations lack rollback on server error & duplicate-click guards | P2 — Medium | `VERIFIED — STATIC SOURCE EVIDENCE` | Account UI / `account.js` | No |
| **CF-29** | `F-05`, `F-26` | Vercel configuration deploys static frontend only with no backend proxy, returning `404` on `/api/*` | P2 — Medium *(Conditional Blocker on `D-08`)* | `VERIFIED — STATIC SOURCE EVIDENCE` | Deployment / `vercel.json`, `src/main/resources/FrontEnd/vercel.json`, `api.js` | Yes (`D-08`, `D-13`) |
| **CF-30** | `F-28` | `HomeServiceImpl.getRecommendedStage()` throws when no active stage exists; `/games/featured` lacks `permitAll` | P2 — Medium | `VERIFIED — STATIC SOURCE EVIDENCE` | Home & Games API / `HomeServiceImpl`, `LexRaidServiceImpl`, `GameController`, `SecurityConfig` | No |
| **CF-31** | `F-37` | Preview servers (`preview-server.js`) have unguarded `decodeURIComponent`, route drift & redirect differences | P3 — Low | `VERIFIED — STATIC SOURCE EVIDENCE` | Local Tooling / `preview-server.js`, `src/main/resources/preview-server.js`, `vercel.json` | No |
| **CF-32** | `F-12` | Monolithic `LexRaidServiceImpl` (1,993 lines, 24 fields, 3 telescoping constructors with nullable guards) & regex JSON | P3 — Low | `VERIFIED — STATIC SOURCE EVIDENCE` | Maintainability / `LexRaidServiceImpl` | No |
| **CF-33** | `F-18` | `AccountServiceImpl` catches broad `Exception` and falls back to `JdbcTemplate` `INFORMATION_SCHEMA` probing | P2 — Medium | `VERIFIED — STATIC SOURCE EVIDENCE` | Persistence Reliability / `AccountServiceImpl` | No |

---

### Detailed Consolidated Finding Records

#### `CF-01` (Original: `F-01`)
1. **Finding ID(s):** `CF-01` (Primary: `F-01`; Secondary link: `CF-13` / `F-36`).
2. **Consolidated title:** Public Raid runtime and combat action responses expose plaintext Core Words.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE`
4. **Current severity:** `P1 — High`
5. **Affected module/file/endpoint:**
   - `GET /api/v1/lex-raid/stages/{stageId}/runtime` (`LexRaidController.java:36-39`, `SecurityConfig.java:60-61` `permitAll`)
   - `LexRaidServiceImpl.java:216-222` (`coreWord`, `activeCoreWord`, `coreWords`), `1453-1464` (`toCoreWordDtos`)
   - `POST /submit-word` (`LexRaidServiceImpl.java:583, 591`) and `POST /guess-core-word` (`LexRaidServiceImpl.java:1009, 1012`)
   - Client consumer: `minigame.js:207-235, 319-338, 1966`
6. **Evidence summary:** Any anonymous HTTP client calling `/api/v1/lex-raid/stages/{stageId}/runtime` receives the current `coreWord`, `activeCoreWord`, and full `coreWords` array containing every stage Core Word string before even starting a session. Subsequent `submitWord` and `guessCoreWord` action DTOs continue returning `activeCoreWord` and `coreWords`.
7. **User or business impact:** Players can inspect network payloads (or browser state) to solve Core Words immediately without solving topic vocabulary or reading clues, defeating the core deduction mechanic and accelerating stage clears/XP gains.
8. **Technical impact:** Coupling risk — `minigame.js:207-235` currently relies on `coreWords`/`coreWord` for Preview mode rendering, clue length, and local Core Word detection (`1880`); hiding backend Core Words requires updating `minigame.js` so authenticated sessions render masked length/revealed-letter placeholders and delegate Core Word checks strictly to the backend.
9. **Reproduction/verification status:** Verified statically in backend DTO serialization and `SecurityConfig`; not tested via live HTTP curl in this consolidation pass.
10. **Recommended next step:** Pending PO decision `D-04`, replace plaintext `coreWord`/`activeCoreWord` in authenticated SQL responses with masked metadata (length + clue + solved state + revealed indices), while keeping Preview/Demo behavior cleanly separated.
11. **Whether PO approval is required:** **Yes (`D-04`)** — whether Core Word is hidden, clue-revealed, or partially exposed is a gameplay design decision.

#### `CF-02` (Original: `F-13`)
1. **Finding ID(s):** `CF-02` (Primary: `F-13`; Secondary link: `CF-03` / `F-04`, `CF-05` / `F-29`).
2. **Consolidated title:** Custom HS256 JWT implementation, secret handling defaults, stale token role claims & `localStorage` token storage.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE`
4. **Current severity:** `P1 — High`
5. **Affected module/file/endpoint:**
   - `src/main/java/org/example/security/JwtTokenService.java:46-50, 65-81, 168-194`
   - `src/main/java/org/example/security/JwtAuthenticationFilter.java:35-38, 54-92`
   - `src/main/resources/FrontEnd/assets/js/api.js:2, 45-57`
   - `.env.example:33`
6. **Evidence summary:** `JwtTokenService` signs and verifies HS256 tokens using JDK `Mac` and `MessageDigest.isEqual` (no `alg=none` bypass), but constructs JSON payloads via string concatenation (`escapeJson` removes `\` and `"`) and extracts claims via regex instead of Jackson `ObjectMapper`. In `prod`, startup rejects `configuredSecret.trim().length() < 32` (`46-50`), but does not reject low-entropy or placeholder strings of >=32 characters; non-`prod` falls back to a random per-boot 32-byte `SecureRandom` key (`168-172`). `JwtAuthenticationFilter:85` grants `ROLE_<principal.role()>` from the token claim without re-reading DB roles for up to the 24h TTL (`86400000` ms), though it does check `revokedJwtTokenRepository` and live `users.status == "ACTIVE"`. On the frontend, `api.js:2, 52` persists JWTs in `localStorage['glp.auth']`, exposing bearer tokens to any XSS payload.
7. **User or business impact:** Any client-side XSS could steal long-lived (24h) bearer tokens; role downgrades do not take effect until token expiry unless revoked; misconfigured deployments using a weak >=32-char string could pass startup checks.
8. **Technical impact:** Custom regex/string JWT serialization is brittle against unusual claim characters and adds maintenance liability relative to a vetted JWT/Jackson parser; also note `JwtAuthenticationFilter:35-38` retains a 2-arg non-Autowired constructor that leaves `revokedJwtTokenRepository` and `userRepository` `null` (fail-open if instantiated outside Spring).
9. **Reproduction/verification status:** Verified statically in source code; `JwtSecurityTest` (`3` unit tests) historically reported passing in Stage 3 (`2026-12-07`).
10. **Recommended next step:** Replace custom regex JWT payload encoding/decoding with Jackson `ObjectMapper` (or vetted library), enforce secret entropy/non-placeholder validation, tighten non-prod/test constructor visibility, and evaluate storage/TTL hardening after PO decision `D-10`.
11. **Whether PO approval is required:** **Yes (`D-10`)** for token TTL, cookie vs `localStorage` session UX tradeoffs, and role revocation semantics.

#### `CF-03` (Original: `F-04`)
1. **Finding ID(s):** `CF-03` (Primary: `F-04`; Secondary link: `CF-02` / `F-13`).
2. **Consolidated title:** Login username/email enumeration, missing rate limiting/lockout & public leaderboard PII/balance exposure.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE`
4. **Current severity:** `P1 — High`
5. **Affected module/file/endpoint:**
   - `POST /api/v1/auth/login` (`AuthServiceImpl.java:75-82`, `SecurityConfig.java:55`)
   - `GET /api/v1/home/overview` (`HomeController.java:18-25`, `HomeServiceImpl.java:27, 40-49`, `UserSummaryDto.java:12-20`, `SecurityConfig.java:58`)
   - `home.js:115-130`
6. **Evidence summary:** `AuthServiceImpl.login()` throws `"Tai khoan khong ton tai"` (`76`) when the username/email is absent and `"Mat khau khong dung"` (`79`) when the password hash fails, directly revealing account existence. Neither `AuthController` nor `AuthServiceImpl` implements IP/account rate limiting, progressive delay, or failed-attempt lockout. Separately, public `permitAll` `/api/v1/home/overview` maps top 8 active users into `UserSummaryDto`, serializing internal numeric `userId`, `username`, `displayName`, `avatarUrl`, `levelCurrent`, `xpTotal`, and `coins` (email/password are excluded). `home.js:115-130` renders `displayName`, `@username`, `levelCurrent`, and `xpTotal` (and does not even display `userId` or `coins`).
7. **User or business impact:** Attackers can harvest valid usernames/emails via `/login` or `/home/overview` and execute unrestricted credential-stuffing/brute-force attacks against accounts, while exposing internal `userId` and coin balances unauthenticated.
8. **Technical impact:** Coupling exists between `/login` error strings and UX feedback; `/home/overview` DTO exposes unneeded fields (`userId`, `coins`) beyond UI display requirements.
9. **Reproduction/verification status:** Verified statically in Java service, DTO, and JS code.
10. **Recommended next step:** Remove `userId` and `coins` from public `UserSummaryDto` (data minimization); await PO approval (`D-09`, `D-10`) before finalizing generic login errors, lockout thresholds, and public username display rules.
11. **Whether PO approval is required:** **Yes (`D-09`, `D-10`)**.

#### `CF-04` (Original: `F-08`, `F-33` — Exact Duplicate)
1. **Finding ID(s):** `CF-04` (Primary: `F-08`, `F-33`; Secondary link: `CF-33` / `F-18`).
2. **Consolidated title:** `AccountController` exposes raw root exception messages to HTTP clients.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE`
4. **Current severity:** `P2 — Medium`
5. **Affected module/file/endpoint:**
   - `src/main/java/org/example/controller/AccountController.java:54-65` (`/api/v1/account/**`)
6. **Evidence summary:** Both Stage 2 (`F-08`) and Stage 3 (`F-33`) flagged the exact same handler: `@ExceptionHandler(Exception.class)` with `@ResponseStatus(HttpStatus.BAD_REQUEST)` walks `root.getCause()` in a loop (`58-61`) and returns `root.getMessage()` directly in `ApiResponse.failure(...)` (`63-64`). Unlike sibling controllers (`AuthController`, `LexRaidController`, `QuizController`, `MasteryController`, `ProgressionController`) that catch `IllegalArgumentException`/`IllegalStateException`/`MethodArgumentNotValidException` specifically, catching `Exception.class` converts unexpected SQL, JDBC, serialization, or NPE exceptions into HTTP 400 responses containing internal database/driver strings.
7. **User or business impact:** Users may see cryptic database/server internals on unexpected errors, and authenticated attackers probing `/api/v1/account/*` can infer schema/driver details.
8. **Technical impact:** Masks HTTP 500 server failures as HTTP 400 client errors and leaks internal exception strings.
9. **Reproduction/verification status:** Verified statically in `AccountController.java:54-65`; Stage 1 Part 2 originally confirmed and Stage 3 re-confirmed.
10. **Recommended next step:** Restrict `AccountController` `@ExceptionHandler` to `IllegalArgumentException`, `IllegalStateException`, and `MethodArgumentNotValidException` (returning generic sanitized error text for unexpected `Exception` as HTTP 500 while logging server-side).
11. **Whether PO approval is required:** **No** (technical security/error-handling fix).

#### `CF-05` (Original: `F-29`)
1. **Finding ID(s):** `CF-05` (Primary: `F-29`; Secondary link: `CF-02` / `F-13`).
2. **Consolidated title:** Frontend vs backend registration validation mismatch and expired-JWT `401` on public `/api/v1/auth/logout`.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE`
4. **Current severity:** `P2 — Medium`
5. **Affected module/file/endpoint:**
   - `src/main/java/org/example/dto/AuthRegisterRequest.java:12-28`
   - `src/main/java/org/example/controller/AuthController.java:29-37, 58-66, 74-83`
   - `src/main/java/org/example/security/JwtAuthenticationFilter.java:54-92`
   - `src/main/resources/FrontEnd/assets/js/api.js:281-290, 419-439`
   - `src/main/resources/FrontEnd/src/pages/auth.html:114-137`
6. **Evidence summary:** (1) `AuthRegisterRequest` enforces `username` `@Size(min=4, max=50)`, `password` `@Size(min=6, max=100)`, and `displayName` `@Size(min=2, max=40)` + `@Pattern("^[^<>]+$")`, whereas the quick-register modal (`api.js:423`) accepts `minlength="3"` for username (letting 3-character usernames submit and fail server-side with `400`), and `auth.html:114-137` omits `minlength`/`maxlength`/`pattern` HTML constraints on all register fields. (2) Although `/api/v1/auth/logout` is `permitAll` (`SecurityConfig:57`), `JwtAuthenticationFilter:54-92` runs on every request with an `Authorization: Bearer ...` header; when `api.performLogout()` (`api.js:288`) sends an already-expired JWT, the filter catches `AuthenticationException` and returns HTTP `401` before `AuthController.logout()` executes (silently swallowed by `try/catch` in `api.js:289`).
7. **User or business impact:** 3-char usernames fail late on submit; users with expired tokens get HTTP 401 in browser dev tools during logout (though client local auth still clears).
8. **Technical impact:** `AuthController.logout` cannot gracefully handle idempotent logout when a caller supplies an expired Bearer token, preventing clean HTTP 200 contract compliance.
9. **Reproduction/verification status:** Verified statically across DTO, filter, HTML, and JS.
10. **Recommended next step:** Align HTML/JS registration input constraints (`minlength="4"` username, `minlength="2"` `maxlength="40"` displayName, `minlength="6"` password) with `AuthRegisterRequest`, and bypass strict expiry failure specifically on `/api/v1/auth/logout` (or treat expired tokens as already unauthenticated on logout).
11. **Whether PO approval is required:** **No** for aligning existing constraints/logout behavior (password strength policy itself belongs to `D-10`).

#### `CF-06` (Original: `F-15`)
1. **Finding ID(s):** `CF-06` (Primary: `F-15`).
2. **Consolidated title:** `P61SqlServerIntegrationTest` (and `MainTests`) lack internal `SELECT DB_NAME()` verification and `DatasourceSafetyPostProcessor` misses JDBC `database=` alias.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE`
4. **Current severity:** `P1 — High`
5. **Affected module/file/endpoint:**
   - `src/test/java/org/example/P61SqlServerIntegrationTest.java:34-36, 61-269`
   - `src/test/java/org/example/MainTests.java:1-12`
   - `src/main/java/org/example/config/DatasourceSafetyPostProcessor.java:20-55`
   - Compare safe tests: `P2VolcardQuizIntegrationTest.java:55-57`, `P3RpgIntegrationTest.java:38-40`, `P3SecurityIntegrationTest.java:44-46`
6. **Evidence summary:** Three older integration test suites (`P2`, `P3Rpg`, `P3Security`) explicitly execute `SELECT DB_NAME()` and abort unless equal to `GamifiedLearningPlatform_P6_Test`. In contrast, `P61SqlServerIntegrationTest` (which inserts test users `p61a_*`/`p61b_*`, campaigns, skills, and recall challenges) checks only `@EnabledIfEnvironmentVariable(named = "RUN_P61_SQL_IT", matches = "true")` without verifying `DB_NAME()`. Meanwhile, `DatasourceSafetyPostProcessor:21` blocks `databaseName=GamifiedLearningPlatform` in non-`prod` profiles unless `APP_ALLOW_PRIMARY_DB=true`, but `PRIMARY_DB_PATTERN` does not match SQL Server JDBC synonym `database=GamifiedLearningPlatform` (`database=` instead of `databaseName=`) and does not activate if `prod` profile is active during a test run. `MainTests` (`@SpringBootTest` without `@EnabledIfEnvironmentVariable`) has no DB check at all.
7. **User or business impact:** Accidental test execution with `APP_ALLOW_PRIMARY_DB=true`, `prod` profile, or `database=GamifiedLearningPlatform` URL alias could pollute or mutate the main `GamifiedLearningPlatform` database with test user/session rows.
8. **Technical impact:** Inconsistent test safety invariants across the integration test suite.
9. **Reproduction/verification status:** Verified statically across all five integration test classes and `DatasourceSafetyPostProcessor`; `P61SqlServerIntegrationTest` was not executed in Stage 3 (`NOT VERIFIED` on current HEAD).
10. **Recommended next step:** Add an explicit `SELECT DB_NAME()` assertion (`GamifiedLearningPlatform_P6_Test`) in `@BeforeEach` / test start of `P61SqlServerIntegrationTest` (and gate `MainTests` or validate DB safety), and extend `DatasourceSafetyPostProcessor` pattern to `(?:databaseName|database)\s*=\s*GamifiedLearningPlatform`.
11. **Whether PO approval is required:** **No** (strict engineering DB-safety safeguard).

#### `CF-07` (Original: `F-06`, `F-21` — Consolidated Server-Authority & Wave-Transition Issue)
1. **Finding ID(s):** `CF-07` (Primary: `F-06`, `F-21`; Secondary link: `CF-08` / `F-31`, `CF-09` / `F-14`, `CF-12` / `F-24`).
2. **Consolidated title:** Client-side Raid combat authority (boss turns, HP loss, turn limits, defeat), Wave 1–4 transition desync, premature Core Word victory & unused `BossActionEvent`/`RaidRound`.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE` *(for client combat ownership, unused server entities, Wave 1–4 `submitWord` animation skip, and `guessCoreWord` premature victory code paths; live multi-wave browser/SQL runtime behavior remains `HYPOTHESIS — NEEDS REPRODUCTION` in E2E)*.
4. **Current severity:** `P1 — High` *(Justification for **P1** rather than **P0**: Raid sessions are startable, playable, and completable end-to-end on both backend and Demo preview with server validation of word paths/lexicon, skill costs/cooldowns, and wave HP; no SQL DB corruption is demonstrated. Severity is P1 because player survival/defeat integrity is unenforced server-side and verified multi-wave UI transitions malfunction in Waves 1–4 / Core Word finishes).*
5. **Affected module/file/endpoint:**
   - Backend: `LexRaidServiceImpl.java:24-30, 485-602, 721-840, 937-1022, 1120-1132, 1784-1849`; `BossActionEvent.java:1-35`; `BossActionEventRepository.java`; `RaidRound.java:1-44`; `RaidRoundRepository.java`
   - Frontend: `minigame.js:1074, 1415-1456, 1631-1636, 1697-1752, 1826-1863, 1964-1976, 2026-2054, 2390-2440`
6. **Evidence summary (Segmented per Architectural vs Confirmed Defects vs Unreproduced):**
   - **1. Confirmed Architectural Limits (Client-Authoritative Combat):** Backend `LexRaidServiceImpl` validates word submissions (`submitWord`), skill casts (`castSkill`), and core-word guesses (`guessCoreWord`), and computes Boss HP/Shield damage plus `waveIndex` advancement (`resolveWaveAdvanceOrWin:1784-1830`). However, the server **never** executes boss counterattacks, **never** reduces `raidSession.playerHp` (`playerHp` can only increase via heal skills at `736`), **never** increments `raidSession.currentRound` (`applySync:1122`), and **never** enforces turn limits/round timers on the backend. Both `BossActionEventRepository` and `RaidRoundRepository` exist in source with zero references from any service or controller. In `minigame.js:1415-1456`, `bossTurn()` computes all damage to `state.playerHp` and defeat (`playerHp <= 0 || turn > maxTurns`), then calls `finishBattle(false)` -> `POST /finish`. Server `finalizeGameSessionAndAward:1056-1060` determines `WON` vs `LOST` purely from whether all waves have `bossHpRemaining <= 0`; thus a modified client could simply omit timeout/boss defeat or call `/finish` only on win.
   - **2. Confirmed Backend-to-Frontend Wave 1–4 `submitWord` Transition Defect:** In `LexRaidServiceImpl.resolveWaveAdvanceOrWin:1797-1810`, killing a Wave 1–4 enemy (`waveIdx < totalWaves`) increments `waveIndex` (`+1`), sets `bossHpRemaining` and `bossShieldRemaining` to the *next* wave enemy's full `maxHp`/`shield`, and returns `false` (`bossClearedAllWaves = false`). In `minigame.js:1826-1863` (`submitWord`), `state.bossHp` is overwritten with `backendResult.bossHpRemaining` (now positive for Wave `N+1`!), and line `1965` checks `if (state.bossHp <= 0)` — which is **false** for Waves 1–4 kills via word submit! Consequently, `triggerBossDeathAndNextWave()` (`1697-1738`), boss death animation (`playBossDeath`), and new boss entrance (`playBossSpawn`) **never trigger** after a Wave 1–4 killing word (`castSkill:2418-2422`, by contrast, explicitly detects `Number(state.waveIndex) > prevWave` and triggers `playBossSpawn`).
   - **3. Confirmed Frontend `guessCoreWord` Premature Victory Defect:** In `minigame.js:2026-2054`, when `backendResult.accepted` is true on `guessCoreWord`, line `2031` unconditionally sets `state.bossHp = 0; // set HP to 0 for transition` (discarding `backendResult.bossHpRemaining`!), computes `moved = state.currentCoreIndex > previousIndex` (`2039`), and if `!moved` (e.g., solving the final/single Core Word while still on Wave 1–4, or when core damage did not drop Wave 5 Boss HP to `0`), line `2051` invokes `triggerBossDeathAndVictory()`, calling `finishBattle(true)` even though server `raidSession.status` is still `ACTIVE` and `waveIndex < totalWaves` (which causes backend `/finish` to score it as `LOST` at `1056-1060`!).
   - **4. Unreproduced Live Behavior:** Exact Phaser sprite synchronization timing, race conditions between rapid word/skill inputs during `setTimeout` wave animations (`950ms`/`1500ms`), and live DB `WON`/`LOST` discrepancy during real multi-wave browser sessions have not been reproduced in a live E2E test.
7. **User or business impact:** Players killing Waves 1–4 via words abruptly see a healed/new enemy bar without death/entrance animations; solving a Core Word on early waves or non-lethal HP can prematurely end a run in defeat screen or mismatched `LOST` status; cheating clients can bypass boss attacks and turn limits entirely.
8. **Technical impact:** Split combat state between `minigame.js` local state and SQL `RaidSession`; `BossActionEvent`/`RaidRound` schema tables are dead weight unless server-side turns are implemented (`D-02`).
9. **Reproduction/verification status:** Static code behavior verified verbatim in Java and JS; runtime multi-wave E2E execution is **NOT VERIFIED**.
10. **Recommended next step:** Pending PO decision `D-02`, immediately fix frontend `submitWord` wave-delta detection (`waveIndex > prevWave` matching `castSkill`) and `guessCoreWord` (`respect backendResult.raidStatus === 'WON'` & `backendResult.bossHpRemaining`/`waveIndex` instead of forcing `state.bossHp = 0` and checking only `moved`), and clarify combat authority architecture under `D-02`.
11. **Whether PO approval is required:** **Yes (`D-02`)** for combat authority model; frontend wave-sync/premature-victory bugfixes (`minigame.js`) are urgent technical fixes independent of authority expansion.

#### `CF-08` (Original: `F-31`)
1. **Finding ID(s):** `CF-08` (Primary: `F-31`; Secondary link: `CF-07` / `F-06,F-21`, `CF-09` / `F-14`).
2. **Consolidated title:** `submitWord` ignores optional `actionId` idempotency; `/finish` sends ignored client score fields & lacks concurrent replay protection verification.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE` *(DTO/service/JS gap verified statically; true concurrent multi-request duplicate behavior remains `HYPOTHESIS — NEEDS REPRODUCTION`)*.
4. **Current severity:** `P2 — Medium`
5. **Affected module/file/endpoint:**
   - `LexRaidSubmitWordRequest.java:19` (`actionId` field present, not `@NotBlank`)
   - `LexRaidServiceImpl.java:408-602` (`submitWord`), `1025-1132` (`finalizeGameSessionAndAward`, `applySync`)
   - `minigame.js:1631-1636, 1754-1799`
6. **Evidence summary:** While `castSkill` requires `@NotBlank actionId` (`LexRaidCastSkillRequest:12`) and persists/checks `UQ_skill_cast_session_action` (`624-650`), `LexRaidSubmitWordRequest:19` defines an optional `actionId` that `minigame.js:1798` never sends and `LexRaidServiceImpl.submitWord` never reads or persists (`word_submit_events` has no `action_id`). Sequential replay of the *same* valid word is mitigated by pessimistic `findSessionForUpdate` + `alreadyUsed` check (`450-451`) and client `state.isSubmitting` (`1755-1756`), **but** invalid retries, network timeouts with resend, or multi-core retries lack idempotent replay semantics returning the original result DTO cleanly. Additionally, `minigame.js:1631-1635` still transmits client `scoreTotal`, `xpEarned`, `coinsEarned` in `/finish` (which backend `finalizeGameSessionAndAward:1043-1076` rightly ignores in favor of event-recalculated totals, creating misleading contract bloat).
7. **User or business impact:** Transient network drops during `submitWord` cannot safely idempotently return the already-processed turn result on client retry, instead yielding `"Word da duoc dung trong tran nay"` rejection + client desync.
8. **Technical impact:** Asymmetric idempotency design between `castSkill` and `submitWord`; misleading `/finish` payload DTO fields.
9. **Reproduction/verification status:** Verified statically; concurrent thread race on `submitWord` has not been tested.
10. **Recommended next step:** Wire `actionId` propagation from `minigame.js` -> `LexRaidSubmitWordRequest` -> `WordSubmitEvent` unique `(raid_session_id, action_id)` (mirroring `castSkill`), and strip ignored client reward fields from `/finish`.
11. **Whether PO approval is required:** **No** (technical idempotency & API contract cleanup).

#### `CF-09` (Original: `F-14`)
1. **Finding ID(s):** `CF-09` (Primary: `F-14`; Secondary link: `CF-07`, `CF-08`).
2. **Consolidated title:** Unbounded open `GameSession` / `RaidSession` creation and absent TTL or abandonment cleanup.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE`
4. **Current severity:** `P2 — Medium`
5. **Affected module/file/endpoint:**
   - `LexRaidServiceImpl.java:237-337` (`startSession`)
   - `QuizServiceImpl.java:61+` (`startSession`)
   - `GameSessionRepository.java`, `RaidSessionRepository.java`
6. **Evidence summary:** Every call to `POST /api/v1/lex-raid/sessions/start` or `POST /api/v1/quiz/sessions/start` unconditionally inserts new `IN_PROGRESS` `GameSession` (and `ACTIVE` `RaidSession`) rows without closing prior unfinished sessions for the user, imposing per-user concurrent open-session caps, or running any scheduled `@Scheduled` reaper/expiration job. Similarly, `MasteryRecallChallenge` (`MasteryServiceImpl:69-119`) also lacks expired-row purge.
7. **User or business impact:** Users refreshing browsers or abandoning matches accumulate orphaned `ACTIVE`/`IN_PROGRESS` sessions indefinitely.
8. **Technical impact:** Unbounded table growth (`game_sessions`, `raid_sessions`, `board_snapshots`) and stale `ACTIVE` rows complicate analytics, support, and single-active-session enforcement.
9. **Reproduction/verification status:** Verified statically across repositories and service classes (no `@Scheduled` tasks or open-session queries exist).
10. **Recommended next step:** Implement PO-approved session retention/auto-abandonment rules (`D-15`)—e.g., single active session per user/mode or automatic `ABANDONED` transition on new start + TTL sweep.
11. **Whether PO approval is required:** **Yes (`D-15`)**.

#### `CF-10` (Original: `F-07`)
1. **Finding ID(s):** `CF-10` (Primary: `F-07`; Secondary link: `CF-08` / `F-31`, `CF-11` / `F-02`).
2. **Consolidated title:** Reward ledger idempotency depends on application-level JPA locking without a DB unique constraint on `reward_transactions`.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE`
4. **Current severity:** `P2 — Medium`
5. **Affected module/file/endpoint:**
   - `LexRaidServiceImpl.java:1032-1103` (`findByIdForUpdate`, `"LEX_RAID_FINISH"`)
   - `QuizServiceImpl.java:112, 193-205` (`findByIdForUpdate`, `"QUIZ_COMPLETE"`)
   - `RewardTransaction.java:1-41`, `RewardTransactionRepository.java:11`
   - `claude-paste/nhom1_script_GPL_v2_ddl_no_inserts.sql:860-873, 1831-1832`
6. **Evidence summary:** Contrary to earlier 2026-12-04 audit logs (`BUG-013`), current source in BOTH `QuizServiceImpl:193-205` and `LexRaidServiceImpl:1089-1102` acquires JPA `@Lock(LockModeType.PESSIMISTIC_WRITE)` on `GameSession` via `findByIdForUpdate`, enforces `COMPLETED` status early-return, and guards `RewardTransaction` creation with `!existsBySourceTypeAndSourceId(...)`. **However**, `dbo.reward_transactions` in SQL DDL (`860-873`) has **no** `UNIQUE` constraint or unique index on `(source_type, source_id)` where `source_id IS NOT NULL` (only `PK` and non-unique `IX_reward_transactions_user_id_created_at`). Furthermore, fallback `.orElseGet(findById)` in unit-mocked paths disables lock guarantees if the primary query is unavailable or non-locking.
7. **User or business impact:** Under normal serialized JPA execution duplicate rewards are prevented, **but** lacking a DB-level unique constraint removes defense-in-depth against future code paths, batch jobs, or read-committed edge cases inserting double XP/Coin credits.
8. **Technical impact:** Schema invariant gap; **concurrent duplicate payout is NOT reproduced or demonstrated at runtime**.
9. **Reproduction/verification status:** Verified statically in Java and DDL; concurrent DB stress test is `NOT VERIFIED`.
10. **Recommended next step:** Add a filtered unique index in SQL Server on `dbo.reward_transactions (source_type, source_id) WHERE source_id IS NOT NULL` (following verification of no existing duplicate rows in target DBs) and add integration concurrency test on `P6_Test`.
11. **Whether PO approval is required:** **No** (technical data-integrity hardening).

#### `CF-11` (Original: `F-02`)
1. **Finding ID(s):** `CF-11` (Primary: `F-02`; Secondary link: `CF-12` / `F-24`).
2. **Consolidated title:** Uncapped Practice, Raid replay, and Quiz completion rewards alongside zero Coin spending mechanics.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE`
4. **Current severity:** `P2 — Medium`
5. **Affected module/file/endpoint:**
   - `QuizServiceImpl.java:61+, 193-205`
   - `RpgProgressionServiceImpl.java:76-132`
   - `LexRaidServiceImpl.java:1068-1103`
6. **Evidence summary:** Backend `QuizServiceImpl.startSession` permits creating unlimited new `GameSession` runs on the same `questionSetId`, awarding 10–60 XP and 5–30 Coins (`RpgProgressionServiceImpl:76-85`) on every completed replay with zero daily cap or diminishing returns. Likewise, `LexRaidServiceImpl.finalizeGameSessionAndAward:1068-1103` awards full computed XP and Coins for every completed Raid run regardless of prior clears or `PRACTICE` mode (`playMode` only gates `clearCount`, stars, and campaign milestones). Across the entire repository, no backend endpoint or frontend view deducts `users.coins`.
7. **User or business impact:** Players can farm arbitrary levels, XP, and Coins by repeating easy quizzes or Practice stages, while accumulated Coins have zero utility or motivation loop.
8. **Technical impact:** Economy progression is uncalibrated and lacks transaction debit paths.
9. **Reproduction/verification status:** Verified statically across all reward-granting services.
10. **Recommended next step:** Present economy options to PO under `D-01` (Practice rewards) and `D-16` (Coin economy/sink) before imposing caps or introducing a shop/spend endpoint.
11. **Whether PO approval is required:** **Yes (`D-01`, `D-16`)**.

#### `CF-12` (Original: `F-24`)
1. **Finding ID(s):** `CF-12` (Primary: `F-24`; Secondary link: `CF-11` / `F-02`, `CF-13` / `F-36`).
2. **Consolidated title:** Practice Mode contradicts UI "no ranked reward" notice by awarding SQL XP/Coins, and mid-run mode switching corrupts Campaign rules.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE`
4. **Current severity:** `P1 — High`
5. **Affected module/file/endpoint:**
   - `src/main/resources/FrontEnd/assets/js/minigame.js:288, 572-573, 704-737, 1448, 2687, 2770-2771`
   - `src/main/java/org/example/service/LexRaidServiceImpl.java:1068-1116, 1224-1228`
6. **Evidence summary:** Two verified inconsistencies: (1) UI text at `minigame.js:733` tells users `"Practice Mode: không giới hạn thời gian · mở rộng gợi ý học từ vựng (không tính thưởng xếp hạng)"`, yet `LexRaidServiceImpl:1068-1103` still grants full XP (`calculateLexRaidXp`) and Coins (`calculateLexRaidCoins`) for `PRACTICE` sessions (`"LEX_RAID_FINISH (PRACTICE · ...)"`), which advances account rank/level (`users.xp_total`, visible on Leaderboard!). (2) In `minigame.js:704-737, 2770-2771`, clicking `#modePracticeBtn` during an active authenticated `CAMPAIGN` `RaidSession` mutates local `state.playMode = 'practice'` (disabling round countdown `timeSec = 0`, raising `freeHints = 99`, setting `allowFirstLetter = true`, and raising client `maxTurns = 99`) **without calling or updating the server `RaidSession.playMode`**. Upon victory, `/finish` settles the session as **`CAMPAIGN`**, unlocking stages, stars, Skill Points, and Arcane Mage using Practice assists.
7. **User or business impact:** Misleads users about Practice rewards, skews leaderboard XP, and lets Campaign runs be beaten without timers or hint caps.
8. **Technical impact:** Unsynchronized mutable client mode flag (`state.playMode`) decoupled from immutable `RaidSession.playMode`.
9. **Reproduction/verification status:** Verified statically in `minigame.js` and `LexRaidServiceImpl.java`; live browser replay is `NOT VERIFIED`.
10. **Recommended next step:** Lock `#modeCampaignBtn` / `#modePracticeBtn` switching once a SQL `RaidSession` is active (or require starting a new session on mode switch), and implement PO-approved reward rules for Practice under `D-01`.
11. **Whether PO approval is required:** **Yes (`D-01`)** for Practice reward policy; locking mid-battle rule tampering is a technical integrity fix.

#### `CF-13` (Original: `F-36`)
1. **Finding ID(s):** `CF-13` (Primary: `F-36`; Secondary link: `CF-01` / `F-01`, `CF-12` / `F-24`).
2. **Consolidated title:** `?mode=practice` opens locked Stage 2–6 encounters directly in UI and backend `startSession`.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE`
4. **Current severity:** `P2 — Medium`
5. **Affected module/file/endpoint:**
   - `src/main/resources/FrontEnd/assets/js/minigame.js:2540, 2579-2589, 2687`
   - `src/main/resources/FrontEnd/assets/js/account.js:617`
   - `src/main/java/org/example/service/LexRaidServiceImpl.java:191-263`
6. **Evidence summary:** Both `account.js:617` (rendering a `"Luyện tập"` link directly on `LOCKED` chapters) and `minigame.js:2579` (`else if (requestedStageParam > 1 && !isPracticeBoot ...)`) intentionally exempt `mode=practice` from stage unlock checks. Backend `LexRaidServiceImpl.startSession:244` also checks `if ("CAMPAIGN".equals(playMode))` for prior-stage completion, letting `PRACTICE` boot any Stage `2..6`, while `GET /stages/{stageId}/runtime` (`193`) serves locked-stage vocabulary/clues openly to anyone. Although `PRACTICE` cannot increment `clearCount`, it reveals higher-chapter bosses/content and currently awards XP/Coins (`CF-12`).
7. **User or business impact:** Unclear whether practicing un-unlocked chapters is a deliberate sandbox feature or an unintended progression bypass.
8. **Technical impact:** Stage-gating invariant differs across Campaign vs Practice endpoints.
9. **Reproduction/verification status:** Verified statically across `account.js`, `minigame.js`, and `LexRaidServiceImpl`.
10. **Recommended next step:** Confirm with PO whether locked stages should remain accessible in Practice (`D-01`, `D-04`, `D-06`), and gate `/runtime` exposure accordingly.
11. **Whether PO approval is required:** **Yes (Product intent tied to `D-01`, `D-04`)**.

#### `CF-14` (Original: `F-30`)
1. **Finding ID(s):** `CF-14` (Primary: `F-30`).
2. **Consolidated title:** Stage 5–6 Skill Point reward discrepancy (`+3` backend vs `+4` frontend) and HUD turn-limit display mismatch (`/5` vs `10`/`99`).
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE`
4. **Current severity:** `P2 — Medium`
5. **Affected module/file/endpoint:**
   - `src/main/java/org/example/service/ProgressionServiceImpl.java:274` (`stageOrder <= 3 ? 2 : 3`)
   - `src/main/resources/FrontEnd/assets/js/raid-registry.js:169, 190, 211, 232, 253, 274`
   - `src/main/resources/FrontEnd/assets/js/minigame.js:1074, 1448, 2606`
6. **Evidence summary:** `raid-registry.js:253, 274` advertises `+4 SP` for Stage 5 and Stage 6 first-clears (shown in Character Hall Chapter Map `account.js:613` and Demo progression `progression-store.js:449-451`), whereas authoritative backend `ProgressionServiceImpl.recordCampaignVictoryMilestones:274` awards `stageOrder <= 3 ? 2 : 3` -> **`+3 SP`** for Stages 4, 5, and 6 (total divergence of 2 SP in SQL vs Demo!). Separately, `minigame.js:1074` renders HUD text `` `${state.turn}/${state.stage?.turnLimit || 5}` `` (`"/5"`), while `minigame.js:1448` evaluates turn defeat using `maxTurns = state.playMode === 'practice' ? 99 : Math.max(Number(state.stage?.turnLimit || 5), 10)`, causing turns `6/5`..`10/5` before defeat in Campaign and up to `99/5` in Practice.
7. **User or business impact:** Players clearing Stages 5–6 in SQL mode receive fewer Skill Points than the UI Chapter Map promises; during Raid combat, players see misleading `/5` turn limits (e.g., `7/5`).
8. **Technical impact:** Catalog drift between JS `RaidRegistry` and Java `ProgressionServiceImpl` plus hardcoded UI denominator fallback in `minigame.js`.
9. **Reproduction/verification status:** Verified statically across Java and JS sources.
10. **Recommended next step:** Fix `minigame.js:1074` HUD denominator to display `maxTurns` dynamically (pure technical bugfix), and apply PO decision `D-11` (`+3` vs `+4 SP` for Stages 5–6) identically across `ProgressionServiceImpl` and `raid-registry.js`.
11. **Whether PO approval is required:** **Yes (`D-11`)** for Stage 5–6 SP reward; HUD denominator alignment is technical (`No`).

#### `CF-15` (Original: `F-03`)
1. **Finding ID(s):** `CF-15` (Primary: `F-03`; Secondary link: `CF-16` / `F-09`, `CF-18` / `F-35`).
2. **Consolidated title:** Mastery score increases from Raid word discovery without Recall, with conflicting metrics and no SRS/demotion on failure.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE`
4. **Current severity:** `P2 — Medium`
5. **Affected module/file/endpoint:**
   - `LexRaidServiceImpl.java:1152-1185` (`updateWordMastery`)
   - `MasteryServiceImpl.java:53-54, 155-194`
   - `UserWordMastery.java:1-52`
6. **Evidence summary:** Every valid topic word found (`+8`) or Core Word guessed (`+12`) in Lex Raid calls `updateWordMastery:1178-1180`, promoting `masteryState` to `"FOUND"`, `"GUESSED"`, and finally `"MASTERED"` at `masteryScore >= 50` purely from combat board discovery, with zero Recall verification required (`timesAnsweredCorrect` remains `0`). Meanwhile, `MasteryServiceImpl:53-54` calculates `uniqueReviewed` using `timesAnsweredCorrect > 0` while `mastered` uses `masteryState == "MASTERED"`, allowing a word to be `"MASTERED"` without ever being `"reviewed"`. On Recall submission (`MasteryServiceImpl:185-194`), wrong answers increment `weaknessScore` (+10) but never decrease `masteryScore` or demote `"MASTERED"`, and `UserWordMastery` contains no spaced-repetition scheduling fields (`dueDate`, `intervalDays`, `easeFactor`).
7. **User or business impact:** Educational credibility is weakened: repeating simple word finds in Raid marks words `"MASTERED"` without testing meaning recall, and forgotten words never trigger review decay.
8. **Technical impact:** Schema (`user_word_mastery`) lacks SRS interval metadata; business state machine diverges between discovery and recall endpoints.
9. **Reproduction/verification status:** Verified statically in `LexRaidServiceImpl`, `MasteryServiceImpl`, and `UserWordMastery` entity; Stage 3 documented same behavior.
10. **Recommended next step:** Present pedagogical options to PO (`D-03`) before altering mastery scoring thresholds, demotion rules, or adding SRS columns.
11. **Whether PO approval is required:** **Yes (`D-03`)**.

#### `CF-16` (Original: `F-09`)
1. **Finding ID(s):** `CF-16` (Primary: `F-09`; Secondary link: `CF-17` / `F-22`, `CF-20` / `F-11,F-19`, `CF-09` / `F-14`).
2. **Consolidated title:** Recall Challenge omits option-membership validation on submit, creates unbounded DB rows & relies on alphabetical Top-40 distractors.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE`
4. **Current severity:** `P2 — Medium`
5. **Affected module/file/endpoint:**
   - `MasteryServiceImpl.java:69-119, 122-194`
   - `MasteryRecallChallenge.java:1-41`
   - `MasteryController.java:28-41`
6. **Evidence summary:** In `MasteryServiceImpl.submitRecallAttempt:150-152`, the server verifies ownership, `wordId`, single-use `consumedAt`, and `expiresAt`, **but** checks `expected.equals(submitted)` without verifying that `submitted` belongs to `challenge.getOptionsJson()`. Additionally, `generateRecallChallenge:69-119` inserts a new row into `mastery_recall_challenges` on every call without expiring or limiting open/active challenges per `(user_id, word_id)`, and constructs distractors by querying `findTop40ByVocabularySetVocabularySetIdOrderByWordTextAsc` (`79`)—taking the first 2 non-matching normalized words (`80-84`) and sorting all 3 options alphabetically (`95`). Notice alphabetical distractor sampling biases distractors whenever sets exceed 40 words.
7. **User or business impact:** Repeatedly generating challenges creates predictable Top-40 distractors from A-sorted words; unbounded challenge generation adds DB bloat; missing option-set membership weakens challenge integrity.
8. **Technical impact:** Missing validation check against `optionsJson`, static/predictable distractor query (`CF-20`), and unbounded table growth (`CF-09`).
9. **Reproduction/verification status:** Verified statically in `MasteryServiceImpl.java`.
10. **Recommended next step:** Validate that `submittedWord` matches one of the deserialized entries in `challenge.getOptionsJson()`, revoke prior unconsumed challenges per `(user, word)` or cap generation rate, and randomize distractors across the full set (`D-06`).
11. **Whether PO approval is required:** Partial (**No** for `optionsJson` check and unconsumed challenge cleanup; **`D-06`** governs vocabulary/distractor selection rules).

---
*(Section 6 Detailed Records continue with `CF-17` through `CF-33` below.)*

#### `CF-17` (Original: `F-22`)
1. **Finding ID(s):** `CF-17` (Primary: `F-22`; Secondary link: `CF-16` / `F-09`, `CF-27` / `F-23`).
2. **Consolidated title:** Character Hall Word Mastery reads `localStorage['glp.wordJournal']` instead of `/api/v1/mastery` items and falls back by array index `liveMastery.items[idx]`.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE` *(UI code path & wrong-index fallback verified statically; runtime browser trigger depends on divergence between `glp.wordJournal` and `liveMastery.items`)*.
4. **Current severity:** `P1 — High`
5. **Affected module/file/endpoint:**
   - State source: `localStorage['glp.wordJournal']` (`account.js:639`) vs `GET /api/v1/mastery` (`MasteryController.java:21-26`)
   - State consumer: `account.js:636-730` (`renderMasteryTab`)
   - API calls: `POST /api/v1/mastery/recall-challenge`, `POST /api/v1/mastery/recall` (`api.js:612`)
6. **Evidence summary:** Although `refreshAccountSession()` (`account.js:847-852`) fetches `liveMastery` from `GET /api/v1/mastery`, `renderMasteryTab()` (`639-672`) ignores `liveMastery.items` when building the word list and instead renders `JSON.parse(localStorage.getItem('glp.wordJournal') || '[]')`. When the player clicks `"Kiểm tra nhớ từ"` on index `idx` (`688-699`), line `698` resolves `serverItem` via:
   `(liveMastery?.items || []).find((m) => String(m.wordText || '').trim().toUpperCase() === upperWord) || (liveMastery?.items || [])[idx]`.
   Whenever the journal contains Global Lexicon words (not in `vocabulary_words`), words from a previous user account, or words in a different sort order from `liveMastery.items`, `.find(...)` returns `undefined` and **`|| (liveMastery?.items || [])[idx]` silently selects an unrelated SQL `wordId` at index `idx`**, generating a Recall Challenge (`createMasteryChallenge(serverItem.wordId)`) for a completely different database word while the user believes they are reviewing row `idx`.
7. **User or business impact:** Corrupts personal mastery accuracy and creates confusing mismatch between displayed journal words and SQL mastery progress, especially across accounts or Demo-to-SQL transitions.
8. **Technical impact:** Coupling UI list rendering to `localStorage['glp.wordJournal']` while submitting SQL IDs from `liveMastery.items` violates single-source-of-truth indexing.
9. **Reproduction/verification status:** Verified statically in `account.js:639, 695-717`; browser E2E reproduction is `NOT VERIFIED`.
10. **Recommended next step:** In `BACKEND_CONNECTED` mode, render Character Hall Word Mastery directly from `liveMastery.items`, pass explicit `data-word-id` attributes rather than positional `idx`, and remove the `[idx]` fallback completely.
11. **Whether PO approval is required:** **No** (clear technical frontend defect).

#### `CF-18` (Original: `F-35`)
1. **Finding ID(s):** `CF-18` (Primary: `F-35`; Secondary link: `CF-15` / `F-03`).
2. **Consolidated title:** Volcard displays the target English word visibly on screen while running the SQL Recall Challenge prompt.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE`
4. **Current severity:** `P2 — Medium`
5. **Affected module/file/endpoint:**
   - `src/main/resources/FrontEnd/src/pages/volcard.html:131-158, 183` (`#flashWord`, `#flashMeaningVi`, `#volcardRecallBox`)
   - `src/main/resources/FrontEnd/assets/js/volcard.js:176-215, 371-374`
6. **Evidence summary:** When the user clicks `#volcardRecallBtn` (`volcard.js:199-215`), `#volcardRecallBox` (`volcard.html:183`) renders `"Chọn từ tiếng Anh đúng với nghĩa ..."` and three choice buttons (`183-189`). Throughout this interaction, the flashcard pane remains visible with `elWord.textContent = wordText` (`volcard.js:371`) on the front face and `elMeaningVi.textContent = "Từ gốc: " + wordText` (`374`) on the back face.
7. **User or business impact:** Learners see the exact answer right next to the Recall quiz options, turning active memory recall into trivial visual matching and inflating `timesAnsweredCorrect` and `MASTERED` status.
8. **Technical impact:** `renderRecallBox()` does not toggle a hidden/masked state class on `#flashCard`.
9. **Reproduction/verification status:** Verified statically in `volcard.html` and `volcard.js`.
10. **Recommended next step:** While `state.activeChallenge` is open, mask or conceal `#flashWord` / `"Từ gốc: ..."` in `#flashCard` until the Recall attempt is submitted.
11. **Whether PO approval is required:** **No** (technical UX fix aligned with `D-03`).

#### `CF-19` (Original: `F-10`)
1. **Finding ID(s):** `CF-19` (Primary: `F-10`; Secondary link: `CF-15` / `F-03`, `CF-17` / `F-22`, `CF-20` / `F-11,F-19`).
2. **Consolidated title:** Vocabulary word identity and mastery records are scoped per `vocabulary_set_id` rather than normalized word globally.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE`
4. **Current severity:** `P2 — Medium`
5. **Affected module/file/endpoint:**
   - Schema: `claude-paste/nhom1_script_GPL_v2_ddl_no_inserts.sql:1318-1339, 2071-2072, 2137-2138` (`UQ_vocabulary_words_set_normalized`, `UQ_user_word_mastery_user_id_word_id`)
   - Entities: `VocabularyWord.java:1-38`, `UserWordMastery.java:1-52`
   - Consumers: `LexRaidServiceImpl.java:448, 1154`, `MasteryServiceImpl.java:53-54`, `progression-store.js:524-529`, `account.js:698`
6. **Evidence summary:** In SQL Server DDL, `dbo.vocabulary_words` guarantees uniqueness only within a single set via `UQ_vocabulary_words_set_normalized (vocabulary_set_id, normalized_text)`, and `dbo.user_word_mastery` joins on `(user_id, word_id)`. If the same English word (e.g., `"deploy"` or `"contract"`) appears in two different sets—such as General vs IELTS Business or A2 vs C1 context—the database stores two distinct `word_id` rows and tracks mastery independently per set. Conversely, frontend `progression-store.js:524-529` and `account.js:698` normalize by `wordText.toUpperCase()`, collapsing multiple meanings/sets into a single uppercase string.
7. **User or business impact:** Players mastering a word in one context may appear unreviewed in another set's context—or, if merged naively, risk conflating distinct polysemous meanings or CEFR levels across domains.
8. **Technical impact:** Schema foreign keys (`stage_core_words`, `word_submit_events`, `mastery_recall_challenges`, `user_word_mastery`) tie deeply to `vocabulary_words.word_id`; frontend-backend semantic mismatch exists between string-level UI grouping and `word_id` backend keys.
9. **Reproduction/verification status:** Verified statically in DDL, JPA entities, and JS code.
10. **Recommended next step:** Present tradeoffs (contextual per-set mastery vs global normalized lemma/lexicon mastery vs cross-set propagation) to PO under `D-05` before changing schema or aggregation queries.
11. **Whether PO approval is required:** **Yes (`D-05`)**.

#### `CF-20` (Original: `F-11`, `F-19` — Consolidated Alphabetical Top-40 Selection Bias)
1. **Finding ID(s):** `CF-20` (Primary: `F-11`, `F-19`; Secondary link: `CF-16` / `F-09`).
2. **Consolidated title:** Deterministic `TOP 40 OrderByWordTextAsc` repository query biases Raid vocabulary pools, board bonus words & Recall distractors.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE`
4. **Current severity:** `P2 — Medium`
5. **Affected module/file/endpoint:**
   - `VocabularyWordRepository.java` (`findTop40ByVocabularySetVocabularySetIdOrderByWordTextAsc`)
   - `LexRaidServiceImpl.java:200-230` (`getStageRuntime`), `438` (`submitWord`), `975` (`guessCoreWord`), `1309` (`saveInitialBoardSnapshot`), `1640-1656` (`buildBoard`)
   - `MasteryServiceImpl.java:79-85` (`generateRecallChallenge`)
6. **Evidence summary:** Both `F-11` (stage/distractor `TOP 40` slice) and `F-19` (board bonus word selection) trace directly to `findTop40ByVocabularySetVocabularySetIdOrderByWordTextAsc`. In `LexRaidServiceImpl`: (a) `getStageRuntime:200` returns only the first 40 words starting with A–Z in the stage's vocabulary list and picks the first 12 board-eligible `topicWords` alphabetically; (b) `buildBoard:1640-1656` loops `for (VocabularyWord vWord : vocabulary)` sequentially (`OrderByWordTextAsc`) and stops at `if (bonusAdded >= 2) break`, **deterministically** seeding bonus board tiles from the first 1–2 alphabetically-earliest 3–7 letter words on every board (even though full-set matching at `submitWord:448` accepts any word in the set if its letters happen to appear). Simultaneously, `MasteryServiceImpl:79-84` uses the exact same `Top40 OrderByWordTextAsc` query and takes the first 2 non-matching distractors (`80-84`), biasing Recall quizzes toward A-starting distractors whenever a set has >40 words.
7. **User or business impact:** Learners repeatedly encounter the same early-alphabet words as Raid bonus targets and Recall distractors while words later in the alphabet receive far less board exposure and recall practice.
8. **Technical impact:** Hardcoded `Top40` ascending method couples board seeding (`buildBoard`), runtime catalog payloads (`getStageRuntime`), and distractor selection (`MasteryServiceImpl`) to insertion/alphabetical order rather than weighted mastery or seeded randomization.
9. **Reproduction/verification status:** Verified statically across `LexRaidServiceImpl` and `MasteryServiceImpl`.
10. **Recommended next step:** Obtain PO preference under `D-06` (seeded random, spaced-repetition weakness weighting, or mastery balancing), then refactor `buildBoard` bonus picking, `getStageRuntime` sampling, and `MasteryServiceImpl` distractor selection to sample across all active set words.
11. **Whether PO approval is required:** **Yes (`D-06`)**.

#### `CF-21` (Original: `F-32`)
1. **Finding ID(s):** `CF-21` (Primary: `F-32`; Secondary link: `CF-22` / `F-17`, `CF-23` / `F-16`).
2. **Consolidated title:** Volcard `getCards()` omits `vocabulary_sets.is_active` validation and `getTopics()` / UI do not mask empty active topics.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE`
4. **Current severity:** `P2 — Medium`
5. **Affected module/file/endpoint:**
   - `VolcardServiceImpl.java:32-94`
   - `GET /api/v1/volcard/topics`, `GET /api/v1/volcard/sets/{vocabularySetId}/cards` (`VolcardController.java:20-37`)
   - `volcard.js:473-509`
6. **Evidence summary:** While `VolcardServiceImpl.getTopics()` filters `!Boolean.FALSE.equals(topic.getIsActive())` and `getSetsByTopic()` filters active sets, `getCards(vocabularySetId, ...)` (`77-94`) retrieves the set via `vocabularySetRepository.findById` without checking `!Boolean.FALSE.equals(set.getIsActive())`, allowing direct URL/API access to cards in deactivated sets (such as archived `ja` seed templates from `P4_CONTENT_MIGRATION_UP.sql:24-28`). Additionally, `getTopics()` returns any active topic without filtering out topics that contain zero active sets or zero active cards; in `volcard.js:504-508`, selecting such a topic displays empty set/card controls (`"Không có từ nào trong bộ lọc này"`).
7. **User or business impact:** Archived/deactivated vocabulary sets remain directly queryable via `/cards`, and empty topics create dead-end navigation states in Volcard.
8. **Technical impact:** Inconsistent active-status predicates across read methods in `VolcardServiceImpl`.
9. **Reproduction/verification status:** Verified statically in `VolcardServiceImpl.java` and `volcard.js`.
10. **Recommended next step:** Enforce `!Boolean.FALSE.equals(set.getIsActive())` and topic active status check in `getCards()`, and filter `getTopics()` to only include topics that have >=1 active set with >=1 active word.
11. **Whether PO approval is required:** **No** (technical data-hygiene fix).

#### `CF-22` (Original: `F-17`)
1. **Finding ID(s):** `CF-22` (Primary: `F-17`; Secondary link: `CF-21` / `F-32`).
2. **Consolidated title:** Potential `totalWords` count discrepancy in `VolcardServiceImpl.getTopics()` when inactive sets or words exist.
3. **Evidence classification:** `CONDITIONAL` *(Promoted per Section 6: occurs only if an active `VocabularyTopic` owns at least one inactive `VocabularySet` or inactive `VocabularyWord` in the target database).*
4. **Current severity:** `P3 — Low`
5. **Affected module/file/endpoint:**
   - `VolcardServiceImpl.java:32-48` (`line 45`: `vocabularyWordRepository.countByVocabularySetTopicTopicId`)
   - `VocabularyWordRepository.java`
6. **Evidence summary:** `VolcardServiceImpl.getTopics()` filters active topics (`!Boolean.FALSE.equals(topic.getIsActive())`) and active sets (`32-48`), yet computes the topic's word total at line `45` via `vocabularyWordRepository.countByVocabularySetTopicTopicId(topic.getTopicId())`, which does not constrain `vocabularySet.isActive` or `word.isActive`. Note that in `P4_CONTENT_MIGRATION_UP.sql:19-28`, `JP_BASIC` deactivated both topic `is_active = 0` and its `ja` set `is_active = 0`—so on a cleanly migrated `P6_Test` DB without partial deactivations inside active topics, the count matches; if any active topic contains deactivated sets/words, `totalWords` on the topic DTO diverges from visible active cards.
7. **User or business impact:** Under mixed active/inactive children, topic badges over-report available flashcards relative to actual browsable sets.
8. **Technical impact:** Repository count query missing active predicates.
9. **Reproduction/verification status:** `CONDITIONAL` — static query gap verified; live SQL DB row distribution on `GamifiedLearningPlatform` / `P6_Test` not queried in Stage 3 or this task.
10. **Recommended next step:** Replace `countByVocabularySetTopicTopicId` with a query filtering `(set.isActive IS NULL OR set.isActive = true)` and `(word.isActive IS NULL OR word.isActive = true)`.
11. **Whether PO approval is required:** **No** (technical query fix).

#### `CF-23` (Original: `F-16`)
1. **Finding ID(s):** `CF-23` (Primary: `F-16`).
2. **Consolidated title:** Volcard `getCards()` loads full vocabulary set into JVM memory before filtering and pagination.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE`
4. **Current severity:** `P2 — Medium` *(primarily a future scalability concern if sets expand to thousands of words, not an acute performance failure at current small curated set sizes).*
5. **Affected module/file/endpoint:**
   - `VolcardServiceImpl.java:77-94` (`83`: `findByVocabularySetVocabularySetIdOrderByWordTextAsc`, `84-93`: Java stream `.filter(...)`, `.skip(safeOffset).limit(safeLimit)`)
   - `VocabularyWordRepository.java`
6. **Evidence summary:** `VolcardServiceImpl.getCards()` loads every `VocabularyWord` row belonging to `vocabularySetId` into Java memory on every page request, then applies `isActive`, CEFR filter, search substring filter, `.skip(safeOffset)`, and `.limit(safeLimit)` in JVM streams rather than executing SQL `WHERE`/`OFFSET ... FETCH NEXT` pagination.
7. **User or business impact:** Currently unnoticeable on small sets, **but** would degrade response latency and heap pressure if large multi-thousand-word IELTS/specialist corpora are imported.
8. **Technical impact:** Unnecessary full-set JPA entity hydration per page/filter navigation.
9. **Reproduction/verification status:** Verified statically in `VolcardServiceImpl.java:83-93`; load/benchmark testing not performed.
10. **Recommended next step:** Migrate CEFR, active status, search predicate, and `Pageable` slicing to Spring Data JPA / JPQL queries when refactoring Volcard filtering (`CF-21`, `CF-22`).
11. **Whether PO approval is required:** **No** (technical performance/scalability refactor).

#### `CF-24` (Original: `F-27`)
1. **Finding ID(s):** `CF-24` (Primary: `F-27`).
2. **Consolidated title:** Quiz Demo (`!isBackendConnected()`) displays real SQL `QuizSet` titles selected via public API but plays hardcoded OOP sample questions.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE`
4. **Current severity:** `P2 — Medium`
5. **Affected module/file/endpoint:**
   - `src/main/resources/FrontEnd/assets/js/games-lite.js:40-46, 141-193, 203, 281-298`
   - `GET /api/v1/quiz/sets` (`QuizController.java:21-24`, `SecurityConfig.java:62` `permitAll`)
6. **Evidence summary:** When unauthenticated (`isSql === false`) with a reachable backend, `games-lite.js:203` (`loadSets()`) still fetches real SQL sets from `permitAll` `GET /api/v1/quiz/sets` (e.g., `"IELTS Tech Core · Từ Vựng Công Nghệ"`, `"IELTS Business Core · Từ Vựng Kinh Doanh"` from `P4_CONTENT_MIGRATION_UP.sql:42, 98`) and renders them as selectable radio buttons (`161-171`). Yet clicking start (`190-192`) calls `startDemoSession()`, which ignores `selectedSetId` and unconditionally assigns `questions = [...fallbackQuestions]` (`285`)—the 5 hardcoded IT/OOP/CI/Idempotency/CoreWord demo questions (`40-46`). Note `QuizServiceImpl:47-65` also omits checking `questionSet.getStatus()` on `getQuestionSetDetail` and `startSession`.
7. **User or business impact:** Guest users pick a Business English or General Vocabulary Quiz set, then unexpectedly receive questions about Polymorphism, Authentication, CI, and Idempotency instead of the chosen topic.
8. **Technical impact:** `startDemoSession()` is decoupled from `GET /api/v1/quiz/sets/{questionSetId}` and lacks per-set demo metadata/question mapping or explicit "Sample IT Demo" separation.
9. **Reproduction/verification status:** Verified statically in `games-lite.js`.
10. **Recommended next step:** Present PO options under `D-12` (either fetch sanitized public read-only questions for the selected set in Demo without XP awards, or display only the clearly labeled Sample Quiz card in Demo mode), and fix `QuizServiceImpl` active-status checks on `/sets/{id}` and `/sessions/start`.
11. **Whether PO approval is required:** **Yes (`D-12`)**.

#### `CF-25` (Original: `F-20`)
1. **Finding ID(s):** `CF-25` (Primary: `F-20`; Secondary link: `CF-26` / `F-34`, `CF-27` / `F-23`, `CF-28` / `F-25`).
2. **Consolidated title:** Split-brain persistence between legacy `/api/v1/account/loadout` and RPG `/api/v1/progression/loadout` downgrades `arcane_mage` to `warrior`.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE`
4. **Current severity:** `P1 — High`
5. **Affected module/file/endpoint:**
   - `AccountServiceImpl.java:31, 137-139` (`ALLOWED_UNITS = Set.of("warrior", "lancer", "archer")`)
   - `AccountController.java:28-46` (`GET/PUT /api/v1/account/loadout`)
   - `ProgressionController.java:61-66` (`PUT /api/v1/progression/loadout`), `ProgressionServiceImpl.java:203-259`
   - `account.js:30-42, 798-815, 842-864`
   - `docs/sql/P6_1_MIGRATION_UP.sql:38-40, 101-112`
6. **Evidence summary:** Even though `P6_1_MIGRATION_UP.sql:38-40` altered SQL constraint `CK_user_loadouts_unit` to allow `'ARCANE_MAGE'`, Java `AccountServiceImpl.java:31, 91-101, 137-139` still hardcodes `ALLOWED_UNITS = Set.of("warrior", "lancer", "archer")` and throws HTTP `400` if `arcane_mage` is sent to `/api/v1/account/loadout`. Meanwhile, `ProgressionServiceImpl` persists `selected_hero_code` (including `arcane_mage`) in `user_progression_wallets` and skill decks in `user_hero_loadouts` via `/api/v1/progression/loadout`. On Save (`account.js:798-806`), connected mode calls **both** endpoints sequentially and explicitly substitutes `const dbUnit = state.unitCode === 'arcane_mage' ? 'warrior' : state.unitCode;` (`800, 805`) when saving to `/api/v1/account/loadout`—causing legacy `user_loadouts` and `account/loadout` GETs to store `warrior` while `progression` stores `arcane_mage`!
7. **User or business impact:** Unlocked `arcane_mage` state splits across two DB tables (`user_progression_wallets` vs `user_loadouts`); partial API failures or non-RPG views fall back to `warrior` unexpectedly.
8. **Technical impact:** Dual source of truth for selected hero across two controllers/services and two DB tables.
9. **Reproduction/verification status:** Verified statically in Java services, SQL migration, and `account.js`.
10. **Recommended next step:** Obtain PO sign-off under `D-07` on canonical Loadout API ownership (recommended: consolidate unit selection + skill loadout under `/api/v1/progression/loadout` and limit `/api/v1/account/loadout` or retire it after updating avatar profile APIs, OR support `arcane_mage` cleanly if legacy remains).
11. **Whether PO approval is required:** **Yes (`D-07`)**.

#### `CF-26` (Original: `F-34`)
1. **Finding ID(s):** `CF-26` (Primary: `F-34`; Secondary link: `CF-25` / `F-20`).
2. **Consolidated title:** Avatar key, label, and image sprite mappings diverge between `AccountServiceImpl` and frontend `account.js`/`api.js`.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE`
4. **Current severity:** `P2 — Medium`
5. **Affected module/file/endpoint:**
   - `AccountServiceImpl.java:91-101, 286-293` (`getCatalog`, `canonicalizeAvatar`)
   - `account.js:8-12, 44-58`
   - `api.js:68-81, 107-114`
6. **Evidence summary:** Backend `AccountServiceImpl.java:96-101` associates `avatar2` (`"Lancer Crest"`) with `avatar-ts-8` (`canonicalizeAvatar:289`) and path `/ui/assets/imgs/avatar2.png`, and `avatar3` (`"Archer Crest"`) with `avatar-ts-18` (`290`) and path `/ui/assets/imgs/avatar3.png`. Conversely, frontend `account.js:10-11` and `api.js:73, 110-111` map `avatar2` (`avatar-b`, `"Royal Lancer"`) -> `/ui/assets/ui/avatars/avatar-ts-18.png`, and `avatar3` (`avatar-c`, `"Elven Archer"`) -> `/ui/assets/ui/avatars/avatar-ts-8.png` (`avatar-ts-8` and `avatar-ts-18` are **swapped** between server and client, and server emits legacy `/ui/assets/imgs/avatar*.png` URLs).
7. **User or business impact:** Sending `avatar-ts-8` or displaying server `avatarUrl` (e.g., on leaderboard / `/account/options` vs Account Hall nav chip) swaps Lancer and Archer portraits or points to stale asset paths.
8. **Technical impact:** Hardcoded conflicting lookup tables across 3 files (`AccountServiceImpl`, `account.js`, `api.js`).
9. **Reproduction/verification status:** Verified statically line-by-line across backend and frontend files.
10. **Recommended next step:** Establish one authoritative avatar ID-to-asset mapping table (synchronizing `/ui/assets/ui/avatars/avatar-ts-*` and fixing swapped `avatar-ts-8`/`avatar-ts-18` aliases) during Loadout/Account consolidation (`D-07`).
11. **Whether PO approval is required:** **No** (technical consistency fix; coordinates with `D-07`).

#### `CF-27` (Original: `F-23`)
1. **Finding ID(s):** `CF-27` (Primary: `F-23`; Secondary link: `CF-17` / `F-22`, `CF-28` / `F-25`).
2. **Consolidated title:** Un-namespaced global `localStorage` keys leak state across accounts and Demo mode, while `home.js`/`minigame.js` hydration wipes word lists.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE`
4. **Current severity:** `P1 — High`
5. **Affected module/file/endpoint:**
   - `progression-store.js:7, 500-557` (`STORE_KEY = 'glp.p5.demoProgression.v1'`, `hydrateFromServerSnapshot`)
   - `api.js:2-3, 54-57` (`clearAuth()` removes only `'glp.auth'`, leaving `'glp.account.prefs'`, `'glp.p5.demoProgression.v1'`, `'glp.wordJournal'`)
   - `account.js:639` (`glp.wordJournal`)
   - `home.js:361`, `minigame.js:1664, 2548` (calls `hydrateFromServerSnapshot(snap)` with `masterySummary` omitted/`null`)
6. **Evidence summary:** Three verified client-storage defects compound together: (1) All browser state keys (`glp.p5.demoProgression.v1`, `glp.wordJournal`, `glp.account.prefs`) are global rather than keyed by `userId` vs `demo`, and `api.clearAuth()` (`54-57`) never clears or swaps them on logout/401—so User B or Demo mode inherits User A's unlocked heroes, chapter progress, word journal, and avatar preferences on a shared browser. (2) Conversely, logging in causes `hydrateFromServerSnapshot()` to overwrite `glp.p5.demoProgression.v1` (`554`), erasing prior Demo progress. (3) Worst, `home.js:361` passes `(snap, null)` and `minigame.js:1664, 2548` pass `(snap)` (`masterySummary = undefined`), causing `hydrateFromServerSnapshot:524-552` to overwrite `learningStats.uniqueReviewedWords = []` and `masteredWords = []` in `localStorage` even when `reviewedWordsCount > 0`!
7. **User or business impact:** Cross-user data leakage on shared devices, loss of local Demo progress upon login, and disappearing `"ĐÃ ÔN ✔"` / mastery word status badges after visiting Home or Minigame.
8. **Technical impact:** Missing storage namespace isolation and destructive `hydrateFromServerSnapshot` overwrite when `masterySummary` is omitted.
9. **Reproduction/verification status:** Verified statically across all 5 JS files; browser E2E reproduction is `NOT VERIFIED`.
10. **Recommended next step:** Isolate progression/journal/preferences keys per `user:${userId}` vs `demo`, reset auth-bound state cleanly on `clearAuth()`, and stop overwriting `uniqueReviewedWords`/`masteredWords` in `hydrateFromServerSnapshot` unless a valid `masterySummary` payload is passed.
11. **Whether PO approval is required:** **No** (technical client-state bugfix).

#### `CF-28` (Original: `F-25`)
1. **Finding ID(s):** `CF-28` (Primary: `F-25`; Secondary link: `CF-25` / `F-20`, `CF-27` / `F-23`).
2. **Consolidated title:** Optimistic LocalStorage loadout/skill mutations lack rollback on API failure and lack duplicate-click guards.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE`
4. **Current severity:** `P2 — Medium`
5. **Affected module/file/endpoint:**
   - `src/main/resources/FrontEnd/assets/js/account.js:344-376, 549-591`
6. **Evidence summary:** In `account.js` Loadout handlers (`551-556` `[data-unequip]`, `584-589` `[data-toggle-loadout]`, and `364-375` `#inspectEquipBtn`), `store().toggleSkillInLoadout(...)` writes the change to `localStorage` **before** `await saveServerHeroLoadout(...)`. If the `PUT /api/v1/progression/loadout` request rejects (network drop, validation 400, token expiration), the `catch (err)` block (`553, 586, 370`) only calls `showStatus(err.message, 'warning')` and **never restores the pre-mutation loadout snapshot**, leaving local UI out of sync with SQL Server. Additionally, `#inspectUpgradeBtn` (`344-362`), `#inspectEquipBtn` (`363`), `[data-unequip]` (`549`), and `[data-toggle-loadout]` (`582`) lack an in-flight busy flag/button lock, permitting overlapping async API calls on rapid double-clicks.
7. **User or business impact:** Failed saves still look equipped in Character Hall (and revert silently only after next full hydration); double-clicking Skill Learn/Upgrade can fire duplicate SP-spend requests.
8. **Technical impact:** Non-atomic optimistic updates without rollback compensation and unguarded UI event handlers.
9. **Reproduction/verification status:** Verified statically in `account.js`; UI concurrency click testing is `NOT VERIFIED`.
10. **Recommended next step:** Snapshot prior state and restore on failure (or persist server-first in `BACKEND_CONNECTED` mode before committing `store()`) and disable action buttons during in-flight promises.
11. **Whether PO approval is required:** **No** (technical frontend resilience fix).

#### `CF-29` (Original: `F-05`, `F-26` — Same Static Vercel / Missing Proxy Topology)
1. **Finding ID(s):** `CF-29` (Primary: `F-05`, `F-26`).
2. **Consolidated title:** Vercel deploys static HTML/JS/assets only without backend API proxy/rewrites, causing `/api/*` requests to return `404`.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE` *(for repository Vercel config & frontend relative `/api/*` fetch paths; live Vercel URL HTTP probe was NOT executed -> `NOT VERIFIED`)*.
4. **Current severity:** `P2 — Medium` *(Architectural Limitation under intentional Static Demo mode; becomes a **P0/P1 Production Deployment Blocker** if full-stack public production is approved under `D-08`).*
5. **Affected module/file/endpoint:**
   - `vercel.json:1-28`, `src/main/resources/FrontEnd/vercel.json:1-26`
   - `api.js:19-21, 119, 604-612` (relative `/api/...` fetch calls)
   - `docs/VERCEL_DEPLOYMENT.md`, `DEPLOYMENT_STATUS.md`, `MASTER_HANDOVER.md`
6. **Evidence summary:** Both Stage 2 (`F-05`) and Stage 3 (`F-26`) describe the exact same topology: `vercel.json` only defines redirects/rewrites for HTML pages, `/ui/*`, `/assets/*`, `/src/*`, `robots.txt`, and `sitemap.xml`, with **no** rewrite/proxy route for `/api/**` and no hosted Spring Boot URL fallback in `api.js`. Consequently, on Vercel static hosting, `/api/health`, `/api/v1/auth/*`, `/api/v1/lex-raid/*`, etc. resolve against the static Vercel origin and return HTTP `404` (`api.checkServerHealth:119-133` catches non-OK and switches UI into `Chế Độ Demo`), whereas local full-stack runs serve both static UI and `/api/*` from Spring Boot (`localhost:8080`). Note that `docs/VERCEL_DEPLOYMENT.md` historically documented static Demo hosting—making this an intentional architectural constraint unless PO chooses full-stack production (`D-08`).
7. **User or business impact:** Deployed Vercel visitors experience Demo mode automatically; Auth/SQL persistence/server Raid/Recall/Progression do not work on the public Vercel site today.
8. **Technical impact:** Requires PO architectural decision (`D-08`, `D-13`) and dedicated backend + SQL Server hosting + CORS/proxy/base-URL wiring before any production launch can exist.
9. **Reproduction/verification status:** Configuration & `api.js` verified statically; live production Vercel domain HTTP verification was NOT performed (`NOT VERIFIED`).
10. **Recommended next step:** Defer infrastructure work pending PO decision on `D-08` and `D-13`; do not classify Static Demo mode itself as an engineering defect if PO confirms Option A.
11. **Whether PO approval is required:** **Yes (`D-08`, `D-13`)**.

#### `CF-30` (Original: `F-28`)
1. **Finding ID(s):** `CF-30` (Primary: `F-28`; Secondary link: `CF-29` / `F-05,F-26`).
2. **Consolidated title:** `HomeServiceImpl.getRecommendedStage()` throws if no `ACTIVE` stage exists (crashing `/home/overview`), and `/api/v1/games/featured` is excluded from `permitAll`.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE`
4. **Current severity:** `P2 — Medium`
5. **Affected module/file/endpoint:**
   - `HomeServiceImpl.java:25-31`, `LexRaidServiceImpl.java:185-189`
   - `GameController.java:29-36` (`GET /api/v1/games/featured`), `SecurityConfig.java:58-59`
   - `home.js:376-384`
6. **Evidence summary:** (1) `HomeServiceImpl.getHomeOverview:29` delegates directly to `lexRaidService.getRecommendedStage()`, which throws `IllegalArgumentException("Khong co stage active de de xuat")` (`187`) when zero `ACTIVE` stages exist in DB—crashing the entire `/api/v1/home/overview` response (and `HomeController` lacks even a `@ExceptionHandler`!). (2) `GameController` exposes `/api/v1/games/featured`, whereas `SecurityConfig.java:59` permits `"/api/v1/games"` without `"/**"`, causing anonymous GETs to `/api/v1/games/featured` to receive HTTP `401`. Currently masked on the Home page because `home.js:376` uses `/api/v1/home/overview` (`HomeServiceImpl:26` calls `gameService.getFeaturedGames()` internally) and falls back cleanly on catch (`380-384`).
7. **User or business impact:** Direct anonymous consumers of `/api/v1/games/featured` fail with `401`, and misseeded/archived stage databases break the entire Home API rather than degrading gracefully.
8. **Technical impact:** Fragile dependency in `HomeServiceImpl` and mismatched route matcher in `SecurityConfig`.
9. **Reproduction/verification status:** Verified statically in Java controllers, services, and `SecurityConfig`; Stage 1 Part 3 earlier confirmed `/games/featured` mismatch.
10. **Recommended next step:** Return `null` (or `Optional`) cleanly from `HomeServiceImpl` when no active stage exists instead of throwing, and add `"/api/v1/games/**"` (or `"/api/v1/games/featured"`) to `SecurityConfig.permitAll`.
11. **Whether PO approval is required:** **No** (technical robustness fix).

#### `CF-31` (Original: `F-37`)
1. **Finding ID(s):** `CF-31` (Primary: `F-37`).
2. **Consolidated title:** Local preview servers (`preview-server.js`) have unguarded `decodeURIComponent`, duplicate stale copy, and redirect divergence from `vercel.json`.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE`
4. **Current severity:** `P3 — Low`
5. **Affected module/file/endpoint:**
   - `preview-server.js:1-56`, `src/main/resources/preview-server.js:1-42`
   - `vercel.json:3-27`, `src/main/resources/FrontEnd/vercel.json:3-25`
6. **Evidence summary:** (1) Both root `preview-server.js:29` and stale secondary `src/main/resources/preview-server.js:20` call `decodeURIComponent((urlPath || '/').split('?')[0])` outside a `try/catch`, throwing an uncaught `URIError` (terminating the local dev preview process) on malformed percent-encoded URLs like `/%E0%A4%A`. (2) `src/main/resources/preview-server.js` is out of sync with root `preview-server.js` (missing `/app/account`, `/app/typography`, `robots.txt`, `sitemap.xml`, `favicon.ico`, and `.woff`/`.woff2`/`.mp3`/`.json` MIME types). (3) `vercel.json:4-5` configures permanent redirects (`301`/`308`) for `/app` & `/app/` -> `/` while `preview-server.js:30` serves `home.html` directly at `/app` and `/app/`, and neither normalizes arbitrary trailing slashes (`/app/minigame/` -> `404`). (4) `filePath.startsWith(ROOT)` (`51`) lacks trailing separator normalization (`path.resolve` + `path.sep`), though `resolvePath` constructs paths inside `ROOT`.
7. **User or business impact:** Affects local UI preview developers only; does not impact Spring Boot runtime or Vercel production static rewrites.
8. **Technical impact:** Two divergent local preview scripts and crash on malformed URL encoding during local dev testing.
9. **Reproduction/verification status:** Verified statically across all 4 routing files.
10. **Recommended next step:** Wrap `decodeURIComponent` in `try/catch` returning HTTP `400`, consolidate/remove the stale duplicate `src/main/resources/preview-server.js`, and align trailing-slash/`/app` behavior with `vercel.json`.
11. **Whether PO approval is required:** **No** (local developer tooling cleanup).

#### `CF-32` (Original: `F-12`)
1. **Finding ID(s):** `CF-32` (Primary: `F-12`).
2. **Consolidated title:** Monolithic `LexRaidServiceImpl` (`1,993` lines, `24` injected fields, 3 telescoping constructors with nullable dependencies) & manual regex JSON helpers.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE`
4. **Current severity:** `P3 — Low` *(maintainability & constructor-wiring hazard)*
5. **Affected module/file/endpoint:**
   - `src/main/java/org/example/service/LexRaidServiceImpl.java:36-167, 625, 663, 671, 685, 786, 1090, 1108, 1338-1423, 1889-1956`
6. **Evidence summary:** `LexRaidServiceImpl` concentrates stage queries, board generation, word submission, skill casting, core-word guessing, mastery updates, encounter wave management, session persistence, reward settlement, and hand-rolled regex JSON serialization/parsing (`parseBoardJson`, `parseSolvedCoreWordIds`, `parseIntMapJson`, `parseRosterJson`, `escapeJson`) into one `1,993`-line class with 23 constructor-injected collaborators plus 1 optional `@Autowired(required = false)` field (`rewardTransactionRepository`). Non-Spring constructors (15-arg and 17-arg `63-116`) default `heroOwnershipRepository`, `userSkillUnlockRepository`, `userHeroLoadoutRepository`, `skillCastEventRepository`, and `progressionService` to `null`—which causes null-guarded security/loadout/audit checks (`625, 663, 671, 685, 786, 1090, 1108`) to silently skip if an alternate wiring instantiates them.
7. **User or business impact:** None directly at Spring Boot runtime when all `@Autowired` beans resolve, **but** slows safe combat changes, invites subtle regressions in unit mocks vs runtime wiring, and risks edge-case JSON parsing bugs.
8. **Technical impact:** High cognitive/maintenance cost and brittle test-constructor compatibility shims.
9. **Reproduction/verification status:** Verified statically; note 48 unit tests pass against it historically.
10. **Recommended next step:** Decompose `LexRaidServiceImpl` during Phase 2/Phase 3 refactoring into cohesive services (BoardGenerator, CombatResolutionService, RaidSessionLifecycleService), use Jackson `ObjectMapper` for JSON payloads, and remove/isolate legacy nullable constructors to test helpers only.
11. **Whether PO approval is required:** **No** (pure internal engineering refactor).

#### `CF-33` (Original: `F-18`)
1. **Finding ID(s):** `CF-33` (Primary: `F-18`; Secondary link: `CF-04` / `F-08,F-33`, `CF-25` / `F-20`).
2. **Consolidated title:** `AccountServiceImpl` catches broad `Exception` around `userLoadoutRepository` and falls back to `JdbcTemplate` `INFORMATION_SCHEMA` probing.
3. **Evidence classification:** `VERIFIED — STATIC SOURCE EVIDENCE`
4. **Current severity:** `P2 — Medium`
5. **Affected module/file/endpoint:**
   - `src/main/java/org/example/service/AccountServiceImpl.java:115-122, 164-171, 191-280`
6. **Evidence summary:** In both `getLoadout()` (`115-122`) and `saveLoadout()` (`164-171`), `AccountServiceImpl` wraps JPA `userLoadoutRepository` operations inside `try { ... } catch (Exception ignored)` and falls back to raw `JdbcTemplate` methods (`getLoadoutViaJdbc`, `saveLoadoutViaJdbc`, `191-280`) that dynamically inspect `INFORMATION_SCHEMA.COLUMNS` and catch `Exception` again. Catching bare `Exception` suppresses genuine JPA constraint failures, connection drops, timeouts, or migration drift instead of failing fast or logging diagnostics.
7. **User or business impact:** Users can receive silent default loadouts or think updates succeeded when schema/DB faults occurred underneath.
8. **Technical impact:** Obscures DB schema mismatches and dead legacy compatibility workarounds, complicating production incident debugging.
9. **Reproduction/verification status:** Verified statically in `AccountServiceImpl.java`.
10. **Recommended next step:** Remove dynamic `INFORMATION_SCHEMA` probing and `catch (Exception ignored)` fallbacks after verifying schema alignment and resolving `D-07` (`CF-25`).
11. **Whether PO approval is required:** **No** (technical cleanup; naturally simplifies under `D-07`).

---

## 7. Duplicate and Related Finding Mapping

Every original ID from **`F-01` through `F-37`** maps to **exactly one primary Consolidated Finding**, with all secondary causal or thematic relationships explicitly documented below.

### Exact Consolidation & Deduplication Pairs

| Related / Overlapping Pair | Disposition | Evidence-Based Rationale |
|---|---|---|
| **`F-08 ↔ F-33`** | **MERGED (`CF-04`)** | Confirmed identical defect across Stage 2 & Stage 3: both cite `AccountController.java:54-65` (`@ExceptionHandler(Exception.class)` walking `root.getCause()` and exposing `root.getMessage()`). |
| **`F-05 ↔ F-26`** | **MERGED (`CF-29`)** | Confirmed same architectural topology: Stage 2 `F-05` (Vercel static deploy without backend API proxy) and Stage 3 `F-26` (`/api/*` returning `404` on Vercel) describe cause & effect of `vercel.json` containing static/UI rewrites only. |
| **`F-06 ↔ F-21`** | **MERGED (`CF-07`)** | Same root combat-authority defect: Stage 2 `F-06` (client owns boss turn, HP loss, turn counter, defeat) is expanded in Stage 3 `F-21` with unused `BossActionEvent`/`RaidRound`, `submitWord` Wave 1–4 transition skip, and `guessCoreWord` premature victory bug. Merged with segmented architectural vs defect sub-evidence. |
| **`F-11 ↔ F-19`** | **MERGED (`CF-20`)** | Confirmed identical query root cause: `LexRaidServiceImpl:200, 438, 975, 1309` and `MasteryServiceImpl:79` share `findTop40ByVocabularySetVocabularySetIdOrderByWordTextAsc`, which drives both general stage/distractor bias (`F-11`) and `buildBoard:1641-1656` stopping at `bonusAdded >= 2` (`F-19`). |
| **`F-02 ↔ F-24`** | **KEPT DISTINCT (`CF-11` ↔ `CF-12`)** | Related progression economy concerns with separate mechanisms: `F-02` (`CF-11`) is broad backend uncapped Quiz/Raid rewards + missing Coin sink; `F-24` (`CF-12`) is Practice UI copy contradiction + client Campaign-to-Practice mid-run toggle altering live Campaign rules. |
| **`F-09 ↔ F-22`** | **KEPT DISTINCT (`CF-16` ↔ `CF-17`)** | Distinct root causes in backend vs frontend: `F-09` (`CF-16`) is server `MasteryServiceImpl` not validating `selectedWord` against `optionsJson` & unbounded challenge rows; `F-22` (`CF-17`) is frontend `account.js` reading `glp.wordJournal` & falling back by `liveMastery.items[idx]` index. |
| **`F-03 ↔ F-35`** | **KEPT DISTINCT (`CF-15` ↔ `CF-18`)** | Related learning-integrity weaknesses across different layers: `F-03` (`CF-15`) is backend mastery policy promoting to `MASTERED` via Raid discovery without Recall or demotion; `F-35` (`CF-18`) is Volcard UI displaying `#flashWord`/`Từ gốc` alongside `#volcardRecallBox`. |
| **`F-06/F-21 ↔ F-31 ↔ F-14`** | **KEPT DISTINCT (`CF-07`, `CF-08`, `CF-09`)** | `F-06/F-21` covers combat authority & wave transitions; `F-31` (`CF-08`) specifically covers `submitWord` ignoring `actionId` vs `castSkill` + `/finish` payload mismatches; `F-14` (`CF-09`) covers open-session creation limits & TTL abandonment across Raid & Quiz. |

### Complete 1-to-1 Traceability Index (`F-01` → `F-37`)

| Original ID | Origin Stage | Primary Consolidated ID | Secondary Relationships | Disposition |
|---|---|---|---|---|
| `F-01` | Stage 2 | **CF-01** | `CF-13` (`F-36`) | Unique primary (`P1`) |
| `F-02` | Stage 2 | **CF-11** | `CF-12` (`F-24`), `CF-10` (`F-07`) | Unique primary (`P2`) |
| `F-03` | Stage 2 | **CF-15** | `CF-16` (`F-09`), `CF-18` (`F-35`), `CF-19` (`F-10`) | Unique primary (`P2`) |
| `F-04` | Stage 2 | **CF-03** | `CF-02` (`F-13`) | Unique primary (`P1`) |
| `F-05` | Stage 2 | **CF-29** | `F-24` (`F-27`), `CF-31` (`F-37`) | Merged with `F-26` (`P2` / Cond. Blocker) |
| `F-06` | Stage 2 | **CF-07** | `CF-08` (`F-31`), `CF-09` (`F-14`), `CF-12` (`F-24`) | Merged with `F-21` (`P1`) |
| `F-07` | Stage 2 | **CF-10** | `CF-08` (`F-31`), `CF-11` (`F-02`) | Unique primary (`P2`) |
| `F-08` | Stage 2 | **CF-04** | `CF-33` (`F-18`) | Merged with `F-33` (`P2`) |
| `F-09` | Stage 2 | **CF-16** | `CF-17` (`F-22`), `CF-20` (`F-11,F-19`), `CF-09` (`F-14`) | Unique primary (`P2`) |
| `F-10` | Stage 2 | **CF-19** | `CF-15` (`F-03`), `CF-17` (`F-22`), `CF-20` (`F-11,F-19`) | Unique primary (`P2`) |
| `F-11` | Stage 2 | **CF-20** | `CF-16` (`F-09`), `CF-19` (`F-10`) | Merged with `F-19` (`P2`) |
| `F-12` | Stage 2 | **CF-32** | `CF-07` (`F-06,F-21`) | Unique primary (`P3`) |
| `F-13` | Stage 2 | **CF-02** | `CF-03` (`F-04`), `CF-05` (`F-29`) | Unique primary (`P1`) |
| `F-14` | Stage 2 | **CF-09** | `CF-07` (`F-06,F-21`), `CF-08` (`F-31`), `CF-16` (`F-09`) | Unique primary (`P2`) |
| `F-15` | Stage 2 | **CF-06** | — | Unique primary (`P1`) |
| `F-16` | Stage 2 | **CF-23** | `CF-21` (`F-32`), `CF-22` (`F-17`) | Unique primary (`P2`) |
| `F-17` | Stage 2 | **CF-22** | `CF-21` (`F-32`) | Unique primary (`CONDITIONAL`, `P3`) |
| `F-18` | Stage 2 | **CF-33** | `CF-04` (`F-08,F-33`), `CF-25` (`F-20`) | Unique primary (`P2`) |
| `F-19` | Stage 2 | **CF-20** | `CF-16` (`F-09`) | Merged with `F-11` (`P2`) |
| `F-20` | Stage 3 | **CF-25** | `CF-26` (`F-34`), `CF-28` (`F-25`), `CF-33` (`F-18`) | Unique primary (`P1`) |
| `F-21` | Stage 3 | **CF-07** | `CF-08` (`F-31`), `CF-12` (`F-24`), `CF-14` (`F-30`) | Merged with `F-06` (`P1`) |
| `F-22` | Stage 3 | **CF-17** | `CF-16` (`F-09`), `CF-27` (`F-23`) | Unique primary (`P1`) |
| `F-23` | Stage 3 | **CF-27** | `CF-17` (`F-22`), `CF-28` (`F-25`) | Unique primary (`P1`) |
| `F-24` | Stage 3 | **CF-12** | `CF-11` (`F-02`), `CF-13` (`F-36`) | Unique primary (`P1`) |
| `F-25` | Stage 3 | **CF-28** | `CF-25` (`F-20`), `CF-27` (`F-23`) | Unique primary (`P2`) |
| `F-26` | Stage 3 | **CF-29** | `CF-24` (`F-27`), `CF-31` (`F-37`) | Merged with `F-05` (`P2` / Cond. Blocker) |
| `F-27` | Stage 3 | **CF-24** | `CF-11` (`F-02`), `CF-29` (`F-05,F-26`) | Unique primary (`P2`) |
| `F-28` | Stage 3 | **CF-30** | `CF-03` (`F-04`) | Unique primary (`P2`) |
| `F-29` | Stage 3 | **CF-05** | `CF-02` (`F-13`) | Unique primary (`P2`) |
| `F-30` | Stage 3 | **CF-14** | `CF-07` (`F-06,F-21`) | Unique primary (`P2`) |
| `F-31` | Stage 3 | **CF-08** | `CF-07` (`F-06,F-21`), `CF-10` (`F-07`) | Unique primary (`P2`) |
| `F-32` | Stage 3 | **CF-21** | `CF-22` (`F-17`), `CF-23` (`F-16`) | Unique primary (`P2`) |
| `F-33` | Stage 3 | **CF-04** | `CF-33` (`F-18`) | Merged with `F-08` (`P2`) |
| `F-34` | Stage 3 | **CF-26** | `CF-25` (`F-20`) | Unique primary (`P2`) |
| `F-35` | Stage 3 | **CF-18** | `CF-15` (`F-03`) | Unique primary (`P2`) |
| `F-36` | Stage 3 | **CF-13** | `CF-01` (`F-01`), `CF-12` (`F-24`) | Unique primary (`P2`) |
| `F-37` | Stage 3 | **CF-31** | `CF-29` (`F-05,F-26`) | Unique primary (`P3`) |

*(Completeness Check: 37/37 original findings mapped; zero omissions.)*

---

## 8. Security and Data Integrity Assessment

1. **Positive Controls Already Verified in Source (`2d65b215`):**
   - `SecurityConfig.java:43-68` locks down mutations and private user endpoints (`authenticated()` default deny on `anyRequest()`), permitting only public landing, UI assets, auth entrypoints, public catalog/stage reads, and health checks.
   - `SecurityPrincipalUtils` extracts authenticated user identity for ownership enforcement (`LexRaidController`, `ProgressionController`, `MasteryController`, `AccountController`, `QuizController`), blocking cross-user `userId` parameter tampering with HTTP `403`.
   - `JwtAuthenticationFilter.java:58-87` validates HMAC-SHA256 signatures cleanly (`MessageDigest.isEqual`), checks persistent logout/revocation (`dbo.revoked_jwt_tokens`), and queries `users.status == "ACTIVE"` on every Bearer request (returning `403 ACCOUNT_INACTIVE` for locked/inactive users).
   - `DatasourceSafetyPostProcessor.java:20-55` fails fast in non-`prod` profiles if `SPRING_DATASOURCE_URL` is blank or matches `databaseName=GamifiedLearningPlatform`.
   - `git_security_scanner.py` / `test_security_scanner.py` (`16/16` reported PASS) verify `.env.example` / config files avoid committed real secrets.
2. **Remaining Security & Integrity Gaps:**
   - **Plaintext Answer Exposure (`CF-01`, `CF-18`):** Public `/stages/{stageId}/runtime` leaks all stage `coreWords` pre-game; `submitWord`/`guessCoreWord` continue leaking `coreWords`; Volcard shows card word during Recall.
   - **Auth & Privacy Hardening (`CF-02`, `CF-03`, `CF-05`):** Login errors reveal exact username existence (`Tai khoan khong ton tai` vs `Mat khau khong dung`), brute-force throttling/lockout is absent, `localStorage` JWT storage creates XSS token-theft exposure, custom regex JWT parser embeds stale roles until TTL expiry, and `/home/overview` broadcasts `userId` & `coins`.
   - **Data & Exception Hygiene (`CF-04`, `CF-06`, `CF-10`, `CF-33`):** `AccountController` leaks `root.getMessage()`, `AccountServiceImpl` suppresses broad `Exception` into `JdbcTemplate` metadata probing, `P61SqlServerIntegrationTest` (and `MainTests`) lacks an internal `DB_NAME()` assertion, and `dbo.reward_transactions` lacks a schema-level unique index on `(source_type, source_id)` despite JPA pessimistic locking in `LexRaidServiceImpl` and `QuizServiceImpl`.

---

## 9. Raid Combat and Server Authority Assessment

Current Lex Raid architecture is a **Hybrid-Partial Validation Model**:

| Combat / Session Responsibility | Current Authoritative Owner | Evidence & Risk Assessment |
|---|---|---|
| Word Path Shape & Board Tile Match | **Backend** (`LexRaidServiceImpl.submitWord:441-445`) | Validates board letters against latest `BoardSnapshot` and enforces unique tiles (`pathFormsWord`, `pathMatchesBoard`); non-adjacent selection intentionally permitted. |
| English Dictionary & Topic Word Classification | **Backend** (`LexRaidServiceImpl:447-456`) | Verifies against `EnglishLexiconService` + `VocabularyWord` (`TOPIC`/`GLOBAL`/`CORE`) and blocks duplicate word reuse per session. |
| Skill Eligibility, Cooldowns, Mana & Multi-Hit Damage | **Backend** (`LexRaidServiceImpl.castSkill:605-840`) | Enforces hero ownership, prerequisites, equipped loadout, mana, cooldowns, max 0-MP casts/turn, and `actionId` idempotency (`UQ_skill_cast_session_action`). |
| Wave Progression (`waveIndex 1..5`) & Wave HP Reset | **Backend** (`LexRaidServiceImpl.resolveWaveAdvanceOrWin:1784-1830`) | **Confirmed Bug (`CF-07`)**: On Wave 1–4 kill via `submitWord`, server resets `bossHpRemaining` to next wave `maxHp`; `minigame.js:1826, 1965` fails to trigger wave death/entrance animations because HP > 0. |
| Core Word Deduction & Transition | **Split** (`guessCoreWord:895-1022` vs `minigame.js:2026-2054`) | **Confirmed Bug (`CF-07`)**: `minigame.js:2031` forces `state.bossHp = 0` on accepted guess and calls `triggerBossDeathAndVictory()` if `!moved`, risking premature win/LOST mismatch on Waves 1–4 or surviving boss HP. |
| Boss Counterattacks, Player HP Loss, Turn Count & Defeat | **Frontend ONLY** (`minigame.js:1415-1456`) | **Architectural Gap (`CF-07`)**: Backend never decrements `playerHp`, never increments `currentRound`, and never injects boss turn events; `BossActionEvent` & `RaidRound` tables/repos are unused. HUD displays `/5` while client limit is `10` (Campaign) / `99` (Practice) (`CF-14`). |
| Battle Victory/Defeat Settlement & Rewards | **Backend Recalculates Score, Trusts `/finish` Trigger** (`LexRaidServiceImpl:1025-1118`) | Score/XP/Coins recalculate strictly from `WordSubmitEvent` + `CoreWordGuessEvent` rows (`1043-1054`), preventing fake `scoreTotal` injection; however, client dictates when defeat happens and can exploit Campaign-to-Practice client toggle (`CF-12`). |

---

## 10. Frontend/API Consistency Assessment

Cross-referencing frontend JS (`api.js`, `home.js`, `account.js`, `minigame.js`, `progression-store.js`, `volcard.js`, `games-lite.js`) against REST controllers exposed **six confirmed integration mismatches**:

1. **Split-Brain Loadouts (`CF-25` / `F-20`):** `account.js` writes hero skill decks to `PUT /api/v1/progression/loadout` and hero+avatar prefs to `PUT /api/v1/account/loadout`, forcibly coercing `arcane_mage` -> `warrior` (`account.js:800, 805`) because `AccountServiceImpl:31` still rejects `arcane_mage`.
2. **Word Mastery Identity Mismatch (`CF-17` / `F-22`):** `account.js:639` lists words from `localStorage['glp.wordJournal']` rather than `/api/v1/mastery`, then uses `[idx]` fallback (`698`) into `liveMastery.items`—potentially submitting Recall for the wrong database `wordId`.
3. **Un-namespaced `localStorage` & Destructive Hydration (`CF-27` / `F-23`):** `glp.p5.demoProgression.v1`, `glp.wordJournal`, and `glp.account.prefs` persist across accounts/Demo mode, while `home.js:361` and `minigame.js:1664, 2548` pass `null`/`undefined` as `masterySummary` to `hydrateFromServerSnapshot`, blanking `uniqueReviewedWords` and `masteredWords`.
4. **Unrolled-Back Optimistic UI (`CF-28` / `F-25`):** `account.js:551-589, 364-375` updates `localStorage` prior to server confirmation without restoring on failure or locking against double-clicks.
5. **Swapped Avatars & Catalog Drift (`CF-26` / `F-34`):** `AccountServiceImpl` swaps `avatar-ts-8` and `avatar-ts-18` vs `api.js`/`account.js`, emits `/ui/assets/imgs/avatar*.png` instead of `/ui/assets/ui/avatars/avatar-ts-*.png`, and disagrees with `raid-registry.js` on Stage 5–6 Skill Points (`+3` backend vs `+4` frontend, `CF-14`).
6. **Public Endpoint & Mode Drift (`CF-05`, `CF-12`, `CF-24`, `CF-30`):** `/api/v1/games/featured` lacks `permitAll` (`401`), `/api/v1/auth/logout` returns `401` on expired JWT (masked in `api.js`), Demo Quiz fetches SQL sets via `/api/v1/quiz/sets` before serving hardcoded OOP questions (`games-lite.js`), and mid-battle Campaign->Practice switching bypasses timer/hint limits (`minigame.js`).

---

## 11. Vocabulary and Learning System Assessment

1. **Mastery Model & Pedagogical Gaps (`CF-15`, `CF-16`, `CF-18`):**
   - Finding or guessing words in Lex Raid (`LexRaidServiceImpl.updateWordMastery`) increments `masteryScore` (+8 / +12) and reaches `MASTERED` (`score >= 50`) without passing a single Recall Challenge.
   - `MasteryServiceImpl` leaves `MASTERED` permanent on failed Recall attempts and has no spaced-repetition interval columns on `UserWordMastery`.
   - Server `submitRecallAttempt` lacks `optionsJson` membership check, `generateRecallChallenge` generates unlimited rows with A-sorted Top-40 distractors, and Volcard (`CF-18`) shows the target word right next to the Recall quiz.
2. **Vocabulary Corpus, Query & Schema Constraints (`CF-19`, `CF-20`, `CF-21`, `CF-22`, `CF-23`):**
   - Words are unique per `(vocabulary_set_id, normalized_text)`, isolating mastery per set (`CF-19` / `D-05`).
   - Deterministic `findTop40...OrderByWordTextAsc` queries bias `getStageRuntime`, `buildBoard` bonus tiles (`bonusAdded >= 2` break), and Recall distractors (`CF-20` / `D-06`).
   - Volcard `getCards()` omits active-set validation and paginates entire sets in JVM RAM (`CF-21`, `CF-23`), while `getTopics()` counts words via a query lacking active set/word predicates (`CF-22`, conditional) and fails to filter out empty topics (`CF-21`).
   - Note by design: `Quiz` Demo uses hardcoded IT/OOP sample questions regardless of selected SQL topic set (`CF-24` / `D-12`).

---

## 12. Deployment and Production Readiness Assessment

| Deployment Mode | Verified Capability in Repo | Blocking Gaps / Notes |
|---|---|---|
| **Static Frontend Demo (Vercel)** | `vercel.json` + `src/main/resources/FrontEnd/vercel.json` route `/`, `/app/*`, `/ui/*`, `/assets/*`, `/src/*`, SEO files; JS pages fall back cleanly to Demo/Preview when `/api/health` fails. | Intentional static Demo behavior if approved under **`D-08` Option A**; `/api/*` returns `404` by topology (`CF-29`). Client UX defects (`CF-17`, `CF-24`, `CF-27`, `CF-31`) still affect Demo users, and live Vercel URL has NOT been probed in Stage 3 or now (`NOT VERIFIED`). |
| **Local Full-Stack Dev (`localhost:8080`)** | Spring Boot serves static assets + REST APIs + SQL Server (`GamifiedLearningPlatform_P6_Test` test target with `DatasourceSafetyPostProcessor`). | Developer workflow only; Stage 3 did **not** rerun SQL Server integration tests or browser E2E (`NOT VERIFIED` on current baseline). |
| **Public Full-Stack Production** | **NOT READY.** | Requires PO decisions (`D-08`, `D-13`), backend + TLS SQL Server provisioning, Vercel/API proxy wiring (`CF-29`), CORS origin updates (`application-prod.properties:22` still defaults to placeholder `https://lexraid.example.com`), security hardening (`CF-01`..`CF-06`), combat/state fixes (`CF-07`, `CF-12`, `CF-17`, `CF-25`, `CF-27`), monitoring, backups, and full E2E verification. |

---

## 13. Test and Verification Register

### Verification Status Matrix

> [!NOTE]
> Zero tests or builds were executed during this consolidation audit (`AUDIT ONLY`). All rows below reflect **historical Stage 3 results** (`docs/audits/STAGE_3_FRONTEND_API_AUDIT.md`, `target/surefire-reports/*.txt`, `TEST-*.xml` timestamps `2026-12-07T11:32:54–58`) or **earlier historical P6.1 runs** (`2026-12-05T21:10:56–21:11:01`) and distinguish reported historical runs from current unverified checks.

| Verification Check | Historical / Reported Result | Executed in Consolidation? | Status | Source / Tooling Metadata Recorded |
|---|---|---|---|---|
| **JavaScript Syntax (`node --check`)** | 23/23 JS files PASS | No (historical Stage 3) | **Reported PASS (Historical — Stage 3)** | Node `v24.15.0` across `src/main/resources/FrontEnd/assets/js/**`, `preview-server.js` |
| **Python Security Scanner Tests** | 16/16 tests PASS | No (historical Stage 3) | **Reported PASS (Historical — Stage 3)** | `src/main/resources/tools/test_security_scanner.py` |
| **Java DB-Free Unit Tests (`mvn.cmd -o test`)** | 11 classes, 48 tests, 0 fail/error/skip | No (historical Stage 3 `2026-12-07T11:32`) | **Reported PASS (Historical — Stage 3)** | `pom.xml` targets Java 21; executed offline (`mvn.cmd -o test`) on JetBrains JDK `25.0.2` (Windows 11) with Mockito `-javaagent:...\byte-buddy-agent-1.18.17.jar`. Classes: `DatasourceSafetyTest` (2), `JwtSecurityTest` (3), `P3SecurityUnitTest` (3), `AccountProfileServiceTest` (3), `LexRaidGlobalLexiconTest` (8), `LexRaidP6CombatTest` (3), `LexRaidProgressionTest` (5), `MasteryServiceTest` (2), `ProgressionServiceTest` (5), `QuizProgressionTest` (5), `RpgProgressionServiceTest` (9). Note: Stage 3 report contains summary table/logs, while `target/surefire-reports/*.txt` on disk retain exact pass counts and timestamps. |
| **Spring Boot Context & `@SpringBootTest` Integration** | 5 classes (`MainTests` 1, `P2VolcardQuizIntegrationTest` 1, `P3RpgIntegrationTest` 1, `P3SecurityIntegrationTest` 2, `P61SqlServerIntegrationTest` 1) skipped in Stage 3 (`RUN_P61_SQL_IT` unset; earlier `2026-12-05T21:10` surefire files exist) | No | **NOT VERIFIED (Stage 3 Skipped / Not Rerun)** | Intentionally gated in Stage 3 (`-Dtest=...` / `@EnabledIfEnvironmentVariable(named="RUN_P61_SQL_IT")`) to avoid requiring live SQL Server in unit sweep. |
| **SQL Server Integration Tests (`GamifiedLearningPlatform_P6_Test`)** | Not run in Stage 3 (`2026-12-05` logs predate Stage 3) | No | **NOT VERIFIED** | Requires local SQL Server instance + `RUN_P61_SQL_IT=true` + safe test DB URL. |
| **Browser E2E Workflows (Campaign/Practice Raid, Account, Volcard, Quiz)** | Not run in Stage 3 (`qa-reports` Playwright/Chromium scripts exist for earlier dates) | No | **NOT VERIFIED** | No Stage 3 Playwright/Chromium run against baseline `2d65b215`. |
| **Live HTTP API Contract & Concurrency Testing** | Not run in Stage 3 | No | **NOT VERIFIED** | Requires booted Spring Boot server + live SQL requests. |
| **Vercel Production URL Verification** | Not run in Stage 3 | No | **NOT VERIFIED** | Canonical public static URL not HTTP-probed during Stage 3 or consolidation. |

### Explicit Interpretation Limits of Passing Unit Tests (`48/48`)
Passing **48/48 DB-free unit tests** in Stage 3 relied on Mockito repository mocks and injected service constructors (including nullable/relaxed repo paths), and therefore **DOES NOT PROVE**:
- SQL Server DDL constraints, indexes, pessimistic locking behavior under contention, or JPA query correctness.
- Browser DOM rendering, Phaser animation sync, `localStorage` isolation, or frontend error/rollback UX.
- HTTP filter ordering, `SecurityConfig` `permitAll` rules on real endpoints, or CORS preflight behavior.
- Live Vercel static hosting or backend API availability.
- Server authority over Raid boss turns, player HP loss, defeat timing, or multi-wave transitions.

---

## 14. Product Owner Decision Register (`D-01` to `D-16`)

> [!IMPORTANT]
> All 16 decisions below require explicit Product Owner sign-off before permanent engineering implementation alters game rules, economy, privacy, pedagogy, or production infrastructure. Any engineering notes included are **recommendations only**, not approved policy.

### Decision Summary Table

| ID | Decision | Why it matters | Options | Technical consequences | PO approval |
|---|---|---|---|---|---|
| **D-01** | Practice Mode rewards (`F-02`, `F-24`, `F-36`) | UI claims Practice grants no ranked reward while SQL grants full XP/Coins; Practice also skips stage locks. | A. No progression rewards (`0 XP / 0 Coins`)<br>B. Reduced capped rewards<br>C. Full rewards (update UI copy to match) | Server `finalizeGameSessionAndAward` reward branch, daily/replay cap schema if Option B, `#modePracticeBtn` locking during active Campaign runs (`minigame.js`). | **`PENDING PO DECISION`** |
| **D-02** | Raid combat authority (`F-06`, `F-21`, `F-31`) | Boss turns, HP loss, turn counter, and defeat live solely client-side; unused `BossActionEvent`/`RaidRound` tables sit idle. | A. Fully server-authoritative combat<br>B. Hybrid server-validated turn transitions<br>C. Current client-authoritative with sync | Option A activates `BossActionEvent`/`RaidRound` & explicit turn/counterattack endpoints; Option B validates turn limits & wave kills cleanly without full real-time timer lock; Option C retains cheating surface. | **`PENDING PO DECISION`** |
| **D-03** | Mastery definition (`F-03`, `F-35`) | Words currently reach `MASTERED` purely from Raid board discovery without Recall accuracy, and never demote on failure. | Define staged progression across: Discovery, Correct Answer, Delayed Recall, Repeated Recall, `MASTERED`, Demotion/Decay | Requires schema fields (`dueDate`, `intervalDays`, `easeFactor`, `lapses`) if spaced repetition / demotion is adopted, plus reconciling `uniqueReviewed` vs `mastered` counters. | **`PENDING PO DECISION`** |
| **D-04** | Core Word fairness (`F-01`, `F-36`) | `/stages/{stageId}/runtime` (`permitAll`) and action DTOs leak plaintext Core Words openly. | A. Fully hidden server-side (`masked` + clue + revealed indices only)<br>B. Progressive letter/clue hint reveal<br>C. Visible word showcase (casual) | Options A/B require stripping `coreWord` plaintext from backend DTOs and updating `minigame.js` to validate Core Word submissions exclusively via server response. | **`PENDING PO DECISION`** |
| **D-05** | Vocabulary identity (`F-10`) | Same English word in different sets creates separate `word_id` and `UserWordMastery` rows in SQL vs uppercase string collapse in frontend JS. | A. Global normalized word/lemma mastery identity<br>B. Per-set contextual mastery (`word_id`)<br>C. Contextual storage with cross-set summary rollup | Impacts `user_word_mastery` keys, CEFR/meaning specificity across polysemous terms (IT vs Business vs General), and Account Mastery UI grouping (`account.js`). | **`PENDING PO DECISION`** |
| **D-06** | Vocabulary selection (`F-11`, `F-19`, `F-09`) | `findTop40...OrderByWordTextAsc` deterministically biases Raid words, bonus tiles, and Recall distractors toward A-starting entries. | A. Seeded full-set randomization per session<br>B. Weakness/SRS-weighted selection<br>C. Retain current alphabetical Top-40 | Options A/B require repository full-set sampling queries (`buildBoard`, `getStageRuntime`, `MasteryServiceImpl.generateRecallChallenge`) and deterministic seed tracking for replayability. | **`PENDING PO DECISION`** |
| **D-07** | Loadout API ownership (`F-20`, `F-34`) | Hero choice & skill loadouts split between legacy `/account/loadout` (rejects `arcane_mage`) and `/progression/loadout`. | A. Progression API `/api/v1/progression/loadout` as sole source (keep avatar on `/account/profile`)<br>B. Support `arcane_mage` in `/account/loadout` too<br>C. Deprecate/migrate legacy `user_loadouts` | Unifies hero selection + avatar sprite table (`avatar-ts-8`/`18` swap fix), removes client dual-save coercion (`arcane_mage -> warrior`), and simplifies `AccountServiceImpl`. | **`PENDING PO DECISION`** |
| **D-08** | Vercel production topology (`F-05`, `F-26`) | Vercel currently serves static frontend only, so all `/api/*` calls return `404` outside localhost. | A. Static Demo only (keep intentional fallback)<br>B. Public backend API with full-stack hosting & proxy/CORS<br>C. Hybrid Demo + optional authenticated prod backend | Option A requires zero backend hosting changes (fix client Demo UX only); Options B/C require `vercel.json` proxy or `api.js` base URL + hosted Spring Boot + CORS (`application-prod.properties`). | **`PENDING PO DECISION`** |
| **D-09** | Leaderboard privacy (`F-04`) | Public `/api/v1/home/overview` exposes `userId`, `username`, `displayName`, `avatarUrl`, `levelCurrent`, `xpTotal`, `coins`. | Choose public fields (Display Name vs `@username`, Rank, XP; hide `userId` & `coins`; optional opt-out/anonymization) | Trims `UserSummaryDto` serialization on public endpoints; `home.js` already omits `userId` and `coins` from UI rendering. | **`PENDING PO DECISION`** |
| **D-10** | Authentication policy (`F-04`, `F-13`, `F-29`) | Login enumerates usernames, lacks brute-force rate limit/lockout, stores JWT in `localStorage`, and caches roles for 24h TTL. | Specify policy for: failed-attempt throttling/lockout, generic login errors, min password length, JWT TTL/cookie/refresh, live role revocation | Requires filter/rate-limiter middleware, Auth service message updates, `HttpOnly` cookie migration (if chosen over `localStorage`), and role/session version claim check if instant role downgrade is needed. | **`PENDING PO DECISION`** |
| **D-11** | Skill Point policy (`F-30`) | `ProgressionServiceImpl:274` grants `+3 SP` for Stages 4–6; `raid-registry.js:253, 274` shows `+4 SP` for Stages 5–6. | A. Standardize on `+3 SP` for Stages 5–6 (update JS registry)<br>B. Standardize on `+4 SP` for Stages 5–6 (update Java service) | Total max campaign SP changes (`15` SP vs `17` SP earned + `3` starter); must sync `ProgressionServiceImpl` & `raid-registry.js` and consider existing test/user backfill if Option B. | **`PENDING PO DECISION`** |
| **D-12** | Quiz Demo behavior (`F-27`) | Demo users select SQL Quiz sets (Business/Tech) via `/quiz/sets` and then receive 5 hardcoded OOP sample questions. | A. Serve sanitized read-only preview questions matching selected SQL set (no XP)<br>B. Clearly hide SQL sets in Demo & label standalone "Sample IT Demo Quiz" | Option A adds a public un-rewarded preview question endpoint or payload (`QuizController`); Option B simplifies `games-lite.js` to stop calling `/api/v1/quiz/sets` in Demo. | **`PENDING PO DECISION`** |
| **D-13** | Production backend & DB hosting (`F-05`, `F-26`, `D-08`) | No production Spring Boot host or TLS SQL Server environment is verified or provisioned in repo docs. | Select target Spring Boot runtime host & managed SQL Server topology (if `D-08` B/C) | Dictates TLS certificates (`application-prod.properties`), secret manager provisioning (`APP_JWT_SECRET`, DB credentials), backup/PITR automation, and CI/CD pipelines. | **`PENDING PO DECISION`** |
| **D-14** | Target user and learning persona | Content mixes IT technical vocabulary, IELTS sets, OOP quizzes, and Japanese templates; vocabulary/distractors lack persona tuning. | Prioritize primary launch audience: English Learners / IELTS / Workplace IT English / General Vocabulary | Shapes quiz content curation, CEFR weighting, set prioritization, and Practice/Campaign progression friction. | **`PENDING PO DECISION`** |
| **D-15** | Retention and session cleanup (`F-14`, `F-09`) | Abandoned `GameSession`, `RaidSession`, and `MasteryRecallChallenge` rows accumulate indefinitely as `ACTIVE`/`IN_PROGRESS`. | Define concurrent active session rule, session TTL/auto-abandon threshold, and battle/log retention window | Governs scheduled cleanup jobs (`@Scheduled`), `startSession` auto-abandon policy, and historical leaderboard/analytics retention guarantees. | **`PENDING PO DECISION`** |
| **D-16** | Coin economy (`F-02`) | Users earn Coins in Quiz & Raid completions, yet zero features allow spending Coins. | A. Introduce coin sink (cosmetics, hints, avatars, practice passes, non-paywall unlocks)<br>B. Remove Coins until designed<br>C. Cosmetic leaderboard/wallet metric only | Determines whether new spend transaction ledger APIs (`RewardTransaction` negative deltas + shop/inventory tables) must be engineered. | **`PENDING PO DECISION`** |

### Detailed PO Briefs (`D-01` through `D-16`)

#### `D-01` — Practice Mode Rewards
- **Question:** Should Practice Mode award no XP/Coins, reduced rewards, or full rewards?
- **Options:** A. No progression rewards (`0 XP / 0 Coins`); B. Reduced capped rewards (e.g., percentage or daily Practice cap); C. Full rewards (explicitly removing "không tính thưởng xếp hạng" copy).
- **Impact Analysis:** Option A prevents risk-free farming without timers (`CF-12`), matching existing UI copy and keeping Campaign meaningful, though casual practice users gain no numerical XP feedback. Option B rewards effort while discouraging infinite Practice grinding, adding cap/diminishing-return ledger logic. Option C preserves current SQL payout (`LexRaidServiceImpl:1068-1103`) but permanently weakens Campaign motivation and skews public Leaderboard rankings (`users.xpTotal`) unless Practice XP is separated. Regardless of choice, client mid-run Campaign->Practice rule toggling (`minigame.js:704-737`) should be locked technically once a session starts. *(Status: `PENDING PO DECISION`)*

#### `D-02` — Raid Combat Authority
- **Question:** Should boss turns, player HP loss, turn limits, defeat, and wave transitions become server-authoritative?
- **Options:** A. Fully server-authoritative combat (every word/skill/timeout resolves enemy counterattacks & round increments on server using `BossActionEvent`/`RaidRound`); B. Hybrid model (client renders/orchestrates UX timers while server enforces round counter caps, server-computed wave transitions, and turn-event logging on each action); C. Keep current client-authoritative defeat/damage model with frontend wave bugfixes only.
- **Impact Analysis:** Option A closes client-tampering vectors where modified JS never sends `finish(LOST)` or takes damage, activates dormant `BossActionEvent`/`RaidRound` entities, and requires new boss-action DTO fields plus turn/timeout endpoints (`LexRaidController`), increasing server state complexity and latency coupling. Option B limits attack surface with lower refactor cost than full real-time server ticks. Option C requires minimal backend effort (still requires fixing `submitWord` & `guessCoreWord` frontend bugs in `CF-07`) but leaves anti-cheat unenforceable for player HP and defeat conditions. *(Status: `PENDING PO DECISION`)*

#### `D-03` — Mastery Definition
- **Question:** Should discovering a word in Raid be enough to increase mastery, or should mastery require successful recall?
- **Concept Options:** Discovery (`timesFound`, exposure only); Correct In-Game Answer (`Core Word` solved); Delayed Recall (`/mastery/recall` passed after session); Repeated Successful Recall (`>= N` distinct sessions/days); `MASTERED` status strictly gated behind verified recall; Demotion/decay upon failed Recall (spaced repetition). **No final numeric thresholds are predefined here pending PO approval.**
- **Impact Analysis:** Requiring recall prevents grinding `"MASTERED"` purely via repeated easy board swipes (`CF-15`) and aligns `uniqueReviewed` (`timesAnsweredCorrect > 0`) with `mastered` (`masteryState == MASTERED`), while demotion + SRS scheduling (`dueDate`, `intervalDays`) requires a small SQL migration on `user_word_mastery`. *(Status: `PENDING PO DECISION`)*

#### `D-04` — Core Word Fairness
- **Question:** Should the Core Word be visible to the player, hidden, or revealed through a controlled hint?
- **Fairness & Validation Interplay:** Currently `GET /stages/{stageId}/runtime` (`permitAll`) exposes plaintext `coreWord` and `coreWords`, and `minigame.js` reads them directly (`CF-01`). Under a hidden or progressive-hint model, runtime endpoints send only word length, part of speech/clue text, and solved letter mask (`_ _ _ _`), revealing letters progressively as player earns clue points and validating guesses exclusively server-side on `submitWord` / `guessCoreWord`—eliminating trivial network-tab spoilers. *(Status: `PENDING PO DECISION`)*

#### `D-05` — Vocabulary Identity
- **Question:** Should the same normalized word across multiple vocabulary sets share one global mastery identity?
- **Considerations Across Learning Dimensions:**
  - *Mastery aggregation:* Global identity prevents players from re-grinding mastered words in new sets; however, UI/DB must resolve how per-set counts sum.
  - *CEFR levels & Different meanings:* The same surface word (e.g., `"compile"`, `"bank"`, `"branch"`, `"contract"`) carries distinct domain meanings, parts of speech, and CEFR grades across General English vs IT vs Business sets. Merging them unconditionally erases meaning nuance.
  - *Contextual learning & Set-specific progress:* Per-set identity (`word_id`, current SQL schema) preserves contextual meaning recall and per-chapter completion stats; global identity benefits cross-mode vocabulary growth. Hybrid approaches (per-sense `word_id` storage + grouped display rollups) carry migration/query complexity. *No assumption is made that global identity is universally superior.* *(Status: `PENDING PO DECISION`)*

#### `D-06` — Vocabulary Selection
- **Question:** Should Raid word selection (and Recall distractor generation) be randomized or weighted instead of relying on the first alphabetical 40 words?
- **Learning & Gameplay Impact:** Switching away from `findTop40...OrderByWordTextAsc` (`CF-20`) ensures late-alphabet vocabulary (M–Z) actually appears on Raid boards (`buildBoard`) and Recall distractors (`MasteryServiceImpl`), improving coverage balance and reducing predictable early-alphabet farming. Weighted/spaced-repetition selection focuses encounters on weak or unreviewed words, while deterministic seeded full-set sampling keeps board seeds reproducible if desired. *(Status: `PENDING PO DECISION`)*

#### `D-07` — Loadout API Ownership
- **Question:** Which API should be the single source of truth for player loadout?
- **Options:** A. Progression loadout endpoint (`/api/v1/progression/loadout`) as authoritative hero + skills + loadout source (moving avatar preferences purely to account profile); B. Account loadout endpoint (`/api/v1/account/loadout`) updated to handle all heroes; C. Phased unified API + deprecation migration from legacy `user_loadouts`.
- **Arcane Mage Compatibility (`CF-25`):** Legacy `AccountServiceImpl:31` rejects `arcane_mage` (`ALLOWED_UNITS` excludes it) even though SQL DDL `P6_1_MIGRATION_UP.sql:38-40` permits `ARCANE_MAGE` and `account.js:800` coerces `arcane_mage` to `warrior`. Unifying under `/api/v1/progression/loadout` (engineering recommendation only, pending PO sign-off) eliminates coercion and conflicting avatar assets (`CF-26`). *(Status: `PENDING PO DECISION`)*

#### `D-08` — Vercel Production Topology
- **Question:** Should Vercel remain a static Demo frontend or should the project support a public full-stack backend?
- **Options:** A. Static Demo only (zero public SQL backend; Demo local progression showcase); B. Public backend API with full-stack hosting (proxied `/api/*` rewrites or CORS API origin); C. Hybrid Demo fallback when unauthenticated + live authenticated backend when online.
- **Note:** No cloud backend or database infrastructure is provisioned or recommended without PO approval (`D-13`). Under Option A, `/api/*` `404` on Vercel (`CF-29`) is an intentional topology boundary rather than an outage. *(Status: `PENDING PO DECISION`)*

#### `D-09` — Leaderboard Privacy
- **Question:** What player information should be public?
- **Elements Requiring Policy:** `username`, `userId`, `XP`, `coins`, rank order, and public profile visibility.
- **Privacy Recommendation:** Engineering recommends minimizing personal and internal fields on unauthenticated endpoints—specifically omitting numeric `userId` and `coins` from public `UserSummaryDto` (`/api/v1/home/overview`, unused by `home.js`), and deciding whether `@username` stays public alongside `displayName` or uses anonymized display aliases. Final visibility policy belongs to PO. *(Status: `PENDING PO DECISION`)*

#### `D-10` — Authentication Policy
- **Question:** What should the account security policy be?
- **Elements Requiring PO Sign-Off:** Login attempt rate limiting (IP/account thresholds), lockout vs progressive exponential delay, generic login failure messages (removing `"Tai khoan khong ton tai"` enumeration in `AuthServiceImpl:76`), minimum password complexity/length (currently `>=6`), JWT expiration lifetime & refresh/revocation mechanism (`localStorage` vs `HttpOnly` cookie storage), and whether admin/role changes must invalidate tokens immediately instead of waiting for JWT TTL. *No thresholds or TTL numbers are finalized without PO sign-off.* *(Status: `PENDING PO DECISION`)*

#### `D-11` — Skill Point Policy
- **Question:** Should Stage 5–6 award `+3` or `+4` Skill Points?
- **Discrepancy:** Backend `ProgressionServiceImpl.java:274` grants `stageOrder <= 3 ? 2 : 3` (`+2` Stages 1–3; **`+3` Stages 4–6** = 15 Campaign milestone SP total), whereas frontend `raid-registry.js:232, 253, 274` awards `+3` (Stage 4) and **`+4` (Stages 5 & 6)** (= 17 Campaign milestone SP total), causing UI Chapter Map promises to disagree with SQL rewards (`CF-14`). PO must choose `+3` vs `+4` before aligning both catalogs. *(Status: `PENDING PO DECISION`)*

#### `D-12` — Quiz Demo Behavior
- **Question:** Should Demo Quiz use actual vocabulary questions or clearly label itself as a sample/demo quiz?
- **Options:** Use read-only topic questions matching the SQL `QuizSet` list shown by `games-lite.js:203`, OR remove the misleading SQL set selector in Demo mode and explicitly label the 5 hardcoded OOP/Auth/CI/Idempotency/CoreWord questions (`CF-24`) as a standalone sample preview. *(Status: `PENDING PO DECISION`)*

#### `D-13` — Production Backend and Database Hosting
- **Question:** What is the approved production topology for Spring Boot and SQL Server?
- **Implications:** Tied directly to `D-08` Option B/C. Requires selecting hosting architecture, managed SQL Server with mandatory TLS (`application-prod.properties:8`), secrets injection (`APP_JWT_SECRET`, `SPRING_DATASOURCE_PASSWORD`), custom CORS domain origins (replacing placeholder `https://lexraid.example.com`), observability, and backup/restore cadence. *No cloud vendor or budget is assumed here.* *(Status: `PENDING PO DECISION`)*

#### `D-14` — Target User and Learning Persona
- **Question:** Who is the first target audience?
- **Directions:** English Learners (general fluency), IELTS Learners (academic/topic sets), Workplace IT English Learners (OOP/Backend/Network terms), or General Vocabulary Learners. *No market selection is assumed.* Directly informs corpus curation (`P4` sets), Quiz Demo alignment (`D-12`), and Mastery stringency (`D-03`). *(Status: `PENDING PO DECISION`)*

#### `D-15` — Retention and Session Cleanup
- **Question:** What policy should govern expired raid/game sessions and stored learning history?
- **Operational & Retention Implications:** Governs single-vs-multi open session caps (`CF-09`), idle expiry thresholds before marking abandoned `RaidSession`/`GameSession`/`MasteryRecallChallenge` rows closed, purging stale transient snapshots (`board_snapshots`, expired `revoked_jwt_tokens`), and retention period for historical score/reward audit ledgers (`word_submit_events`, `skill_cast_events`, `reward_transactions`). *(Status: `PENDING PO DECISION`)*

#### `D-16` — Coin Economy
- **Question:** Should coins have a meaningful spending mechanism, and if so, what should they unlock?
- **Implications:** Currently Quiz and Raid reward Coins uncapped (`CF-11`) with zero spend capability. Options include cosmetic avatars/themes/battle FX, gameplay utility items (hints, practice rerolls, cosmetics) vs keeping coins strictly prestige-only or deferring until Economy v2. *No real-money monetization or paid purchases may be introduced without explicit PO authorization.* *(Status: `PENDING PO DECISION`)*

---

## 15. Technical Recommendations (Engineering Fixes Separate From Product Decisions)

These technical improvements resolve objective software defects without silently altering PO-governed product rules, and should **only be implemented after PO approval of any coupled Phase 0 decisions**:

1. **Error & Security Hygiene:**
   - Replace bare `@ExceptionHandler(Exception.class)` in `AccountController.java:54-65` (`CF-04`) with specific exception handlers (`IllegalArgumentException`, `IllegalStateException`, `MethodArgumentNotValidException`), returning a generic message on unexpected HTTP 500 errors.
   - Add `SELECT DB_NAME()` assertion (`GamifiedLearningPlatform_P6_Test`) to `P61SqlServerIntegrationTest` (matching `P2`, `P3Rpg`, `P3Security` integration tests), gate `MainTests`, and expand `DatasourceSafetyPostProcessor` regex to catch `database=` JDBC alias (`CF-06`).
   - Add filtered DB unique index on `dbo.reward_transactions (source_type, source_id) WHERE source_id IS NOT NULL` (`CF-10`).
   - Add `"OPTIONS"`/route wildcard `"/api/v1/games/**"` in `SecurityConfig.java:59` and make `HomeServiceImpl.getRecommendedStage()` return `null` safely if no active stage exists (`CF-30`).
   - Treat expired Bearer JWTs gracefully on `permitAll` `/api/v1/auth/logout`, and align `api.js:423` (`minlength="4"` username) and `auth.html:114-137` HTML validation constraints with `AuthRegisterRequest` (`CF-05`).
   - Replace string-concat JSON/regex JWT parsing in `JwtTokenService` with Jackson `ObjectMapper`, enforce secret complexity validation in `prod`, and restrict non-Spring fail-open filter constructor visibility (`CF-02`).

2. **Frontend/API Contract & State Integrity:**
   - Isolate `localStorage` keys per `userId` vs `demo`, clear auth-coupled caches safely on `clearAuth()`, and stop `home.js:361` / `minigame.js:1664, 2548` from passing null/undefined `masterySummary` into `hydrateFromServerSnapshot()` (`CF-27`).
   - Render Character Hall Word Mastery (`account.js`) strictly from `/api/v1/mastery` items keyed by `wordId` in `BACKEND_CONNECTED` mode, removing `localStorage['glp.wordJournal']` reliance and the hazardous `[idx]` fallback (`CF-17`).
   - Add state snapshots/rollback on `PUT /api/v1/progression/loadout` errors and lock buttons during in-flight learn/upgrade/equip calls (`CF-28`).
   - Synchronize avatar ID/label/asset tables across `AccountServiceImpl`, `account.js`, and `api.js` (fixing swapped `avatar-ts-8` / `avatar-ts-18`) (`CF-26`).
   - Fix `minigame.js` Wave 1–4 death/entrance transition detection in `submitWord()` (`waveIndex > prevWave` parity with `castSkill`), fix `guessCoreWord()` so it respects `backendResult.raidStatus === 'WON'` and server `bossHpRemaining`/`waveIndex` rather than forcing `state.bossHp = 0` (`CF-07`), fix HUD turn denominator (`minigame.js:1074` using actual `maxTurns`) (`CF-14`), disable mid-run `#modePracticeBtn` switching on active `CAMPAIGN` SQL sessions (`CF-12`), and mask `#flashWord` while `#volcardRecallBox` is open (`CF-18`).
   - Propagate `actionId` on `submitWord` (`CF-08`), add `optionsJson` membership validation on `MasteryServiceImpl.submitRecallAttempt` (`CF-16`), and enforce `vocabularySet.isActive` + empty-topic masking + DB-side Volcard pagination (`CF-21`, `CF-22`, `CF-23`).
   - Add `try/catch` around `decodeURIComponent` in `preview-server.js` and retire/sync stale `src/main/resources/preview-server.js` (`CF-31`); remove broad `catch (Exception ignored)` fallback probing in `AccountServiceImpl` (`CF-33`) and plan modular decomposition of `LexRaidServiceImpl` (`CF-32`).

---

## 16. Proposed Remediation Roadmap (Proposal Only — Not Approved Execution Plan)

> [!NOTE]
> This sequence is an **engineering proposal only** pending PO approval. No calendar dates, deadlines, or financial budgets are assigned.

### Phase 0 — PO Decisions
- **Preconditions:** Stakeholder review of Sections 6, 13, and 14 of this consolidated audit report.
- **Relevant finding IDs:** `CF-01` (`D-04`), `CF-02` (`D-10`), `CF-03` (`D-09`, `D-10`), `CF-07` (`D-02`), `CF-09` (`D-15`), `CF-11`/`CF-12`/`CF-13` (`D-01`, `D-16`), `CF-14` (`D-11`), `CF-15` (`D-03`), `CF-19` (`D-05`), `CF-20` (`D-06`), `CF-24` (`D-12`), `CF-25` (`D-07`), `CF-29` (`D-08`, `D-13`), plus `D-14`.
- **Expected outcome:** Signed-off decisions `D-01`–`D-16` locking target product behavior, combat authority scope, mastery criteria, Practice rules, and production vs Static Demo scope.
- **Required tests:** None (governance step).
- **PO approval dependency:** **Blocking (`D-01` through `D-16`)**.
- **Deployment dependency:** Determines target deployment architecture (`D-08`, `D-13`).

### Phase 1 — Security and Data Integrity
- **Preconditions:** PO alignment on `D-04` (Core Word exposure), `D-09` (Privacy), `D-10` (Auth/JWT), and `D-15` (Session policy—optional for test safety).
- **Relevant finding IDs:** `CF-01` (`F-01`), `CF-02` (`F-13`), `CF-03` (`F-04`), `CF-04` (`F-08`/`F-33`), `CF-05` (`F-29`), `CF-06` (`F-15`), `CF-10` (`F-07`), `CF-16` (`F-09` `optionsJson`), `CF-27` (`F-23` `localStorage` isolation), `CF-30` (`F-28`).
- **Expected outcome:** No Core Word leaks on public runtime endpoints; rate limiting + generic login errors; hardened JWT parsing/secret checks; sanitized `AccountController` errors; `DB_NAME()` assertion on all SQL integration tests; DB unique index on `reward_transactions`; account-scoped browser storage.
- **Required tests:** Unit tests (`JwtSecurityTest`, `P3SecurityUnitTest`, `DatasourceSafetyTest`, `MasteryServiceTest`), SQL Server concurrency & ownership integration tests (`P61SqlServerIntegrationTest` on `P6_Test`), browser multi-account isolation check.
- **PO approval dependency:** **`D-04`, `D-09`, `D-10`** (`CF-04`, `CF-06`, `CF-10`, `CF-27`, `CF-30` can proceed as technical safeguards once scoped).
- **Deployment dependency:** Required before any public authenticated production backend (`D-08` B/C).

### Phase 2 — Raid Combat Correctness
- **Preconditions:** Phase 0 `D-02` (combat authority) & `D-01`/`D-15` (Practice rules / session lifecycle) signed off; Phase 1 Core Word changes coordinated.
- **Relevant finding IDs:** `CF-07` (`F-06`/`F-21`), `CF-08` (`F-31`), `CF-09` (`F-14`), `CF-12` (`F-24`), `CF-13` (`F-36`), `CF-14` (`F-30` HUD turn display), `CF-32` (`F-12` partial decomposition).
- **Expected outcome:** Reliable multi-wave transition animations & Core Word victory logic in `minigame.js`; server-side `actionId` idempotency on `submitWord`; locked mode switching during active Campaign runs; PO-selected boss turn/HP/defeat authority (`BossActionEvent`/`RaidRound` activated if `D-02` A/B); bounded session lifecycle/cleanup.
- **Required tests:** Multi-wave `LexRaidP6CombatTest` expansion, SQL session/idempotency ITs on `P6_Test`, full Chromium/Playwright multi-wave E2E (Campaign Wave 1–5 Win, Defeat, Core Word Kill, Practice mode switch).
- **PO approval dependency:** **`D-01`, `D-02`, `D-04`, `D-15`**.
- **Deployment dependency:** Required before public Raid gameplay launch with live SQL persistence.

### Phase 3 — Frontend/API Consistency
- **Preconditions:** PO alignment on `D-07` (Loadout API ownership), `D-11` (Stage 5–6 SP), `D-12` (Quiz Demo), `D-08` (Demo vs SQL boundary).
- **Relevant finding IDs:** `CF-14` (`F-30` SP count), `CF-17` (`F-22`), `CF-24` (`F-27`), `CF-25` (`F-20`), `CF-26` (`F-34`), `CF-28` (`F-25`), `CF-31` (`F-37`), `CF-33` (`F-18`).
- **Expected outcome:** Single authoritative Loadout API cleanly supporting `arcane_mage` & consistent avatar sprites; Character Hall Mastery bound strictly to SQL `/api/v1/mastery` by `wordId`; rollback + button locking on loadout/skill updates; consistent Demo vs SQL Quiz experience; clean SP awards across registry & backend.
- **Required tests:** Account & progression unit/integration tests (`AccountProfileServiceTest`, `ProgressionServiceTest`, `QuizProgressionTest`), browser UI regression checks across Home/Account/Volcard/Quiz in both SQL and Demo modes.
- **PO approval dependency:** **`D-07`, `D-08`, `D-11`, `D-12`**.
- **Deployment dependency:** Eliminates user-facing UX drift in both Static Demo and Full-Stack builds.

### Phase 4 — Learning System Correctness
- **Preconditions:** PO alignment on `D-03` (Mastery rules), `D-05` (Vocabulary identity), `D-06` (Word selection), `D-14` (Target learner persona).
- **Relevant finding IDs:** `CF-11` (`F-02` rewards/sinks via `D-16`), `CF-15` (`F-03`), `CF-16` (`F-09` distractor quality), `CF-18` (`F-35`), `CF-19` (`F-10`), `CF-20` (`F-11`/`F-19`), `CF-21` (`F-32`), `CF-22` (`F-17`), `CF-23` (`F-16`).
- **Expected outcome:** Discovery separated cleanly from Recall mastery (plus SRS/demotion if approved under `D-03`); Volcard masks target word during Recall; unbiased/weighted Raid & Recall sampling replacing `TOP 40 OrderByWordTextAsc`; DB-side Volcard pagination with strict `isActive` filtering and empty-topic exclusion; finalized vocabulary identity & coin sink (`D-16`).
- **Required tests:** Mastery & Volcard service/SQL integration tests on seeded corpus, CEFR/search/pagination tests, Volcard Recall E2E.
- **PO approval dependency:** **`D-03`, `D-05`, `D-06`, `D-14`, `D-16`**.
- **Deployment dependency:** Any SQL schema migration for mastery/SRS/identity requires rollout migration plan before app deploy.

### Phase 5 — Production Readiness
- **Preconditions:** Phases 0–4 completed cleanly according to approved `D-08` and `D-13` target topology.
- **Relevant finding IDs:** `CF-29` (`F-05`/`F-26`), `CF-02` (prod secret validation), `CF-06` (prod DB protection), plus operational configs (`application-prod.properties`, `vercel.json`).
- **Expected outcome:** Provisioned Spring Boot host + managed SQL Server (if `D-08` B/C) with TLS encryption (`encrypt=true;trustServerCertificate=false`), production CORS allowlist replacing `https://lexraid.example.com`, secret management, health/error monitoring, automated DB backup & restore drills, and verified Vercel API routing/fallback.
- **Required tests:** Full SQL integration suite against isolated staging DB, live HTTP API smoke/security checks, Playwright/Chromium E2E against staging & production URLs, Vercel live verification.
- **PO approval dependency:** **`D-08`, `D-13`**.
- **Deployment dependency:** Mandatory final gate before announcing public full-stack production availability.

---

## 17. Unverified Issues and Required Reproduction

Because Stage 3 ran **DB-free checks only** and no runtime execution was conducted in this consolidation audit, the following critical behaviors remain **UNVERIFIED / HYPOTHESIS — NEEDS REPRODUCTION** and require targeted execution before remediation sign-off:

1. **Multi-Wave Raid Flow & Wave 1–4 `submitWord` / `guessCoreWord` E2E (`CF-07` / `F-21`):**
   - *Missing verification:* Live browser E2E against running Spring Boot + SQL Server killing Waves 1–4 via `submitWord`, `castSkill`, and `guessCoreWord`, verifying boss death VFX, Wave 2–5 spawn resets, and final `WON`/`LOST` DB persistence.
2. **Reward & `submitWord` Concurrency Stress Under SQL Server (`CF-10` / `F-07`, `CF-08` / `F-31`):**
   - *Missing verification:* Parallel HTTP POST race tests hitting `/sessions/{id}/finish` and `/sessions/{id}/submit-word` simultaneously against SQL Server to prove whether `findByIdForUpdate` holds cleanly under SQL Server lock escalation/timeouts without duplicate `RewardTransaction` rows.
3. **Campaign-to-Practice Mid-Battle Exploitation Path (`CF-12` / `F-24`):**
   - *Missing verification:* Live browser session booting Stage 1 Campaign (`CAMPAIGN` `RaidSession`), clicking `#modePracticeBtn`, verifying 99 hints / unlimited timer applies cleanly while `/finish` persists `clearCount = 1` and unlocks Stage 2 + Arcane Mage.
4. **Character Hall Wrong-`wordId` Mastery Submission (`CF-17` / `F-22`):**
   - *Missing verification:* Playwright test playing Raid (earning Global words in `glp.wordJournal`), logging into `/app/account` Mastery tab, clicking Recall on a journal row absent from `liveMastery.items`, and inspecting network payload `wordId` sent to `/api/v1/mastery/recall-challenge`.
5. **Cross-Account `localStorage` Leak & `home.js` Hydration Wipe (`CF-27` / `F-23`):**
   - *Missing verification:* User A logs in -> clears stage / gains `wordJournal` -> visits `/app/home` (verify `uniqueReviewedWords` wiped in `glp.p5.demoProgression.v1`) -> logs out / switches to User B or Demo mode -> inspect inherited UI state.
6. **Current-Baseline SQL Server Integration Suite (`CF-06` / `F-15` & Schema Alignment):**
   - *Missing verification:* Running `MainTests`, `P2VolcardQuizIntegrationTest`, `P3RpgIntegrationTest`, `P3SecurityIntegrationTest`, and `P61SqlServerIntegrationTest` on `GamifiedLearningPlatform_P6_Test` at commit `2d65b215` (and fixing `P61` DB assertion first).
7. **Live `totalWords` Discrepancy Check in Target Databases (`CF-22` / `F-17`):**
   - *Missing verification:* Read-only SQL census against `GamifiedLearningPlatform` and `GamifiedLearningPlatform_P6_Test` checking whether any active `vocabulary_topics` contain `is_active = 0` sets or words.
8. **Live Vercel Production Deployment Verification (`CF-29` / `F-05`, `F-26`):**
   - *Missing verification:* Live HTTP inspection of the canonical Vercel frontend deployment (`200 OK` assets, `/api/health` `404` Demo fallback, Console/CSP/SEO checks).

---

## 18. Audit Limitations

Per transparency and audit-integrity requirements:

1. **Missing Stage 2 Verbatim Source Document ("Document A / Document B"):** No standalone Stage 2 audit report files exist in the repository (`INSUFFICIENT EVIDENCE — REQUIRES FURTHER VERIFICATION` for any nuance strictly dependent on unarchived Stage 2 prose). All Stage 2 finding IDs `F-01` through `F-19` were independently verified against actual Java, JS, SQL, config, and test source files.
2. **Static Inspection ≠ Runtime Behavior:** `VERIFIED — STATIC SOURCE EVIDENCE` confirms that code paths, annotations, SQL constraints, or configs exist as written, **not** that runtime Spring wiring, SQL Server query plans, or DOM/Phaser event loops trigger identically without runtime testing.
3. **Historical vs Re-executed Tests:** Stage 3 checks (`23/23` JS syntax, `16/16` Python scanner tests, `11` classes / `48/48` DB-free unit tests) are **historical reported results (`2026-12-07T11:32`)**; no tests were rerun during this consolidation task.
4. **Integration & SQL Coverage Not Executed in Stage 3:** No Spring Boot context tests, live SQL Server (`GamifiedLearningPlatform_P6_Test`) integration tests, or concurrent DB race benchmarks ran in Stage 3 (earlier `2026-12-05` surefire files predate Stage 3).
5. **No Browser E2E or Live HTTP API Execution:** Playwright/Chromium end-to-end UI workflows, network waterfalls, and multi-wave Phaser combat flows were not executed on baseline `2d65b215`.
6. **No Production Environment Verification:** Neither Vercel live static hosting nor any hosted Spring Boot / production SQL Server deployment was probed or verified; no hosted backend infrastructure is established by repository evidence.
7. **Unreproduced Race / State Hypotheses:** Concurrent duplicate requests (`F-07`, `F-31`), UI rapid-click race timings (`F-25`), and full multi-wave E2E state divergence (`F-21`) remain hypotheses until reproduced dynamically.

---

## 19. Final Audit Conclusion

At commit baseline `2d65b2158a99444b2437f03f21aa45e542423dcd` on branch `feature/p4b3-rpg-combat-learning`, **Lex Raid / GamifiedLearningPlatform** exhibits a solid P6/P6.1 backend foundation for ownership checks, JWT revocation, datasource test isolation (`DatasourceSafetyPostProcessor`), server skill validation (`RpgCatalogRegistry`), and unit-tested progression rules—**paired with unresolved P1 security/fairness gaps, client-authoritative Raid combat + Wave 1–4/Core Word transition bugs, frontend/backend loadout and mastery state split-brain, un-namespaced `localStorage` leaks, Practice/Campaign rule mismatches, and static-only Vercel deployment without live E2E or current SQL integration proof.**

- All **37 findings (`F-01` through `F-37`)** are consolidated with full traceability into **33 findings (`CF-01` through `CF-33`)**.
- All **16 governance questions (`D-01` through `D-16`)** remain explicitly marked **`PENDING PO DECISION`** so no technical fix overrides Product Owner authority.
- **Readiness Determination:** The repository is **NOT READY** for full-stack production launch; controlled progression should follow **Phase 0 PO Decisions (`D-01`–`D-16`)** before phased engineering remediation (`Phase 1`–`Phase 5`).
