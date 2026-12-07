import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, sleep } from '../../full-product-audit/2026-12-04/cdp_lib.mjs';

const BASE = process.env.QA_BASE_URL || 'http://127.0.0.1:18090';
const OUT_ROOT = path.resolve('qa-reports/p5-christmas-pixel-festival/2026-12-05');
const STATE_FILE = process.env.QA_STATE_FILE || path.join(process.env.TEMP || 'C:/Windows/Temp', 'glp_p5_qa_state.json');

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERTION_FAILED: ${msg}`);
}

function findAdjacentWordPath(board, isValidFn) {
  if (!Array.isArray(board) || !board.length) return null;
  const rows = board.length;
  const cols = board[0].length;
  const dirs = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
  const candidates = [];
  function dfs(r, c, used, pathCells, word) {
    if (candidates.length >= 25) return;
    if (word.length >= 3 && word.length <= 6 && isValidFn(word)) {
      candidates.push({ word, path: pathCells.map((p) => ({ ...p })) });
    }
    if (word.length >= 5) return;
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      const k = `${nr},${nc}`;
      if (used.has(k)) continue;
      used.add(k);
      pathCells.push({ row: nr, col: nc });
      dfs(nr, nc, used, pathCells, word + String(board[nr][nc] || '').toUpperCase());
      pathCells.pop();
      used.delete(k);
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const used = new Set([`${r},${c}`]);
      dfs(r, c, used, [{ row: r, col: c }], String(board[r][c] || '').toUpperCase());
    }
  }
  candidates.sort((a, b) => b.word.length - a.word.length);
  return candidates[0] || null;
}

const report = {
  baseUrl: BASE,
  timestamp: new Date().toISOString(),
  seasonalChecks: {},
  reducedMotionChecks: {},
  gameplayChecks: {},
  routes: {},
  a11y: {},
  viewports: {},
  edge: {}
};

const chrome = await launchBrowser('chrome');
try {
  // 1. P5 Seasonal Toggle, Reduced Motion, and Gameplay Flow (single authenticated session)
  const page = await chrome.newContext({ outRoot: OUT_ROOT });
  try {
    await page.setViewport(1366, 768, false);
    const suffix = Date.now().toString().slice(-6);
    const hero = {
      username: `p5santa_${suffix}`,
      email: `p5santa_${suffix}@lexraid.local`,
      displayName: 'Hiep Si Giang Sinh P5',
      password: 'P5Santa!Password123'
    };

    // Register via UI
    await page.goto(`${BASE}/app/auth`, 1000);
    await page.screenshot('screenshots/after_p5_auth_1366.png');
    await page.click('#registerTab');
    await sleep(200);
    await page.fill('#registerDisplayName', hero.displayName);
    await page.fill('#registerUsername', hero.username);
    await page.fill('#registerEmail', hero.email);
    await page.fill('#registerPassword', hero.password);
    await page.fill('#registerConfirmPassword', hero.password);
    await page.click('#registerForm button[type="submit"]');
    await page.waitFor(() => Boolean(window.appApi?.getAuth?.()?.accessToken), 9000, 150);
    await sleep(700);
    const authData = await page.eval(() => window.appApi.getAuth());
    assert(authData?.userId && authData?.accessToken, 'Failed to register P5 hero');
    fs.writeFileSync(STATE_FILE, JSON.stringify({ userId: authData.userId, username: hero.username }, null, 2));
    report.gameplayChecks.registered = { userId: authData.userId, username: hero.username };

    // Home: Verify P5 Christmas default + Moonlight + Toggle Classic + Reduced Motion
    await page.goto(`${BASE}/app/home`, 1300);
    const homeXmas = await page.eval(() => ({
      season: document.documentElement.dataset.season,
      theme: document.documentElement.dataset.theme,
      motion: document.documentElement.dataset.motion,
      bannerVisible: Boolean(document.querySelector('.festival-banner') && getComputedStyle(document.querySelector('.festival-banner')).display !== 'none'),
      lightsVisible: Boolean(document.querySelector('.christmas-lights-strip') && getComputedStyle(document.querySelector('.christmas-lights-strip')).display !== 'none'),
      snowCanvasOk: Boolean(document.getElementById('christmasSnowCanvas')),
      snowPlaying: Boolean(window.LexChristmas?.isPlaying?.()),
      flakeCount: window.LexChristmas?.getFlakeCount?.() || 0,
      svgCount: document.querySelectorAll('[data-xmas-svg] svg').length,
      toggleBtnExists: Boolean(document.getElementById('seasonalToggleBtn')),
      togglePressed: document.getElementById('seasonalToggleBtn')?.getAttribute('aria-pressed')
    }));
    assert(homeXmas.season === 'christmas', `Expected christmas season default, got ${homeXmas.season}`);
    assert(homeXmas.bannerVisible && homeXmas.lightsVisible && homeXmas.snowCanvasOk && homeXmas.snowPlaying, `Home Christmas checks failed: ${JSON.stringify(homeXmas)}`);
    assert(homeXmas.svgCount >= 3, `Expected hydrated pixel SVGs on Home, got ${homeXmas.svgCount}`);
    await page.screenshot('screenshots/after_p5_home_1366.png');

    // Toggle Daylight <-> Moonlight in Christmas mode
    await page.click('#themeToggleBtn');
    await sleep(300);
    const themeChanged = await page.eval(() => document.documentElement.dataset.theme);
    await page.screenshot('screenshots/after_p5_home_moonlight_1366.png');
    await page.click('#themeToggleBtn');
    await sleep(250);
    report.seasonalChecks.homeChristmas = { ...homeXmas, toggledTheme: themeChanged };

    // Reduced Motion check on Home
    await page.setReducedMotion(true);
    await sleep(350);
    const reducedHome = await page.eval(() => {
      const bulb = document.querySelector('.christmas-bulb');
      return {
        datasetMotion: document.documentElement.dataset.motion,
        snowPlaying: Boolean(window.LexChristmas?.isPlaying?.()),
        bulbAnimName: bulb ? getComputedStyle(bulb).animationName : null,
        bannerVisible: getComputedStyle(document.querySelector('.festival-banner')).display !== 'none'
      };
    });
    assert(reducedHome.datasetMotion === 'reduced', `Expected dataset.motion=reduced, got ${reducedHome.datasetMotion}`);
    assert(reducedHome.snowPlaying === false, 'Expected snowfall RAF paused under prefers-reduced-motion');
    assert(reducedHome.bulbAnimName === 'none', `Expected bulb animation=none under reduced-motion, got ${reducedHome.bulbAnimName}`);
    assert(reducedHome.bannerVisible === true, 'Festival banner should still be visible under reduced-motion');
    await page.setReducedMotion(false);
    await sleep(300);
    const resumedSnow = await page.eval(() => Boolean(window.LexChristmas?.isPlaying?.()));
    assert(resumedSnow === true, 'Snowfall failed to resume after leaving reduced-motion');
    report.reducedMotionChecks.home = { ...reducedHome, resumedSnow };

    // Seasonal Toggle OFF -> Classic -> Reload -> Cross-page persistence
    await page.click('#seasonalToggleBtn');
    await sleep(300);
    const classicState = await page.eval(() => ({
      season: document.documentElement.dataset.season,
      ls: localStorage.getItem('glp.season'),
      snowPlaying: Boolean(window.LexChristmas?.isPlaying?.()),
      bannerDisplay: getComputedStyle(document.querySelector('.festival-banner')).display,
      lightsDisplay: getComputedStyle(document.querySelector('.christmas-lights-strip')).display,
      pressed: document.getElementById('seasonalToggleBtn')?.getAttribute('aria-pressed')
    }));
    assert(classicState.season === 'classic' && classicState.ls === 'off' && !classicState.snowPlaying, `Classic toggle failed: ${JSON.stringify(classicState)}`);
    assert(classicState.bannerDisplay === 'none' && classicState.lightsDisplay === 'none', 'Christmas decorations did not hide in Classic mode');

    await page.reload(900);
    const classicReload = await page.eval(() => ({
      season: document.documentElement.dataset.season,
      ls: localStorage.getItem('glp.season'),
      bannerDisplay: getComputedStyle(document.querySelector('.festival-banner')).display
    }));
    assert(classicReload.season === 'classic' && classicReload.bannerDisplay === 'none', 'Classic preference did not persist across reload');
    await page.screenshot('screenshots/after_p5_home_classic_1366.png');

    await page.goto(`${BASE}/app/minigame?qa=1`, 1400);
    const minigameClassic = await page.eval(() => ({
      season: document.documentElement.dataset.season,
      hasSeasonalBtn: Boolean(document.getElementById('seasonalToggleBtn')),
      hasThemeBtn: Boolean(document.getElementById('themeToggleBtn'))
    }));
    assert(minigameClassic.season === 'classic' && minigameClassic.hasSeasonalBtn && !minigameClassic.hasThemeBtn,
      `Minigame seasonal/theme toggle rule failed: ${JSON.stringify(minigameClassic)}`);

    // Toggle back ON from Minigame!
    await page.click('#seasonalToggleBtn');
    await sleep(350);
    const restoredOn = await page.eval(() => ({
      season: document.documentElement.dataset.season,
      ls: localStorage.getItem('glp.season'),
      snowPlaying: Boolean(window.LexChristmas?.isPlaying?.())
    }));
    assert(restoredOn.season === 'christmas' && restoredOn.ls === 'on' && restoredOn.snowPlaying, `Re-enable seasonal failed: ${JSON.stringify(restoredOn)}`);
    report.seasonalChecks.togglePersistence = { classicState, classicReload, minigameClassic, restoredOn };

    // Gameplay regressions in Christmas Mode:
    // Volcard
    await page.goto(`${BASE}/app/volcard`, 1300);
    await page.waitFor(() => document.querySelectorAll('#topicList .topic-item').length > 0, 5000, 100);
    await page.screenshot('screenshots/after_p5_volcard_1366.png');
    await page.click('#flipBtn');
    await sleep(300);
    const volcardOk = await page.eval(() => ({
      word: document.getElementById('flashWord')?.innerText?.trim() || '',
      flipped: document.getElementById('flashCard')?.classList?.contains('is-flipped') || false,
      ribbonVisible: getComputedStyle(document.querySelector('.christmas-stage-ribbon')).display !== 'none'
    }));
    assert(volcardOk.word.length > 0 && volcardOk.flipped && volcardOk.ribbonVisible, `Volcard failed: ${JSON.stringify(volcardOk)}`);
    report.gameplayChecks.volcard = volcardOk;

    // Quiz -> 5/5 SQL completion & RPG Toast
    await page.goto(`${BASE}/app/quiz`, 1200);
    await page.screenshot('screenshots/after_p5_quiz_1366.png');
    await page.click('[data-quiz-start]');
    await page.waitFor(() => Boolean(document.querySelector('#quizMount .choice-btn[data-choice="0"]')), 6000, 100);
    for (let qi = 0; qi < 5; qi++) {
      if (qi > 0) {
        await page.waitFor(() => Boolean(document.querySelector('#quizMount .choice-btn[data-choice="0"]')), 4000, 100);
      }
      await page.click('#quizMount .choice-btn[data-choice="0"]');
      await page.click('[data-quiz-confirm]');
      if (qi < 4) {
        await page.waitFor(() => Boolean(document.querySelector('[data-quiz-next]')), 6000, 100);
        await page.click('[data-quiz-next]');
      } else {
        await page.waitFor(() => Boolean(document.querySelector('[data-quiz-restart]')), 6000, 100);
      }
    }
    await sleep(500);
    const quizToast = await page.eval(() => document.querySelector('.rpg-toast')?.innerText?.trim() || '');
    assert(quizToast.length > 0, 'Expected RPG XP Toast on SQL Quiz finish');
    report.gameplayChecks.quiz = { quizToast };

    // Account
    await page.goto(`${BASE}/app/account`, 1200);
    await page.screenshot('screenshots/after_p5_account_1366.png');
    const accOk = await page.eval(() => ({
      xp: document.getElementById('accountXpValue')?.innerText?.trim() || document.body.innerText.match(/\d+\s*XP/)?.[0] || '',
      ribbon: getComputedStyle(document.querySelector('.christmas-stage-ribbon')).display !== 'none'
    }));
    report.gameplayChecks.account = accOk;

    // Lex Raid Combat Gameplay + Phaser Reduced Motion + Finish + Replay
    await page.goto(`${BASE}/app/minigame?qa=1`, 1700);
    await page.screenshot('screenshots/after_p5_minigame_1366.png');
    const mgInit = await page.eval(() => {
      const guessRect = document.getElementById('guessCoreBtn')?.getBoundingClientRect();
      const canvas = document.querySelector('#raidPhaserMount canvas');
      return {
        backendMode: window.__LEX_RAID_TEST_HOOKS__?.isBackendMode?.() || false,
        guessBtnBottom: guessRect ? Math.round(guessRect.bottom) : null,
        hasPhaserCanvas: Boolean(canvas && canvas.width > 0 && canvas.height > 0),
        xmasPhaserVisible: Boolean(window.RaidBattleScene)
      };
    });
    assert(mgInit.backendMode === true, 'Minigame must start in backendMode');
    assert(mgInit.guessBtnBottom !== null && mgInit.guessBtnBottom <= 768, `Guess Core button not above fold on 1366x768 (bottom=${mgInit.guessBtnBottom})`);
    assert(mgInit.hasPhaserCanvas, 'Phaser canvas missing on /app/minigame');

    // Check Reduced Motion inside Minigame too
    await page.setReducedMotion(true);
    await sleep(250);
    const mgReduced = await page.eval(() => ({
      motion: document.documentElement.dataset.motion,
      domSnowPlaying: Boolean(window.LexChristmas?.isPlaying?.())
    }));
    assert(mgReduced.motion === 'reduced' && !mgReduced.domSnowPlaying, 'Minigame reduced motion failed');
    await page.setReducedMotion(false);
    await sleep(250);

    // Submit word + skill cast + finish + replay
    const bestPath = await page.eval((fnSrc) => {
      const fn = eval(`(${fnSrc})`);
      const hooks = window.__LEX_RAID_TEST_HOOKS__;
      return fn(hooks.getBoard(), (w) => hooks.isValidWord(w));
    }, findAdjacentWordPath.toString());
    assert(bestPath && bestPath.path.length >= 3, 'No 3+ letter word found on Stage 1 board');
    for (const cell of bestPath.path) {
      await page.click(`#boardGrid .board-tile[data-row="${cell.row}"][data-col="${cell.col}"]`);
      await sleep(50);
    }
    await page.click('#submitWordBtn');
    await page.waitFor(() => !window.__LEX_RAID_TEST_HOOKS__.isSubmitting(), 6000, 100);
    await sleep(500);
    const afterWordScore = await page.eval(() => window.__LEX_RAID_TEST_HOOKS__.getScore());
    assert(afterWordScore > 0, `Word submit '${bestPath.word}' scored 0`);

    await page.waitFor(() => !window.__LEX_RAID_TEST_HOOKS__.isAnimationBusy(), 6000, 150);
    const readySkillId = await page.eval(() => document.querySelector('#knightSkillBar [data-skill-id]:not([disabled])')?.dataset?.skillId || null);
    let skillCast = null;
    if (readySkillId) {
      await page.click(`#knightSkillBar [data-skill-id="${readySkillId}"]`);
      await sleep(900);
      skillCast = readySkillId;
    }

    await page.click('#finishBattleBtn');
    await page.waitFor(() => window.__LEX_RAID_TEST_HOOKS__.isFinished(), 6000, 100);
    await sleep(600);
    const finishToast = await page.eval(() => Array.from(document.querySelectorAll('.rpg-toast')).map((t) => t.innerText.trim()));
    assert(finishToast.length > 0, 'Expected RPG XP Toast on Lex Raid finish');

    // Replay & navigate cleanup check
    await page.click('#finishReplayBtn');
    await page.waitFor(() => document.querySelectorAll('#boardGrid .board-tile').length >= 16 && Boolean(document.querySelector('#raidPhaserMount canvas')), 9000, 150);
    const replayed = await page.eval(() => ({
      overlayOpen: Boolean(document.getElementById('finishOverlay')?.classList?.contains('is-open')),
      turnText: document.getElementById('turnValue')?.innerText?.trim() || '',
      hasCanvas: Boolean(document.querySelector('#raidPhaserMount canvas')),
      tileCount: document.querySelectorAll('#boardGrid .board-tile').length
    }));
    assert(!replayed.overlayOpen && replayed.turnText.startsWith('1/') && replayed.hasCanvas && replayed.tileCount >= 16, `Replay failed: ${JSON.stringify(replayed)}`);

    await page.goto(`${BASE}/app/home`, 900);
    assert(page.consoleErrors.length === 0, `Console errors during P5 flow: ${JSON.stringify(page.consoleErrors)}`);
    assert(page.pageExceptions.length === 0, `Uncaught exceptions during P5 flow: ${JSON.stringify(page.pageExceptions)}`);
    report.gameplayChecks.minigame = { mgInit, mgReduced, word: bestPath.word, afterWordScore, skillCast, finishToast, replayed };
  } finally {
    await page.close();
  }

  // 2. All 11 Routes Audit (Perf, A11y DOM + AXTree, P5 Hydration, 404 screenshot)
  const ALL_ROUTES = [
    { key: 'home', path: '/app/home', hasNav: true },
    { key: 'auth', path: '/app/auth', hasNav: true },
    { key: 'account', path: '/app/account', hasNav: true },
    { key: 'volcard', path: '/app/volcard', hasNav: true },
    { key: 'quiz', path: '/app/quiz', hasNav: true },
    { key: 'memory', path: '/app/memory', hasNav: true },
    { key: 'speed-math', path: '/app/speed-math', hasNav: true },
    { key: 'code-puzzle', path: '/app/code-puzzle', hasNav: true },
    { key: 'minigame', path: '/app/minigame?qa=1', hasNav: true },
    { key: 'typography', path: '/app/typography', hasNav: false },
    { key: '404', path: '/404.html', hasNav: false }
  ];

  for (const r of ALL_ROUTES) {
    const p = await chrome.newContext({ outRoot: OUT_ROOT });
    try {
      await p.setViewport(1366, 768, false);
      await p.goto(`${BASE}${r.path}`, 1400);
      if (r.key === '404') await p.screenshot('screenshots/after_p5_404_1366.png');
      if (r.key === 'minigame') {
        await p.captureTrace('traces/after_p5_minigame_load.json', async () => {
          await p.goto(`${BASE}${r.path}`, 1200);
        });
      }
      const metrics = await p.eval((expectNav) => {
        const nav = performance.getEntriesByType('navigation')[0];
        const res = performance.getEntriesByType('resource');
        const transferBytes = res.reduce((acc, e) => acc + (e.transferSize || e.encodedBodySize || 0), 0);
        const vis = (el) => {
          const st = getComputedStyle(el);
          if (st.display === 'none' || st.visibility === 'hidden') return false;
          const rect = el.getBoundingClientRect();
          return rect.width > 0 && rect.height > 0;
        };
        const unnamedBtns = [];
        for (const b of document.querySelectorAll('button,[role="button"]')) {
          if (!vis(b)) continue;
          const label = (b.getAttribute('aria-label') || b.getAttribute('aria-labelledby') || b.innerText || b.textContent || b.title || '').trim();
          if (!label) unnamedBtns.push(b.outerHTML.slice(0, 120));
        }
        const unlabeledInputs = [];
        for (const inp of document.querySelectorAll('input,select,textarea')) {
          if (!vis(inp)) continue;
          const id = inp.id;
          const hasLabel = (id && document.querySelector(`label[for="${CSS.escape(id)}"]`)) || inp.closest('label') || inp.getAttribute('aria-label') || inp.getAttribute('aria-labelledby');
          if (!hasLabel) unlabeledInputs.push(inp.id || inp.name || inp.outerHTML.slice(0, 100));
        }
        const headings = Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6')).filter(vis).map((h) => Number(h.tagName.slice(1)));
        const skips = [];
        for (let i = 1; i < headings.length; i++) {
          if (headings[i] - headings[i - 1] > 1) skips.push(`${headings[i - 1]}->${headings[i]}`);
        }
        const ids = new Map();
        for (const el of document.querySelectorAll('[id]')) ids.set(el.id, (ids.get(el.id) || 0) + 1);
        const dupIds = [...ids.entries()].filter(([, c]) => c > 1).map(([k]) => k);
        return {
          lcpMs: window.__QA_PERF__?.lcp ?? null,
          cls: Number((window.__QA_PERF__?.cls ?? 0).toFixed(4)),
          longTasks: (window.__QA_PERF__?.longTasks || []).length,
          inpMax: window.__QA_PERF__?.inpMax ?? 0,
          domInteractiveMs: nav ? Math.round(nav.domInteractive) : null,
          loadEventMs: nav ? Math.round(nav.loadEventEnd) : null,
          requestCount: res.length,
          transferKB: Number((transferBytes / 1024).toFixed(1)),
          heapMB: performance.memory ? Number((performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(2)) : null,
          season: document.documentElement.dataset.season || null,
          snowCanvas: Boolean(document.getElementById('christmasSnowCanvas')),
          snowPlaying: Boolean(window.LexChristmas?.isPlaying?.()),
          xmasSvgCount: document.querySelectorAll('[data-xmas-svg] svg').length,
          hasLightsStrip: Boolean(document.querySelector('.christmas-lights-strip')),
          hasSeasonalBtn: Boolean(document.getElementById('seasonalToggleBtn')),
          a11y: { unnamedBtns, unlabeledInputs, headings, skips, dupIds },
          expectNav
        };
      }, r.hasNav);
      const axTree = await p.send('Accessibility.getFullAXTree', { depth: 3 }).catch(() => ({ nodes: [] }));
      report.routes[r.key] = {
        lcpMs: metrics.lcpMs,
        cls: metrics.cls,
        longTasks: metrics.longTasks,
        domInteractiveMs: metrics.domInteractiveMs,
        loadEventMs: metrics.loadEventMs,
        requestCount: metrics.requestCount,
        transferKB: metrics.transferKB,
        heapMB: metrics.heapMB,
        season: metrics.season,
        snowCanvas: metrics.snowCanvas,
        snowPlaying: metrics.snowPlaying,
        xmasSvgCount: metrics.xmasSvgCount,
        hasLightsStrip: metrics.hasLightsStrip,
        hasSeasonalBtn: metrics.hasSeasonalBtn,
        axNodes: (axTree.nodes || []).length,
        consoleErrors: p.consoleErrors.length,
        pageExceptions: p.pageExceptions.length
      };
      report.a11y[r.key] = metrics.a11y;
      assert(metrics.cls < 0.1, `High CLS (${metrics.cls}) on ${r.key}`);
      assert(metrics.snowCanvas && metrics.snowPlaying && metrics.xmasSvgCount >= 1, `Missing P5 visuals on ${r.key}`);
      if (r.hasNav) assert(metrics.hasLightsStrip && metrics.hasSeasonalBtn, `Missing nav lights or seasonal btn on ${r.key}`);
    } finally {
      await p.close();
    }
  }

  // 3. 10-Viewport Responsive Matrix (320..1920 + 1366x768 & 1366x860 & 1280x720)
  const VIEWPORTS = [
    { w: 320, h: 568, mobile: true },
    { w: 360, h: 800, mobile: true },
    { w: 375, h: 812, mobile: true },
    { w: 390, h: 844, mobile: true },
    { w: 430, h: 932, mobile: true },
    { w: 768, h: 1024, mobile: true },
    { w: 1024, h: 768, mobile: false },
    { w: 1280, h: 720, mobile: false },
    { w: 1366, h: 768, mobile: false },
    { w: 1920, h: 1080, mobile: false }
  ];
  for (const vp of VIEWPORTS) {
    for (const r of [
      { key: 'home', path: '/app/home' },
      { key: 'minigame', path: '/app/minigame?qa=1' },
      { key: 'volcard', path: '/app/volcard' },
      { key: 'account', path: '/app/account' },
      { key: 'quiz', path: '/app/quiz' }
    ]) {
      const p = await chrome.newContext({ outRoot: OUT_ROOT });
      try {
        await p.setViewport(vp.w, vp.h, vp.mobile);
        await p.goto(`${BASE}${r.path}`, 1050);
        const m = await p.eval(() => {
          const vw = window.innerWidth;
          const overflow = document.documentElement.scrollWidth - vw;
          let clipped = 0;
          for (const el of document.querySelectorAll('a,button,input,select,textarea,[role="button"],.skill-chip,.hero-class-chip,.festival-banner__cta')) {
            const st = getComputedStyle(el);
            if (st.display === 'none' || st.visibility === 'hidden') continue;
            const rect = el.getBoundingClientRect();
            if (rect.width <= 0 || rect.height <= 0) continue;
            if (rect.right > vw + 2 || rect.left < -2) clipped++;
          }
          const navLinks = Array.from(document.querySelectorAll('#mainNavLinks .nav-link-soft'));
          const navWrapped = window.innerWidth > 980 && navLinks.some((a) => a.getBoundingClientRect().height > 54);
          return { overflow, clipped, navWrapped };
        });
        report.viewports[`${r.key}_${vp.w}x${vp.h}`] = m;
        if (vp.w === 320 && (r.key === 'home' || r.key === 'minigame')) {
          await p.screenshot(`screenshots/after_p5_${r.key}_320x568.png`);
        }
        if (vp.w === 1024 && r.key === 'home') {
          await p.screenshot('screenshots/after_p5_home_1024x768.png');
        }
        if (vp.w === 390 && r.key === 'minigame') {
          await p.screenshot('screenshots/after_p5_minigame_390x844.png');
        }
      } finally {
        await p.close();
      }
    }
  }
} finally {
  await chrome.dispose();
}

