# P5 RESPONSIVE REPORT (10 VIEWPORTS x 5 CORE PAGES)

- **Tested Viewports**: `320x568`, `360x800`, `375x812`, `390x844`, `430x932`, `768x1024`, `1024x768`, `1280x720`, `1366x768`, `1920x1080`.
- **Pages per Viewport**: `/app/home`, `/app/minigame?qa=1`, `/app/volcard`, `/app/account`, `/app/quiz` (`50` viewport-route combinations total).
- **Results (`p5_browser_report.json`)**:
  - Horizontal overflow (`scrollWidth - innerWidth <= 0`): `50/50 PASS` (`0` on mobile `320–768px` and `1920x1080 minigame`; `-15px` scrollbar offset on desktop panes).
  - Clipped interactive elements (`left < -2` or `right > vw + 2`): `0` across all `50/50` checks.
  - Desktop navbar wrapping (`> 980px`, `.nav-link-soft` height `> 54px`): `navWrapped = false` across all desktop viewports including `1024x768`.
  - Laptop Fold (`1366x768`): `#guessCoreBtn` bottom measured at `734px` (`<= 768px` above the fold).
