# LexRaid V1 — Phase 0 Baseline & Inspection Report

**Date:** 2026-12-10  
**Repository:** `Mky0611/GamifiedLearningPlatform` (`D:\Program Files\HFR\PE_Test\GamifiedLearningPlatform`)  
**Branch / Committed HEAD:** `main` @ `6c8dad6ec9fb933934f8855bc557be9a4918256c`  
**Verified Target Database:** `GamifiedLearningPlatform_P6_Test` on `DESKTOP-4CHONB3\SQL2022` (`SELECT DB_NAME()` verified; production DB `GamifiedLearningPlatform` strictly untouched).

---

## 1. Git & Workspace State to Preserve

- **Branch:** `main` (tracking `origin/main`).
- **HEAD:** `6c8dad6ec9fb933934f8855bc557be9a4918256c` (`feat(mastery): add spaced-repetition scheduling, recall validation, progression sync, and SQL hardening migration`).
- **Existing branches:** `main`, `backup`, `remotes/origin/main`, `remotes/origin/backup`. Confirmed `feature/lexraid-v1` does **not** exist yet.
- **Uncommitted tracked modifications (44 files, `+5,270 / -649` lines):** Preserves all P7.1 (`endTurn` idempotency), P7.2 (`guessCoreWord` idempotency), P7.2.1 (delayed replay metadata), P8/P8.1 (FE–BE combat sync, mobile fixes, Character Hall SRS due queue), and P9-prep changes (Christmas seasonal UI, `5×7` board, surgical tile replacement, `EnglishLexiconService` morphology analysis, 125-word lexicon seed).
- **Untracked files to preserve (not committed blindly):** `P9_Originality_Research/`, `docs/audits/`, `docs/sql/P7_1_*`, `P7_2_*`, `P7_2_1_*`, `P9_CHRISTMAS_*`, and prior review bundles `p7_*`–`p9_*.zip`.

---

## 2. Current Architecture Summary

| Layer | Verified Technology & Inventory |
|---|---|
| **Backend** | Java 21, Spring Boot `4.2.0`, Spring Data JPA, Spring Security (stateless JWT + DB `revoked_jwt_tokens`), `mssql-jdbc:13.2.1.jre11`, Lombok `1.18.36`. 11 Controllers, 22 Service classes, 35 Entities, 34 JPA Repositories. |
| **Database** | SQL Server (`GamifiedLearningPlatform_P6_Test`): 65 tables including `vocabulary_words` (2,222 rows), `stages` (6 `ACTIVE` `5×7` stages), `bosses` (14 rows), `boss_phases` (16 rows), `questions` (15 active rows across 3 sets), `quiz_attempts`, `user_word_mastery`, `mastery_recall_challenges`, `raid_sessions`, `word_submit_events`. |
| **Frontend** | Vanilla JS (22 files under `assets/js`), 11 CSS stylesheets, 10 HTML pages, Phaser 3 (`assets/vendor/phaser.min.js`) with fallback canvas renderer. |
| **Deployment** | `vercel.json` serves **static Frontend files only** (HTML/CSS/JS rewrites under `/src/main/resources/FrontEnd/`); `api.js` issues same-origin relative `/api/...` requests. |

---

## 3. Baseline Test Results (Executed Before Any V1 Code Changes)

| Suite | Command / Target | Result |
|---|---|---|
| **Maven Unit + Live SQL Server IT** | `mvn.cmd -o test` with `RUN_P61_SQL_IT=true` targeting `GamifiedLearningPlatform_P6_Test` (`SELECT DB_NAME()` verified) | **PASS: 86/86** (`0` failures, `0` errors, `0` skipped, `39.47s`) |
| **Frontend JS Syntax** | `node --check` on all 22 `.js` files in `FrontEnd/assets/js/` | **PASS: 22/22** (`0` syntax errors) |
| **Python Security & Importer Tests** | `python -m unittest discover -s src/main/resources/tools -p "test_*.py" -v` | **PASS: 19/19** (`0` failures) |

---

