# Performance Audit Evidence (`lighthouse/`)

- **Tool Availability Status:** `lighthouse` CLI is **not installed** globally or locally in this workspace.
- **Replacement Methodology Executed:**
  - Headless **Google Chrome 158.0.8127.89** (`1366x860` desktop, loopback HTTP `127.0.0.1:18090`, no synthetic CPU/network throttling — explicitly noted so measurements are **NOT comparable to mobile 4G Lighthouse scores**).
  - Captured per-page via Chrome DevTools Protocol (`Performance.getMetrics`) and browser `PerformanceObserver` (`performance_metrics.json`):
    - Navigation timing (`ttfbMs`, `domInteractiveMs`, `loadMs`)
    - Core Web Vitals signals (`lcpMs`, `cls`, `longTaskCount`)
    - Transfer weights & request counts (`totalBytes`, `resourceCount`, `topResources`)
    - JS Heap (`jsHeapUsedMB`), DOM `Nodes`
    - Phaser arena FPS over 1.5s (`60.2 FPS` on `/app/minigame`)
  - Raw Chrome DevTools Performance Traces captured in `../traces/home_load.json` (`19,077` events) and `../traces/minigame_load.json` (`37,286` events).
- **Limitations:** No synthetic Lighthouse 0–100 score on Slow 4G / 4x CPU throttling, Best Practices, or INP interaction stress score across throttled mobile CPUs.
