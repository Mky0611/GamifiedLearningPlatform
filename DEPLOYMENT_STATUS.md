# LEX RAID — OFFICIAL DEPLOYMENT STATUS

| Field | Verified Value |
|---|---|
| **Official Canonical Production URL** | `https://gamified-learning-platform-sandy.vercel.app/` |
| **Vercel Project** | `mky0624/gamified-learning-platform` (`prj_wQvdlNqINg7kBqQpaecFBx9UIeTf`, Team `team_8S8EEO5JhdkP28t0wjVGYkL3`) |
| **Latest Production Deployment ID** | `dpl_35JiU7SNofyFE117h1A9Rc2HtL2h` (`READY`, `target: production`) |
| **Immutable Deployment URL** | `https://gamified-learning-platform-aozbohw95-mky0624.vercel.app` |
| **Supersedes Previous Production** | `dpl_4e6DrfBhgkU6in16sJMNgo9emKrz` |
| **Git Repository & Branch** | `https://github.com/Mky0611/GamifiedLearningPlatform.git` · `feature/p4b3-rpg-combat-learning` |
| **P4 Finalization Commit SHA** | `0cf8e510d430fafaa3784bc7428f68df695a2030` |
| **P5 Feature Commit SHA** | `c3cb4a433f3f3f9391edc9aa2c299f79359d3001` |
| **Deploy Mode / Runtime** | Vercel Static Edge (`Other` preset, `Root Directory: .`, `vercel.json` rewrites, `.vercelignore` excludes backend/DB/QA reports) |
| **Build Metadata (`build-info.json`)** | `release: "P5 — Christmas Pixel Festival"`, `mode: "vercel-production-static"`, `builtAt: "2026-12-05T21:10:00+07:00"` |
| **Verification Timestamp** | `2026-12-05T21:24+07:00` (`LIVE_PRODUCTION_ALL_GREEN`) |

## Live Production Verification Summary
- **HTTP Endpoints**: `200 OK` across `/`, `/app/{home,auth,account,volcard,quiz,minigame,memory,speed-math,code-puzzle,typography}`, `/robots.txt`, `/sitemap.xml`, `/ui/assets/data/build-info.json`, and `404` on nonexistent routes.
- **Chrome & Edge Browser Checks**: `11/11` Chrome routes + `3/3` Edge core routes + mobile `390x844` / `320x568` verified with `0` failed static assets, `0` uncaught exceptions, `0` non-API console errors, active snowfall `#christmasSnowCanvas`, hydrated SVG sprites, seasonal toggle (`christmas` <-> `classic`) persistence, and interactive Phaser 3 combat board.
- **Backend & Database Scope**: Spring Boot `4.2.0` + SQL Server (`GamifiedLearningPlatform_P6_Test`, `54/54` tests + `P5_BROWSER_ALL_GREEN`) remain local-only and are NOT deployed to Vercel; public Production runs in honest `DEMO_STATIC` fallback mode when `/api/**` returns `404`. Original database `GamifiedLearningPlatform` (`orig_active_stages = 20`) was never modified.
