# LexRaid V1 — Original Boss Prototype Design Specification (Feature C)

**Boss Code:** `BOSS_COMPILER_WARDEN` (existing Stage 2 Boss in `dbo.bosses`: *Compiler Warden* — `Network Citadel`)  
**Mechanic Name:** **Rote Carapace (Giáp Rập Khuôn)**  
**Scope:** Strictly **ONE** authoritative Boss prototype for LexRaid V1 proof of concept.  
**Assets Policy:** Zero new unverified third-party images or audio files. Uses existing verified CC0/CSS/Bootstrap Icons (MIT) + procedural Phaser 3 vector graphics (`Phaser.GameObjects.Graphics`).

---

## 1. Learning Objective

Prevent learners from beating Boss encounters through **rote repetition of trivial 3–4 letter base words** (e.g., `TIME`, `CODE`, `TEST`, `PLAY`). Instead, reward learners for applying **verified English morphology** (`-tion/-sion`, `-ing`, `-ed`, irregular past, `-ly` adverbs, `-ment/-ness/-ful/-less/-able`) OR **Stage Topic vocabulary** (`IELTS Tech Core` in Stage 2) to break the Boss's defense and exploit a tactical vulnerability window.

---

## 2. Single Authoritative Mechanic — *Rote Carapace*

Active strictly when the current wave enemy has `enemyCode == "BOSS_COMPILER_WARDEN"` (Wave 5 of Stage 2 Campaign, deterministic Boss of Stage 2 Practice Mode, or single-wave integration tests targeting `BOSS_COMPILER_WARDEN`).

### State Machine (Persisted in `raid_sessions.boss_statuses_json`)

Persisted via key `"carapace_shattered"` (integer turn counter) using the existing server-authoritative `boss_statuses_json` codec — **zero new database columns required**:

| State | `boss_statuses_json["carapace_shattered"]` | Server Combat Rule | Next Transition |
|---|---|---|---|
| **`ARMORED`** *(initial state on Boss entry)* | Absent or `<= 0` | • **Short rote word** (`len <= 4` AND `!isTopicWord` AND `!morphologyVerified`): **Resisted (`-40%` damage, min `2` DMG)** and Boss reinforces **`+3` Shield** (capped at Boss max shield). Event: `CARAPACE_RESISTED`.<br>• **Longer non-topic base word** (`len >= 5`, `!isTopicWord`, `!morphologyVerified`): **Normal (`100%`) damage**; Carapace stays intact. Event: `CARAPACE_HELD`.<br>• **Counterplay word** (`morphologyVerified == true` OR `isTopicWord == true` OR `coreSolved == true`): **SHATTERS Carapace!** Deals **`+25%` Shatter Bonus Damage**, breaks up to `+6` extra Shield, and sets `carapace_shattered = 2` (ticks to `1` at end of Boss turn so the player gets a full `SHATTERED` window on the next turn). Event: `CARAPACE_SHATTERED`. | Transitions to **`SHATTERED`** on Counterplay hit or correct Core Word guess; otherwise stays **`ARMORED`**. |
| **`SHATTERED`** *(1-turn Exposed window)* | `>= 1` | Boss armor is cracked open: **any valid word or offensive skill deals `+35%` Vulnerability Damage**. Event: `CARAPACE_EXPOSED_HIT`. | At end of the player's turn, `LexRaidCombatEngine.resolveEnemyTurn()` decrements `carapace_shattered` (`1 → 0`, removed from map), automatically reforming **`ARMORED`** for the following turn. |

### Reachability for QA & PO Testing
- **Stage 2 Campaign (`stageId=2`, `CAMPAIGN`):** Wave 5 Boss is `BOSS_COMPILER_WARDEN`.
- **Stage 2 Practice (`stageId=2`, `PRACTICE`):** `startSession()` preserves `stage.getBoss()` when `stage.getBoss().getCode()` is `BOSS_COMPILER_WARDEN` (instead of randomizing away to a legacy boss), ensuring deterministic 1-click Practice access for any account.

---

## 3. API Contract (Additive & Backward-Compatible)

Added as optional nullable fields on `LexRaidSessionDto` and `LexRaidActionResultDto`:

- `bossMechanicCode`: `"ROTE_CARAPACE"` (or `null` for non-prototype enemies).
- `bossMechanicName`: `"Rote Carapace (Giáp Rập Khuôn)"` (or `null`).
- `bossMechanicState`: `"ARMORED"` | `"SHATTERED"` (or `null`).
- `bossMechanicHint`: Concise Vietnamese/English counterplay telegraph (e.g., `"Kháng 40% từ ngắn <=4 chữ · Dùng từ biến thể đã xác minh hoặc từ Chủ đề để PHÁ GIÁP!"` when `ARMORED`; `"GIÁP ĐÃ VỠ! Boss chịu +35% sát thương trong lượt này!"` when `SHATTERED`).
- `bossMechanicEvent` *(on `LexRaidActionResultDto`)*: `"CARAPACE_RESISTED"` | `"CARAPACE_HELD"` | `"CARAPACE_SHATTERED"` | `"CARAPACE_EXPOSED_HIT"` | `null`.

**Frontend Rule:** Frontend reads and displays `bossMechanicState`, `bossMechanicHint`, and `bossMechanicEvent` strictly from the server response. Frontend **never** calculates carapace resistance, shatter damage, or state transitions.

---

## 4. Visual Feedback (Verified / Procedural Only)

- **HUD Banner (`minigame.html` / `minigame.js` / `minigame.css`):** Compact high-contrast Boss Mechanic Pill above/beside the Boss bar showing state icon (`bi-shield-lock-fill` amber/steel for `ARMORED`; `bi-lightning-charge-fill` crimson/cyan for `SHATTERED`) + counterplay hint.
- **Phaser 3 (`battle-scene.js`):** Procedural vector shield ring (`Phaser.GameObjects.Graphics`) drawn around the Boss when `ARMORED`; crisp radial shatter ring animation (`transform`/`alpha` tween, skipped cleanly under `prefers-reduced-motion`) when `bossMechanicEvent == "CARAPACE_SHATTERED"`.

---

## 5. Failure & Edge Cases Covered

1. **Invalid word submitted while `ARMORED`:** Rejected cleanly; `carapace_shattered` is NOT mutated and no extra shield is granted.
2. **Duplicate `actionId` retry on a Shatter strike:** Replayed idempotently from persisted `WordSubmitEvent`; does NOT apply damage, shatter, or enemy turn a second time.
3. **Boss defeated on the Shatter strike:** Session transitions cleanly to `WON` without requiring an enemy turn; `bossMechanicEvent = "CARAPACE_SHATTERED"` is still reported in the victory response.
4. **Other bosses / waves (`BOSS_ARCHIVE_PHANTOM`, Waves 1–4):** All `bossMechanic*` fields remain `null`; zero impact on existing gameplay or legacy tests.
5. **Skill cast while `SHATTERED`:** Offensive skill damage receives the server-side `+35%` Exposed bonus cleanly.
