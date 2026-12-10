# §5–§7 — QA Checklist, Dependencies & Compatibility Risks, and License / Attribution Considerations

---

## 5. Executable QA Checklist for Each Selected Practice

Use this checklist for every LexRaid V1 / post-V1 milestone touching gameplay, Phaser visuals, controls, or learning flows. Every check must be verified against the **actual running build** (`GamifiedLearningPlatform_P6_Test` only; production `GamifiedLearningPlatform` strictly forbidden).

### 5.1 Boss Encounter (`BOSS_COMPILER_WARDEN` — *Rote Carapace*) & Morphology Feedback

| ID | Check | How to Verify | Pass Criterion |
| --- | --- | --- | --- |
| **QA-BOSS-01** | Carapace `ARMORED` initial state | Enter Stage 2 Practice (`?stageId=2&mode=practice`), advance or test Wave 5 Boss (`BOSS_COMPILER_WARDEN`). | Server returns `bossMechanicCode="ROTE_CARAPACE"`, `bossMechanicState="ARMORED"`; `#bossMechanicBanner` visibly renders amber shield badge + rule hint; Phaser draws procedural amber carapace ring around Boss. |
| **QA-BOSS-02** | Short non-derived word resisted | Submit valid 3–4 letter uninflected word (e.g., `TIME`) while `ARMORED`. | Server returns `bossMechanicEvent="CARAPACE_RESISTED"` (-40% DMG); `#wordFeedbackToast` shows resist badge; Phaser plays deflected spark (`lastImpactTier="RESISTED"`), **zero** screen shake, `-XX KHÁNG` floating label. |
| **QA-BOSS-03** | Verified morphological derivation shatters Carapace | Submit verified derived word (e.g., `COMPILES`, `DEPLOYING`, `COMPILATION`) while `ARMORED`. | Server returns `morphologyVerified=true`, `bossMechanicEvent="CARAPACE_SHATTERED"`, `bossMechanicState="SHATTERED"`; Phaser plays cyan shatter ring + 70 ms presentation hit-stop (normal motion) + `PHÁ GIÁP! -XX` pop; `#bossMechanicBanner` switches to `GIÁP VỠ (+35% DMG)`. |
| **QA-BOSS-04** | Exposed follow-up hit | Submit another valid word while `SHATTERED`. | Server returns `bossMechanicEvent="CARAPACE_EXPOSED_HIT"` (+35% DMG); Phaser plays exposed cyan/gold hit pulse (`lastImpactTier="MEDIUM"`). |
| **QA-BOSS-05** | False-positive morphology rejected | Run Maven `LexRaidV1FeaturesTest` (`ONLY`, `EARLY`, `WICKED`, `MORNING`, `QWERTYED`). | `0` false morphology triggers; `QWERTYED` rejected; real derivations (`DEPLOYING`, `COMPILED`, `COMPILATION`, `QUICKLY`) verified cleanly. |

### 5.2 Learning Integration (`Vocabulary → Quiz → Mastery → Recall`)

| ID | Check | How to Verify | Pass Criterion |
| --- | --- | --- | --- |
| **QA-LRN-01** | Quiz answer syncs SQL Mastery | Sign in against `GamifiedLearningPlatform_P6_Test`, answer Quiz questions on `/app/quiz`. | Backend persists SM-2 state via `MasteryServiceImpl.recordQuizAnswerOutcome()`; UI displays `.quiz-mastery-sync` status strip (`role="status"`) and end-of-quiz Mastery chips + `Ôn Recall Ngay` link when due. |
| **QA-LRN-02** | Volcard Recall answer masking | Start SQL Recall on `/app/volcard`. | Flashcard text masked (`🔒 Đang kiểm tra ghi nhớ...`), TTS & Flip disabled, focus moves into `#volcardRecallBox`. |
| **QA-LRN-03** | Volcard Recall keyboard parity | Press `1`–`4`, `ArrowLeft`/`ArrowRight`, and `Esc` during active SQL Recall. | `1`–`4` picks corresponding Recall option; `ArrowLeft`/`ArrowRight` do NOT change cards mid-Recall; `Esc` cancels Recall and restores focus to `#volcardRecallBtn`. |
| **QA-LRN-04** | Server authority & idempotency | Run `mvn.cmd -o test` with `RUN_P61_SQL_IT=true` against `GamifiedLearningPlatform_P6_Test`. | `97/97` tests pass (`0` failures, `0` errors, `0` skipped), confirming DB constraints (`UQ_quiz_attempts_game_session_id_question_id`, `UQ_skill_cast_session_action`, `UQ_core_word_guess_session_action`). |

