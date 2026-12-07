# P5 PERFORMANCE REPORT

- **CLS & Long Tasks (`p5_browser_report.json`, 1366x768)**:
  - `home`: `LCP=496ms`, `CLS=0.0098`, `longTasks=0`, `heapMB=1.49`
  - `minigame`: `LCP=100ms`, `CLS=0.0402`, `longTasks=2` (Phaser init), `heapMB=31.45` (trace saved to `traces/after_p5_minigame_load.json`)
  - `volcard`: `LCP=276ms`, `CLS=0.0458`, `longTasks=0`, `heapMB=1.24`
  - `quiz`: `LCP=300ms`, `CLS=0.0090`, `longTasks=0`, `heapMB=1.17`
  - `account`: `LCP=304ms`, `CLS=0.0450`, `longTasks=1`, `heapMB=1.46`
  - `auth`, `memory`, `speed-math`, `code-puzzle`, `typography`, `404`: `CLS` between `0.0015` and `0.0225`, `heapMB <= 1.58`.
- **Render Optimization**: Half-resolution `#christmasSnowCanvas` (`scale=2`), adaptive flake budgets (`18` `<680px`/low-core, `30` `<1024px`, `44` desktop), `~30 FPS` RAF throttle (`33ms` step), automatic pause on `document.hidden` / `classic` season / `reducedMotion`, and zero external heavy image downloads for P5 decorations (inline SVGs + Canvas + CSS gradients).
