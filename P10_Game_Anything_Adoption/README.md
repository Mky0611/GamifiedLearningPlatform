# P10 — Selective Adoption of `HKUDS/Game-Anything` for LexRaid

**Status:** Research & Proposal Complete · Tier 1 Approved V1 Polish Scoped  
**Target Branch:** `feature/lexraid-v1` (baseline `bb1c2fe4b93bbce445a3ce0c2eaabe24ca038e7c`; `main` untouched at `6c8dad6ec9fb933934f8855bc557be9a4918256c`)  
**Reference Upstream Repository:** `https://github.com/HKUDS/Game-Anything`  
**Verified Upstream Snapshot:** Commit `5d6e8175a52d362412e04a9d22542be14d0c2b07` (`main`, License: `MIT`)  
**Verification Method:** Live GitHub API recursive tree fetch + raw file retrieval of 36 upstream documents (`LICENSE`, `README.md`, `harness/README.md`, `THIRD_PARTY_NOTICES.md`, and 32 files across 11 upstream skills)

---

## Executive Summary

`HKUDS/Game-Anything` is an AI-native browser-game harness and studio handbook built around turning domain knowledge into playable browser games with automated UX/accessibility/animation verification and optional RL agent training.

Rather than installing `Game-Anything` into LexRaid or replacing our stack, this research extracts **only the studio design, Phaser combat-feel, input-control, accessibility, and visual/QA verification practices** that strengthen LexRaid while strictly preserving our existing architecture:

- **Spring Boot (`Java 21` + `Spring Boot 4.2.0` + `SQL Server`) remains 100% authoritative** for combat calculation, verified morphology resolution, Boss mechanics (`BOSS_COMPILER_WARDEN`), `Vocabulary → Quiz → Mastery → Recall` SM-2 progression, rewards, and idempotency.
- **Phaser 3 (`battle-scene.js`) + Vanilla JS (`minigame.js`, `games-lite.js`, `volcard.js`) remain strictly responsible for rendering, animation, input dispatch, accessibility, and user feedback.** No combat authority is duplicated in JS or in a separate headless rules kernel.
- **Zero upstream code, kits, harness scripts, or third-party assets are copied into LexRaid.** All recommendations and V1 refinements are original implementations adapted to LexRaid's codebase.

---

## Deliverable Index

| Document | Required Sections Covered | Summary |
| --- | --- | --- |
| [`01_UPSTREAM_SKILLS_AND_SUITABILITY.md`](./01_UPSTREAM_SKILLS_AND_SUITABILITY.md) | **§1** Upstream skills & exact paths<br>**§2** Suitable practices<br>**§3** Unsuitable practices & why | Verified inventory of all 6 requested upstream skill directories plus 5 companion verification/UX/domain skills at commit `5d6e8175a5`, with explicit adopt vs. reject rationale. |
| [`02_LEXRAID_COMPONENT_MAPPING_AND_PROPOSALS.md`](./02_LEXRAID_COMPONENT_MAPPING_AND_PROPOSALS.md) | **§4** Proposed improvements mapped to LexRaid files & components | Concrete file- and line-level audit covering all 10 required improvement areas, split cleanly into **Tier 1 (Approved V1 Polish)** vs. **Tier 2 (Post-V1 Proposals awaiting PO approval)**. |
| [`03_QA_CHECKLIST_RISKS_AND_LICENSING.md`](./03_QA_CHECKLIST_RISKS_AND_LICENSING.md) | **§5** QA checklist per selected practice<br>**§6** Dependencies & compatibility risks<br>**§7** License & attribution considerations | Executable QA verification rubric (desktop/tablet/mobile, keyboard, touch, reduced motion, WCAG 2.2 AA, Boss & Morphology feel, FE–BE integration), technical compatibility analysis, and MIT / third-party attribution boundary. |

---

## Architectural Guardrails Enforced

1. **No Frontend/Backend Replacement:** Keep Phaser 3.90, Spring Boot 4.2.0, SQL Server (`GamifiedLearningPlatform_P6_Test` only), JWT auth, and existing Vercel static frontend pipeline.
2. **No Harness Installation or Agent/RL Runtime:** Do not run `scripts/install.sh` (also documented upstream as Unix/WSL-only), do not bundle `harness/cli/ga.mjs`, and do not introduce `harness/agent-api/` or RL training loops into V1.
3. **No Asset Copying:** Do not copy `Knight.glb`, `Skeleton_Warrior.glb`, style packs, fonts, or sprites from `Game-Anything`; keep LexRaid's Asset Provenance Policy (`docs/audits/LEXRAID_V1_ASSET_PROVENANCE_AUDIT.md`) intact.
4. **Scope Discipline:** Only **Tier 1** items inside the already-approved LexRaid V1 vertical slice are eligible for immediate implementation. All **Tier 2** items (new UI settings panels, key remapping, audio mixer, new gameplay systems, human blind-playtest panels, 30-minute soak runners) remain proposals pending explicit Product Owner approval.

---

## Tier 1 Approved V1 Refinements — Implementation & Verification Record

Following completion of the research and proposal docs above, **10 frontend files** strictly within approved V1 scope (`theme-system.js`, `battle-scene.js`, `raid-phaser-embed.js`, `minigame.html`, `minigame.js`, `volcard.js`, `minigame.css`, `christmas-festival.css`, `games-lite.css`, `volcard.css`) received Tier 1 refinements (zero backend/SQL/dependency/deployment changes):

| Verification Gate | Result | Scope / Target |
| --- | --- | --- |
| JavaScript Syntax (`node --check`) | **22 / 22 PASS** | All non-vendor scripts under `FrontEnd/assets/js/` |
| Python Security & Importer Tests + Secret Scan | **19 / 19 PASS**, `exit_code=0` (0 new findings) | `src/main/resources/tools/` + working tree |
| HTML Accessibility Attribute Check | **6 / 6 PASS** | `#raidStatus`, `#raidPhaserMount`, HP/Shield/Rage progressbars, `#playerDangerBadge`, mode `aria-pressed` |
| Maven Unit + Live SQL Server IT (`RUN_P61_SQL_IT=true`) | **97 / 97 PASS** (0 failures, 0 errors, 0 skipped, `35.865s`) | Verified `SELECT DB_NAME() = GamifiedLearningPlatform_P6_Test` (production untouched) |
| Live Browser QA & Visual Review (`http://localhost:8086`) | **PASS** (0 console errors, 0 post-auth HTTP errors) | Auth, LexRaid normal & `?reducedMotion=1` toggle, arrow-key board traversal, `#finishBattleBtn` 2-step confirm, Volcard SQL Recall `1–4` / `Esc` focus return, and 6-viewport zero-overflow sweep (`360×800`, `390×844`, `844×390` landscape, `768×1024`, `1440×900`) |

> **Visual QA Value Demonstrated:** First-pass live visual review immediately caught 3 frontend defects before sign-off (`?reducedMotion=1` pinning `#raidMotionBtn`, invalid `bi-sparkles` icon glyph in Bootstrap Icons 1.11.3, and `display: flex` overriding `[hidden]` on `#playerDangerBadge` / `#bossMechanicBanner`). All 3 were fixed and re-verified clean on a second browser pass + visual screenshot inspection.
> **Limitation Noted Honestly:** Because the built-in browser sandbox blocks `page.evaluate`, `window.__LEX_RAID_SCENE_STATE__()` JS properties (`lastShakeTriggered`, `lastImpactTier`) were verified by code inspection + live visual/DOM behavior rather than direct JS evaluation inside the browser harness.