### 5.3 Camera Feel, Purposeful Animations & Photosensitivity

| ID | Check | How to Verify | Pass Criterion |
| --- | --- | --- | --- |
| **QA-ANIM-01** | No full-screen flash (WCAG 2.3.1) | Trigger rapid attacks and multi-hit skills in Phaser. | Impact flash is localized around the target actor (`< 11%` viewport area, fade ≥ 120 ms), never a full-canvas strobe; ≤ 3 flashes per second. |
| **QA-ANIM-02** | Input never blocked by animation (`U19`) | Submit an action or click a legal board tile / button while a Phaser tween is still settling. | `BattleScene.settleActiveActionImmediately()` cleanly settles prior animation; next input responds within ≤ 100 ms with zero stuck sprites or leaked `tempObjects` (`activeTempObjects === 0` at idle in `__LEX_RAID_SCENE_STATE__()`). |
| **QA-ANIM-03** | Boss counterattack damage readability | End turn (`#passTurnBtn`) or trigger Boss counterattack. | Boss lunges, Hero shows guard/hit tint, and floating `-XX HP` damage text renders clearly above Hero. |
| **QA-ANIM-04** | Audio reuse & persistence | Toggle `#raidSoundBtn`, reload `/app/minigame`, click Attack. | Mute/unmute preference persists in `localStorage('glp.raidSound')`; `aria-pressed` updates accurately; no `Audio` leak or unhandled autoplay rejection. |

### 5.4 Reduced Motion (`U10` & `ga-accessibility`)

| ID | Check | How to Verify | Pass Criterion |
| --- | --- | --- | --- |
| **QA-RM-01** | Reduced-motion activation paths | Test via (a) OS `prefers-reduced-motion: reduce`, (b) `#raidMotionBtn` in-game toggle (persisted across reload), and (c) `?reducedMotion=1` URL param. | `document.documentElement.dataset.motion === 'reduced'` and `window.__LEX_RAID_SCENE_STATE__().reducedMotion === true`. |
| **QA-RM-02** | Zero camera shake under reduced motion | Trigger routine hit, `CARAPACE_SHATTERED`, Boss counterattack (`playBossTurnSequence`), and Boss death (`playBossDeathSequence`) with reduced motion ON. | `lastShakeTriggered === false` on all 4 events; Phaser snowfall stops; CSS animations/transitions disabled via `:root[data-motion="reduced"]`. |
| **QA-RM-03** | Static reduced-motion cue preserved | Observe Boss & Hero during hit/shatter with reduced motion ON. | Static target outline/tint + instant readable damage / `PHÁ GIÁP!` / `KHÁNG` floating label still appear; identical gameplay outcomes and HP/Shield/Wave numbers as normal mode. |

### 5.5 Responsive Viewports, Touch & Keyboard Consistency (`U5`, `U7`, `U8`, `U15`, `U16`)

| ID | Check | How to Verify | Pass Criterion |
| --- | --- | --- | --- |
| **QA-RESP-01** | 5-viewport + phone landscape check | Load `/app/home`, `/app/minigame`, `/app/volcard`, `/app/quiz`, `/app/account` at `360×800`, `390×844`, `844×390` (landscape), `768×1024`, `1024×768`, `1440×900`. | `document.documentElement.scrollWidth <= window.innerWidth` on every viewport; arena, attack dock, board, and finish modal buttons stay reachable and unclipped. |
| **QA-INP-01** | Touch target floor | Inspect bounding rects of primary actions and board/toolbar buttons at `390×844` and `768×1024`. | Primary actions (`#submitWordBtn`, `#clearPathBtn`, `#guessCoreBtn`, `.hint-toolbar button`, Quiz choices, Volcard actions) meet `≥ 42–44 CSS px` height and have no accidental tap overlap. |
| **QA-INP-02** | Pointer cancellation (`U16`) | Press pointer down on a `.board-tile` or `#submitWordBtn`, drag pointer outside element, release. | Zero tile selection or attack submission committed (native `click` semantics preserved). |
| **QA-INP-03** | Keyboard board navigation & blur reset | Focus a tile inside `#boardGrid`, use `ArrowUp`/`ArrowDown`/`ArrowLeft`/`ArrowRight`, `Enter`/`Space`, `A–Z`, `Backspace`, `Esc`; also trigger `window.blur`. | Focus moves cleanly across the 5×7 grid; `aria-pressed` & `aria-label` reflect selection order; `blur`/`pointercancel` clears transient drag/confirm state. |
| **QA-INP-04** | Fatal forfeit confirmation (`U5`) | Click `#finishBattleBtn` ("Kết Thúc") once during active battle, then wait 4 s or press `Esc`, then click twice within 4 s. | First click enters confirm state (`"Xác nhận thoát?"`) without ending the raid; `Esc`/timeout cancels safely; second click confirms forfeit. |