// 4. Microsoft Edge Cross-Browser Verification
const edge = await launchBrowser('edge');
try {
  for (const r of ['/app/home', '/app/auth', '/app/volcard', '/app/quiz', '/app/account', '/app/minigame?qa=1', '/404.html']) {
    const p = await edge.newContext({ outRoot: OUT_ROOT });
    try {
      await p.setViewport(1366, 768, false);
      await p.goto(`${BASE}${r}`, 1250);
      const snap = await p.eval(() => ({
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        season: document.documentElement.dataset.season || null,
        snowCanvas: Boolean(document.getElementById('christmasSnowCanvas')),
        svgCount: document.querySelectorAll('[data-xmas-svg] svg').length,
        hasSeasonalBtn: Boolean(document.getElementById('seasonalToggleBtn')),
        h1: document.querySelector('h1')?.innerText?.trim() || null
      }));
      report.edge[r] = {
        ...snap,
        consoleErrors: p.consoleErrors.length,
        pageExceptions: p.pageExceptions.length
      };
      assert(snap.overflow <= 0 && snap.season === 'christmas' && snap.snowCanvas && snap.svgCount >= 1, `Edge check failed on ${r}: ${JSON.stringify(snap)}`);
    } finally {
      await p.close();
    }
  }
} finally {
  await edge.dispose();
}

fs.mkdirSync(path.join(OUT_ROOT, 'logs'), { recursive: true });
fs.writeFileSync(path.join(OUT_ROOT, 'logs/p5_browser_report.json'), JSON.stringify(report, null, 2));

const a11yFailures = Object.entries(report.a11y).filter(([, a]) => a.unnamedBtns.length || a.unlabeledInputs.length || a.skips.length || a.dupIds.length);
const clipFailures = Object.entries(report.viewports).filter(([, v]) => v.clipped > 0 || v.overflow > 0 || v.navWrapped);
const routeErrors = Object.entries(report.routes).filter(([, r]) => r.consoleErrors > 0 || r.pageExceptions > 0);
if (a11yFailures.length || clipFailures.length || routeErrors.length) {
  console.error('P5_QA_FAILURES', JSON.stringify({ a11yFailures, clipFailures, routeErrors }, null, 2));
  process.exitCode = 2;
} else {
  console.log('P5_BROWSER_ALL_GREEN');
}
