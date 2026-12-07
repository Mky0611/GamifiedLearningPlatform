import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, sleep } from '../../full-product-audit/2026-12-04/cdp_lib.mjs';

const PROD = 'https://gamified-learning-platform-sandy.vercel.app';
const OUT_ROOT = path.resolve('qa-reports/p5-christmas-pixel-festival/2026-12-05');

function assert(cond, msg) {
  if (!cond) throw new Error(`LIVE_ASSERT_FAILED: ${msg}`);
}

const liveReport = {
  canonicalUrl: PROD,
  timestamp: new Date().toISOString(),
  httpEndpoints: {},
  chrome: { routes: {}, viewports: {}, toggle: null, minigame: null },
  edge: {}
};

// 1. Live HTTP Endpoint Matrix
const endpoints = [
  '/', '/app/home', '/app/auth', '/app/account', '/app/volcard', '/app/quiz',
  '/app/minigame', '/app/memory', '/app/speed-math', '/app/code-puzzle',
  '/app/typography', '/robots.txt', '/sitemap.xml', '/ui/assets/data/build-info.json',
  '/nonexistent-p5-route-check'
];
for (const ep of endpoints) {
  const res = await fetch(`${PROD}${ep}`, { redirect: 'follow' });
  const text = ep.includes('build-info') || ep === '/robots.txt' || ep === '/sitemap.xml' ? await res.text() : '';
  liveReport.httpEndpoints[ep] = {
    status: res.status,
    finalUrl: res.url,
    server: res.headers.get('server') || null,
    xVercelId: res.headers.get('x-vercel-id') || null
  };
  if (ep === '/nonexistent-p5-route-check') {
    assert(res.status === 404, `Expected 404 on unknown route, got ${res.status}`);
  } else {
    assert(res.status === 200, `Expected 200 on ${ep}, got ${res.status}`);
  }
  if (ep.includes('build-info')) {
    const json = JSON.parse(text);
    assert(json.release === 'P5 — Christmas Pixel Festival', `Unexpected build-info release: ${json.release}`);
    liveReport.buildInfo = json;
  }
}

