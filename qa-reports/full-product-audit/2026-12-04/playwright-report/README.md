# Browser Automation Report Notes (`playwright-report/`)

- **Tool Availability Status:** `@playwright/test` and `playwright` npm/Python packages are **not installed** in this offline/unapproved workspace (`package.json` does not exist; Python `playwright` and `selenium` are absent).
- **Approved Replacement Used:** Native **Chrome DevTools Protocol (`--remote-debugging-pipe`)** controller (`../cdp_lib.mjs`) driving installed **Google Chrome 158.0.8127.89** (`audit_suite_part1.mjs`, `audit_suite_part2.mjs`, `audit_followup_verify.mjs`) + **Microsoft Edge 158.0.4370.45** compatibility spot-check.
- **Included Files:**
  - `index.html` — consolidated visual report of all `141` checks (`108` PASS, `29` raw FAIL incl. test-script artifacts explained in `FULL_AUDIT_REPORT.md`, `4` BLOCKED).
  - `part1_results.json` — `96` browser checks (routes, A11y, themes, 8-viewport responsive matrix, keyboard modals, Chrome Traces).
  - `part2_results.json` — `24` E2E journey, error injection, security & Edge checks.
  - `followup_verify.json` — `8` targeted empirical re-verifications (query param drops, `SEC-001`, `SEC-005`, `BANNED` user, `SEC-403`, Home modal ESC, Chapter Map text, Volcard hover button contrast & Recall SQL toast, direct Lex Raid stage/core gameplay).
- **Blocked Browsers:** Firefox 153 (`playwright` / GeckoDriver not installed) and WebKit (Windows environment + no Playwright).