### 5.6 Accessibility & Visual Review Rubric

| ID | Check | How to Verify | Pass Criterion |
| --- | --- | --- | --- |
| **QA-A11Y-01** | Live regions & progressbars | Inspect DOM attributes on `/app/minigame`. | `#raidStatus` has `role="status" aria-live="polite"`; `#bossMechanicBanner` and `#wordFeedbackToast` have `aria-live="polite"`; `#raidPhaserMount` has `aria-hidden="true"`; HP/Shield/Rage bars expose `role="progressbar"` + `aria-valuenow` / `aria-valuemax`. |
| **QA-A11Y-02** | Non-color low-HP / low-turn warning (`U9`, `U13`) | Reduce Player HP ≤ 30% or Campaign remaining turns ≤ 2. | `#playerDangerBadge` becomes visible with warning icon + explicit text (`HP Thấp` / `Sắp hết lượt`), not color alone. |
| **QA-A11Y-03** | Modal focus trap & return | Open/close `#bossInfoModal` and `#finishOverlay` using keyboard `Tab` / `Shift+Tab` / `Esc`. | Focus moves into dialog on open, cycles inside dialog on `Tab`, closes `bossInfoModal` on `Esc`, and restores focus to trigger. |
| **QA-VIS-01** | Screenshot-first review & 4-Grade Floor | Capture and visually inspect: Opening (desktop + phone), Mid-play decisive moment (Carapace/Morphology), Reduced-motion frame, and Result overlay; grade `Stability`, `Playability`, `Visuals`, `Interaction Feedback` (`D`–`S`). | Zero visual clipping, text overlap, or console/HTTP errors; every dimension ≥ **B** before PO handover (lowest grade caps readiness). |

---

## 6. Dependencies and Compatibility Risks

| Risk | Severity | Technical Detail | Mitigation |
| --- | --- | --- | --- |
| **1. Phaser Version Mismatch (3.90 vs. 4.2.1)** | Medium | `HKUDS/Game-Anything` bundles **Phaser 4.2.1** (`THIRD_PARTY_NOTICES.md` L56), whereas LexRaid vendors **Phaser 3.90** (`assets/vendor/phaser.min.js`). Phaser 4 scene/camera/tween internals differ from Phaser 3. | Never copy Phaser code snippets verbatim from `Game-Anything`. Implement all hit-stop, localized impact rings, and reduced-motion guards natively using verified Phaser 3.90 APIs (`this.add.circle`, `this.tweens.add`, `sprite.anims.pause()/resume()`). |
| **2. Authority Drift Risk (Client vs. Server)** | High | `Game-Anything` assumes client-side deterministic JS rules (`rules.js`, `G.snapshot()`). Naive adoption could tempt adding client-side combat rules or bypassing Spring Boot. | Enforce strict separation: Phaser & `minigame.js` only **visualize** fields returned by Spring Boot (`damageDealt`, `morphologyVerified`, `bossMechanicEvent`, `bossDamageToPlayer`). Preview mode remains clearly labeled offline demo. |
| **3. Windows Native Incompatibility of Upstream Harness** | Medium | `harness/README.md` L18–23 explicitly warns: *"The workspace installer and host-session scripts use Unix shell commands and symlinks. Native Windows installation is unverified."* LexRaid runs on Windows + PowerShell 5.1 + local SQL Server `DESKTOP-4CHONB3\SQL2022`. | Do not install the upstream harness. Use native LexRaid tooling (Maven Surefire + JUnit 5 + SQL Server IT + `node --check` + browser QA verifier). |
| **4. Hit-Stop Timer & Concurrency Safety** | Medium | Pausing sprite animations during 50–70 ms hit-stop could freeze a sprite permanently if a new action arrives mid-stop (`settleActiveActionImmediately()`) or tab loses visibility (`visibilitychange`). | Register every hit-stop resume timer through `this.addSafeTimer(...)` and explicitly call `hero.anims.resume()` / `boss.anims.resume()` inside `settleActiveActionImmediately()` and `cleanupScene()`. |
| **5. Reduced-Motion Selector Divergence** | Low–Med | Relying solely on `@media (prefers-reduced-motion: reduce)` prevents in-game toggles and browser-sandbox QA verification (where `page.emulateMedia` is unavailable). | Synchronize OS preference + `localStorage('glp.reducedMotion')` + `?reducedMotion=1` into `document.documentElement.dataset.motion = 'reduced' | 'full'`, and mirror CSS rules with `:root[data-motion="reduced"]`. |
| **6. Mobile Touch Target Expansion vs. Layout Density** | Low–Med | Enforcing 44×44 px targets on 360 px mobile screens can push the 5×7 board or `.hint-toolbar` off-screen if applied blindly to every minor chip. | Apply `min-height: 44px` to primary action controls and wrap `.hint-toolbar` cleanly on coarse-pointer / narrow screens; keep board tile sizing responsive (`clamp(...)`) and re-verify `scrollWidth <= innerWidth` across all 6 viewports (incl. `844×390`). |
| **7. Zero New Dependencies / Zero Deployment Pipeline Changes** | Low (Constraint) | Adding npm packages, Playwright to `pom.xml`, or changing `vercel.json` is out of scope. | All Tier 1 refinements use pure browser Web APIs, CSS custom properties/attributes, and existing vendored Phaser 3.90. |