// 2. Headless Chrome Verification on Live Production
const chrome = await launchBrowser('chrome');
try {
  const desktopRoutes = [
    { key: 'home', path: '/' },
    { key: 'auth', path: '/app/auth' },
    { key: 'account', path: '/app/account' },
    { key: 'volcard', path: '/app/volcard' },
    { key: 'quiz', path: '/app/quiz' },
    { key: 'memory', path: '/app/memory' },
    { key: 'speed-math', path: '/app/speed-math' },
    { key: 'code-puzzle', path: '/app/code-puzzle' },
    { key: 'minigame', path: '/app/minigame' },
    { key: 'typography', path: '/app/typography' },
    { key: '404', path: '/404.html' }
  ];

  for (const r of desktopRoutes) {
    const p = await chrome.newContext({ outRoot: OUT_ROOT });
    try {
      await p.send('Network.enable');
      const failedStaticAssets = [];
      const expectedApi404s = [];
      p.client.on(p.sid, 'Network.responseReceived', (ev) => {
        const u = ev.response?.url || '';
        const st = ev.response?.status || 0;
        if (st >= 400) {
          if (u.includes('/api/')) expectedApi404s.push({ url: u, status: st });
          else if (!u.includes('favicon')) failedStaticAssets.push({ url: u, status: st });
        }
      });

      await p.setViewport(1366, 768, false);
      await p.goto(`${PROD}${r.path}`, r.key === 'minigame' ? 2200 : 800);
      await p.waitFor(() => document.readyState === 'complete' && Boolean(window.LexChristmas), 15000, 150);
      await sleep(r.key === 'minigame' ? 2200 : 400);
      if (r.key === 'minigame') {
        await p.waitFor(() => Boolean(document.querySelector('#raidPhaserMount canvas') && document.querySelectorAll('#boardGrid .board-tile').length >= 16), 12000, 200);
        await sleep(1200);
        await p.screenshot('screenshots/live_prod_minigame_1366.png');
        await p.click('#boardGrid .board-tile');
        await sleep(150);
      }
      if (r.key === 'home') await p.screenshot('screenshots/live_prod_home_1366.png');
      if (r.key === '404') await p.screenshot('screenshots/live_prod_404_1366.png');

      const snap = await p.eval(() => ({
        season: document.documentElement.dataset.season || null,
        bannerVisible: Boolean(document.querySelector('.festival-banner') && getComputedStyle(document.querySelector('.festival-banner')).display !== 'none'),
        snowCanvas: Boolean(document.getElementById('christmasSnowCanvas')),
        snowPlaying: Boolean(window.LexChristmas?.isPlaying?.()),
        svgCount: document.querySelectorAll('[data-xmas-svg] svg').length,
        hasSeasonalBtn: Boolean(document.getElementById('seasonalToggleBtn')),
        hasPhaserCanvas: Boolean(document.querySelector('#raidPhaserMount canvas')),
        currentWordAfterTap: document.getElementById('currentWordValue')?.innerText?.trim() || null,
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        title: document.title
      }));

      // Filter expected Preview-mode /api/... fetch 404 console error messages separately
      const nonApiConsoleErrors = p.consoleErrors.filter((m) => !/404|Failed to load resource/i.test(JSON.stringify(m)));
      assert(failedStaticAssets.length === 0, `Static asset 4xx/5xx on live ${r.key}: ${JSON.stringify(failedStaticAssets)}`);
      assert(nonApiConsoleErrors.length === 0, `Unexpected runtime console errors on live ${r.key}: ${JSON.stringify(nonApiConsoleErrors)}`);
      assert(p.pageExceptions.length === 0, `Page exceptions on live ${r.key}: ${JSON.stringify(p.pageExceptions)}`);
      assert(snap.snowCanvas && snap.snowPlaying && snap.svgCount >= 1 && snap.overflow <= 0, `Live P5 check failed on ${r.key}: ${JSON.stringify(snap)}`);
      if (r.key === 'minigame') assert(snap.hasPhaserCanvas, 'Live minigame missing Phaser canvas');

      liveReport.chrome.routes[r.key] = {
        ...snap,
        failedStaticAssets,
        expectedApi404Count: expectedApi404s.length,
        consoleErrorCount: p.consoleErrors.length,
        nonApiConsoleErrorCount: nonApiConsoleErrors.length,
        pageExceptions: p.pageExceptions.length
      };
    } finally {
      await p.close();
    }
  }

  // Seasonal Toggle & Preview Fallback Check + Mobile 390x844 & 320x568
  const tp = await chrome.newContext({ outRoot: OUT_ROOT });
  try {
    await tp.setViewport(1366, 768, false);
    await tp.goto(`${PROD}/app/home`, 800);
    await tp.waitFor(() => document.readyState === 'complete' && Boolean(window.LexChristmas) && Boolean(document.getElementById('seasonalToggleBtn')), 15000, 150);
    const before = await tp.eval(() => document.documentElement.dataset.season);
    await tp.click('#seasonalToggleBtn');
    await sleep(300);
    const afterOff = await tp.eval(() => ({
      season: document.documentElement.dataset.season,
      ls: localStorage.getItem('glp.season'),
      bannerDisplay: getComputedStyle(document.querySelector('.festival-banner')).display
    }));
    await tp.reload(800);
    await tp.waitFor(() => document.readyState === 'complete' && Boolean(window.LexChristmas), 15000, 150);
    const afterReload = await tp.eval(() => document.documentElement.dataset.season);
    await tp.click('#seasonalToggleBtn');
    await sleep(300);
    const restored = await tp.eval(() => document.documentElement.dataset.season);
    assert(before === 'christmas' && afterOff.season === 'classic' && afterReload === 'classic' && restored === 'christmas', 'Live toggle failed');
    liveReport.chrome.toggle = { before, afterOff, afterReload, restored };

    for (const vp of [{ w: 390, h: 844 }, { w: 320, h: 568 }]) {
      await tp.setViewport(vp.w, vp.h, true);
      await tp.goto(`${PROD}/app/home`, 800);
      await tp.waitFor(() => document.readyState === 'complete' && Boolean(window.LexChristmas), 15000, 150);
      await sleep(300);
      if (vp.w === 390) await tp.screenshot('screenshots/live_prod_home_390x844.png');
      const homeOv = await tp.eval(() => document.documentElement.scrollWidth - window.innerWidth);
      await tp.goto(`${PROD}/app/minigame`, 1000);
      await tp.waitFor(() => document.readyState === 'complete' && document.querySelectorAll('#boardGrid .board-tile').length >= 16 && Boolean(document.querySelector('#raidPhaserMount canvas')), 15000, 200);
      await sleep(400);
      const mgOv = await tp.eval(() => ({
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        tiles: document.querySelectorAll('#boardGrid .board-tile').length,
        hasCanvas: Boolean(document.querySelector('#raidPhaserMount canvas'))
      }));
      assert(homeOv <= 0 && mgOv.overflow <= 0 && mgOv.tiles >= 16 && mgOv.hasCanvas, `Live mobile check failed @${vp.w}: ${JSON.stringify({ homeOv, mgOv })}`);
      liveReport.chrome.viewports[`${vp.w}x${vp.h}`] = { homeOverflow: homeOv, minigame: mgOv };
    }
  } finally {
    await tp.close();
  }
} finally {
  await chrome.dispose();
}

// 3. Microsoft Edge Live Production Check
const edge = await launchBrowser('edge');
try {
  for (const r of ['/', '/app/minigame', '/404.html']) {
    const p = await edge.newContext({ outRoot: OUT_ROOT });
    try {
      await p.setViewport(1366, 768, false);
      await p.goto(`${PROD}${r}`, 800);
      await p.waitFor(() => document.readyState === 'complete' && Boolean(window.LexChristmas), 15000, 150);
      await sleep(400);
      const snap = await p.eval(() => ({
        season: document.documentElement.dataset.season,
        snowCanvas: Boolean(document.getElementById('christmasSnowCanvas')),
        svgCount: document.querySelectorAll('[data-xmas-svg] svg').length,
        overflow: document.documentElement.scrollWidth - window.innerWidth
      }));
      assert(snap.season === 'christmas' && snap.snowCanvas && snap.svgCount >= 1 && snap.overflow <= 0, `Edge live check failed on ${r}: ${JSON.stringify(snap)}`);
      liveReport.edge[r] = { ...snap, pageExceptions: p.pageExceptions.length };
    } finally {
      await p.close();
    }
  }
} finally {
  await edge.dispose();
}

fs.writeFileSync(path.join(OUT_ROOT, 'logs/live_prod_report.json'), JSON.stringify(liveReport, null, 2));
console.log('LIVE_PRODUCTION_ALL_GREEN');
