# P5 GAMEPLAY REGRESSION REPORT

Verified authenticated end-to-end against `http://127.0.0.1:18090` (`GamifiedLearningPlatform_P6_Test`, user `user_id=141` / `p5santa_912918`):
- **Registration & Nav Chip**: Registered via `/app/auth` UI form; JWT issued and active across routes.
- **Seasonal Mode Preservation**: Toggled `Christmas` -> `Classic` on Home, persisted `glp.season = 'off'` across reload, verified `Classic` + `#seasonalToggleBtn` active on `/app/minigame?qa=1`, toggled back to `Christmas` (`on`).
- **Volcard (`/app/volcard`)**: Loaded topic sets, flipped flashcard (`#flipBtn` -> `is-flipped=true`, word displayed), `.christmas-stage-ribbon` rendered cleanly.
- **Quiz (`/app/quiz`)**: Completed 5/5 SQL Quiz questions -> RPG Toast displayed `Hoàn thành Quiz · Đã lưu SQL | +15 XP · +6 Xu · Tổng: 15 XP`, reflected in Account Hall (`15 XP`, `6 Xu`).
- **Lex Raid Combat (`/app/minigame?qa=1`)**:
  - Phaser canvas active (`hasPhaserCanvas=true`), corner festive trees/lanterns non-blocking, `#guessCoreBtn` bottom `734px` (`<= 768px`).
  - Submitted valid board word `JEERS` -> score `40`, cast `knight_slash`, clicked `#finishBattleBtn` -> RPG Toast `Lex Raid · Đã lưu SQL | +5 XP · +2 Xu · Tổng: 20 XP`.
  - Clicked `#finishReplayBtn` -> clean replay (`turnText=1/5`, `tileCount=24`, overlay closed, canvas active); navigated back to `/app/home` with `0` console errors and `0` page exceptions.
- **SQL Verification (`GamifiedLearningPlatform_P6_Test`)**: `reward_transactions` recorded `QUIZ_COMPLETE (+15/+6)` and `LEX_RAID_FINISH (+5/+2)`; `users.xp_total=20`, `coins=8`; original DB `GamifiedLearningPlatform` untouched (`orig_active_stages=20`).
