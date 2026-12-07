# P5 VERCEL DEPLOYMENT REPORT (LIVE PRODUCTION VERIFIED)

- **Vercel Project**: `mky0624/gamified-learning-platform` (`prj_wQvdlNqINg7kBqQpaecFBx9UIeTf`, Team `team_8S8EEO5JhdkP28t0wjVGYkL3`)
- **Single Canonical Production URL**: `https://gamified-learning-platform-sandy.vercel.app/`
- **New Production Deployment**: `dpl_35JiU7SNofyFE117h1A9Rc2HtL2h` (`https://gamified-learning-platform-aozbohw95-mky0624.vercel.app`, `readyState: READY`, `target: production`)
- **Previous Production Replaced**: `dpl_4e6DrfBhgkU6in16sJMNgo9emKrz`
- **Git Commits**: P4 `0cf8e510d430fafaa3784bc7428f68df695a2030` -> P5 `c3cb4a433f3f3f9391edc9aa2c299f79359d3001` (`origin/feature/p4b3-rpg-combat-learning`)
- **Live Verification (`verify_live_prod.mjs`, `LIVE_PRODUCTION_ALL_GREEN`)**:
  - `15/15` HTTP endpoints valid (`200` across `/` + 10 `/app/**` routes + `robots.txt` + `sitemap.xml` + `build-info.json`; `404` on unknown path).
  - Chrome (`11/11` routes @ `1366x768`, mobile `390x844` & `320x568`) + Microsoft Edge (`3/3` core routes) PASS: `failedStaticAssets = []`, `nonApiConsoleErrorCount = 0`, `pageExceptions = 0`, active snowfall + fairy lights + Phaser canvas + word tap (`currentWordAfterTap = "R"`) + seasonal toggle persistence.
  - Expected Preview Fallback Mode: public site detects `/api/**` `404` gracefully without breaking UI; Spring Boot & SQL Server remain local/self-hosted and are not deployed to Vercel.