## 4. Existing Bugs & Gaps Directly Relevant to V1 Scope

1. **Feature A (Morphology False Positives & Unwired Combat Effects):**
   - In `EnglishLexiconService.java:97-275`, `analyzeMorphology()` relies on heuristic stem-stripping (`pickKnownStem`) that misclassifies non-derived or adjective words:
     - `ONLY` → matches `ON` (`ADVERB_LY`),
     - `EARLY` → matches `EAR` (`ADVERB_LY`),
     - `WICKED` → matches `WICK` (`PAST_ED`),
     - `MORNING` → matches `MORN` (`VERB_ING`),
     - Adjectives ending in `-ly` (`FRIENDLY`, `LOVELY`, `LONELY`, `SILLY`, `DAILY`, `COSTLY`, `DEADLY`, `LIKELY`, `LIVELY`, `UGLY`, `TIMELY`, `WEEKLY`, `MONTHLY`, `YEARLY`, `ELDERLY`, `BROTHERLY`, `MOTHERLY`, `FATHERLY`, `SCHOLARLY`, `ORDERLY`, `WORLDLY`, `HEAVENLY`, `EARTHLY`, `GHOSTLY`, `KINDLY`, `MANLY`, `WOMANLY`, `COWARDLY`, `CHILLY`, `CURLY`, `HOLLY`, `JOLLY`, `BELLY`, `BULLY`, `FOLLY`, `JELLY`, `LILY`, `ALLY`, `RALLY`, `SALLY`, `TALLY`, `VALLEY`, `BULKY` etc.) are misclassified as `ADVERB_LY`,
     - `-tion`/`-sion` (line 138) returns `NOUN_TION` even when no known stem is found (`derived = false`, e.g., `NATION`, `STATION`, `PASSION`, `MISSION`, `VERSION`, `VISION`, `PORTION`, `MOTION`, `NOTION`, `POTION`, `CAUTION`, `FICTION`, `FUNCTION`, `SECTION`, `OPTION`, `REGION`, `LEGION`, `SESSION`, `TENSION`, `PENSION`, `MANSION`, `CUSHION`, `FASHION`).
   - Verified morphology currently has **zero authoritative combat mechanics** in `LexRaidServiceImpl.submitWord()` (only used for validation/display text).
2. **Feature B (Disconnected Quiz → Mastery Loop):**
   - `dbo.questions` has **no `word_id` column** and `Question.java` has no `VocabularyWord` relation.
   - All 15 active Quiz questions in `GamifiedLearningPlatform_P6_Test` (Sets 1, 4, 5) map cleanly to 15 exact `vocabulary_words` rows (`word_id`: `1, 40, 46, 16, 63, 5, 7, 3, 15, 6, 17, 21, 23, 28, 18`), yet `QuizServiceImpl.submitAnswer()` never updates `user_word_mastery` or SM-2 scheduling.
3. **Feature C (Client-Only Boss Mechanics):**
   - `LexRaidServiceImpl` / `LexRaidCombatEngine` have **0** authoritative boss linguistic traits (`encounter-registry.js` traits run only in offline Preview Mode). No single language-challenge Boss mechanic exists on the server.
4. **Feature D (Responsive & Reduced-Motion Polish):**
   - No verified morphology badge feedback, boss linguistic carapace indicator, or quiz mastery-sync toast exists yet; `360px` viewport and `prefers-reduced-motion` alternatives across combat/quiz/boss states require explicit polish and 5-viewport visual QA.
5. **Phase 6 Deployment Limitation (Verified Early Blocker):**
   - `vercel.json` is **static Frontend only** (`.vercel/project.json`: `gamified-learning-platform`).
   - There is **no deployed remote Spring Boot staging backend** or public test SQL Server host configured in the repository (`application.properties` points to local `SPRING_DATASOURCE_URL`, `api.js` uses same-origin `/api/*` paths).
   - Per Section 10 of the PO mandate, Preview deployment **cannot** connect to production and must report this exact staging-backend gap if no safe remote staging backend exists.
