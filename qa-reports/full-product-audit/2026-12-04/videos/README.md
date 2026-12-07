# Video Recording Note (`videos/`)

- **Tool Availability Status:** Automated `.webm`/`.mp4` browser video recording via Playwright (`recordVideo`) is **BLOCKED / NOT AVAILABLE** because `@playwright/test` / `playwright` is not installed and unapproved dependencies cannot be installed during a read-only audit.
- **Alternative Visual & Frame Evidence Captured:**
  - `../screenshots/` contains **55 PNG screenshots** across desktop (`1366x860`), mobile (`390x844`, `320x568`), Daylight/Moonlight themes, modals, error states, and mid-animation capture (`volcard_flip_midframe.png` + `volcard_back_1366.png`).
  - `../traces/` contains **Chrome DevTools Performance Traces** (`home_load.json`, `minigame_load.json`) inspectable in Chrome DevTools Performance panel (`chrome://tracing` / Performance -> Load profile).
