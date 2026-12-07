# Accessibility Audit Evidence (`axe/`)

- **Tool Availability Status:** `@axe-core/playwright` / `axe-cli` are **not installed** in this workspace.
- **Replacement Methodology Executed:**
  1. Chrome DevTools Protocol `Accessibility.getFullAXTree` across all 9 application pages.
  2. In-browser WCAG 2.1 AA DOM checks (`AXE_DOM_AUDIT_FN` inside `audit_suite_part1.mjs`): `html[lang]`, duplicate `[id]`, heading order/skips (`h1`..`h6`), unnamed buttons/links, unlabeled form inputs, missing `img[alt]`, `prefers-reduced-motion: reduce` stylesheet evaluation (`Emulation.setEmulatedMedia`), plus live keyboard `Tab` / `Arrow` / `Escape` walkthroughs.
  3. Existing static/Chromium WCAG contrast runner (`src/main/resources/tools/audit_contrast_chromium.js`: 34 views) **PLUS** manual visual inspection revealing the `:hover` contrast failure on `#volcardRecallBtn` (`white #ffffff` over hover yellow background).
- **Limitations:** Full automated rule coverage of `@axe-core/playwright` (~90 rules including ARIA landmark nuance and complex SVG/canvas semantics) requires installing `@axe-core/playwright` and running a dedicated axe scan plus screen-reader manual testing (NVDA/JAWS).
- **Raw Data:** `a11y_audit.json`.