---

## 7. License and Attribution Considerations

### 7.1 Upstream Repository License (Verified Directly)

- **Repository:** `https://github.com/HKUDS/Game-Anything`
- **Verified Commit:** `5d6e8175a52d362412e04a9d22542be14d0c2b07`
- **License File (`LICENSE`):** **MIT License** — `Copyright (c) 2026 Game-Anything contributors`
- **Permitted under MIT:** Use, copy, modify, merge, publish, distribute, sublicense, and/or sell, subject to preserving the copyright notice and MIT permission notice in any copied or substantial portions of the Software.

### 7.2 Upstream Third-Party Components (`THIRD_PARTY_NOTICES.md`)

Inspection of `THIRD_PARTY_NOTICES.md` (133 KB in upstream commit `5d6e8175a5`) confirms that `Game-Anything` bundles multiple third-party libraries and media assets under their own separate licenses (e.g., `three.js r187` MIT, `Phaser 4.2.1` MIT, `EventEmitter3` MIT, `Earcut` ISC, plus individual CC0 / open-licensed fonts, sprites, and 3D `.glb` rigs under `harness/skills/ga-animation/kit/families/` and `harness/kits/style-packs/`). Upstream's own `working-rules.md` (#5) requires carrying upstream license texts whenever any component or asset is copied.

### 7.3 LexRaid Legal & Attribution Posture

1. **Zero Upstream Code or Assets Copied:** LexRaid adopts **design methodology, UX/accessibility criteria (grounded in public W3C WCAG 2.2), and QA verification concepts only**. No source files, kit scripts (`feel.js`, `motion.js`, `tutorial.mjs`), CLI modules, fonts, sprites, or `.glb` models from `HKUDS/Game-Anything` are copied into LexRaid.
2. **Attribution Best Practice (Recommended):** Even though adopting design principles and public WCAG 2.2 standards does not trigger MIT source-redistribution obligations, we explicitly credit `HKUDS/Game-Anything` (MIT License, commit `5d6e8175a52d362412e04a9d22542be14d0c2b07`) in this `P10_Game_Anything_Adoption/` research package as a design and QA reference.
3. **If Any Code Is Ever Copied in Future Phases (Post-V1):** Any future decision to reuse actual code from `HKUDS/Game-Anything` would require (a) explicit Product Owner approval, (b) preserving the MIT copyright & permission notice in LexRaid's `THIRD_PARTY_NOTICES.md`, and (c) auditing every transitive asset/dependency notice individually before inclusion.
4. **Separate Existing LexRaid Asset Audit Still Governs Media:** This addendum does **not** alter the findings in `docs/audits/LEXRAID_V1_ASSET_PROVENANCE_AUDIT.md` (where `Tiny Swords`, `Kibyra`, and `Burcu Sak` still require replacement or proof of redistribution rights prior to public/commercial release).
