import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, sleep } from './cdp_lib.mjs';

const BASE = process.env.QA_BASE_URL || 'http://127.0.0.1:18090';
const OUT = 'qa-reports/full-product-audit/2026-12-04';

const results = [];
function record(id, module, category, status, details, evidence = '') {
  results.push({ id, module, category, status, details, evidence });
}

const VIEWPORTS = [
  { name: '320x568', w: 320, h: 568, mobile: true },
  { name: '360x800', w: 360, h: 800, mobile: true },
  { name: '390x844', w: 390, h: 844, mobile: true },
  { name: '430x932', w: 430, h: 932, mobile: true },
  { name: '768x1024', w: 768, h: 1024, mobile: true },
  { name: '1024x768', w: 1024, h: 768, mobile: false },
  { name: '1366x860', w: 1366, h: 860, mobile: false },
  { name: '1920x1080', w: 1920, h: 1080, mobile: false }
];

const APP_PAGES = [
  { id: 'home', path: '/app/home' },
  { id: 'auth', path: '/app/auth' },
  { id: 'account', path: '/app/account' },
  { id: 'volcard', path: '/app/volcard' },
  { id: 'quiz', path: '/app/quiz' },
  { id: 'memory', path: '/app/memory' },
  { id: 'speed-math', path: '/app/speed-math' },
  { id: 'code-puzzle', path: '/app/code-puzzle' },
  { id: 'minigame', path: '/app/minigame?qa=1' }
];

const AXE_DOM_AUDIT_FN = () => {
  const dupIds = [];
  const idCounts = new Map();
  document.querySelectorAll('[id]').forEach((el) => {
    idCounts.set(el.id, (idCounts.get(el.id) || 0) + 1);
  });
  for (const [k, v] of idCounts.entries()) {
    if (v > 1) dupIds.push({ id: k, count: v });
  }

  const unnamedButtons = [];
  document.querySelectorAll('button, a[href], [role="button"]').forEach((el) => {
    if (el.offsetParent === null) return;
    const label = (el.getAttribute('aria-label') || el.getAttribute('title') || el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
    const imgAlt = Array.from(el.querySelectorAll('img')).map((i) => i.alt || '').join('').trim();
    if (!label && !imgAlt) {
      unnamedButtons.push({ tag: el.tagName, id: el.id || '', cls: String(el.className || '').slice(0, 60) });
    }
  });

  const unlabeledInputs = [];
  document.querySelectorAll('input, select, textarea').forEach((el) => {
    if (el.offsetParent === null || el.type === 'hidden') return;
    const id = el.id;
    const hasForLabel = id ? Boolean(document.querySelector(`label[for="${CSS.escape(id)}"]`)) : false;
    const hasWrapLabel = Boolean(el.closest('label'));
    const hasAria = Boolean(el.getAttribute('aria-label') || el.getAttribute('aria-labelledby'));
    if (!hasForLabel && !hasWrapLabel && !hasAria) {
      unlabeledInputs.push({ tag: el.tagName, id: el.id || '', placeholder: el.placeholder || '', name: el.name || '' });
    }
  });

  const missingAlt = [];
  document.querySelectorAll('img').forEach((img) => {
    if (img.offsetParent === null) return;
    if (img.getAttribute('alt') === null) missingAlt.push({ src: img.getAttribute('src') || '' });
  });

  const headings = Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6'))
    .filter((h) => h.offsetParent !== null)
    .map((h) => Number(h.tagName.slice(1)));
  const headingSkips = [];
  for (let i = 1; i < headings.length; i++) {
    if (headings[i] - headings[i - 1] > 1) {
      headingSkips.push({ from: headings[i - 1], to: headings[i] });
    }
  }

  return {
    htmlLang: document.documentElement.getAttribute('lang') || null,
    h1Count: headings.filter((l) => l === 1).length,
    headingSequence: headings,
    headingSkips,
    dupIds,
    unnamedButtons,
    unlabeledInputs,
    missingAlt
  };
};

const LAYOUT_CHECK_FN = (isMobile) => {
  const sw = document.documentElement.scrollWidth;
  const iw = window.innerWidth;
  const ih = window.innerHeight;
  const overflowPx = Math.max(0, sw - iw);

  const smallTargets = [];
  const clippedEls = [];
  const els = document.querySelectorAll('a[href], button, input, select');
  for (const el of els) {
    if (el.offsetParent === null) continue;
    const st = getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if ((r.left < iw - 2 && r.right > iw + 2) || (r.left < -2 && r.right > 2)) {
      clippedEls.push({ tag: el.tagName, id: el.id || '', text: (el.innerText || '').trim().slice(0, 30), left: Math.round(r.left), right: Math.round(r.right), iw });
    }
    if (isMobile && (r.width < 40 || r.height < 40)) {
      smallTargets.push({ tag: el.tagName, id: el.id || '', cls: String(el.className || '').slice(0, 40), w: Math.round(r.width), h: Math.round(r.height), text: (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 25) });
    }
  }
  const canvasEl = document.querySelector('#raidPhaserMount canvas, canvas');
  const canvasBox = canvasEl ? canvasEl.getBoundingClientRect() : null;
  return {
    scrollWidth: sw,
    innerWidth: iw,
    innerHeight: ih,
    overflowPx,
    clippedCount: clippedEls.length,
    clippedSample: clippedEls.slice(0, 5),
    smallTouchTargetsCount: smallTargets.length,
    smallTargetsSample: smallTargets.slice(0, 6),
    canvasOverflow: canvasBox ? (canvasBox.right > iw + 2 || canvasBox.width > iw + 2) : false
  };
};

const browser = await launchBrowser('chrome');
const allPerf = [];
const allA11y = [];
const responsiveMatrix = [];

try {
  // 1. Route HTTP check + Static endpoints (including 404 & typography & robots/sitemap)
  const routeChecks = ['/', '/app/home', '/app/auth', '/app/account', '/app/volcard', '/app/quiz', '/app/memory', '/app/speed-math', '/app/code-puzzle', '/app/minigame', '/app/typography', '/404.html', '/robots.txt', '/sitemap.xml', '/app/unknown-audit-route'];
  const routeReport = [];
  for (const r of routeChecks) {
    const resp = await fetch(`${BASE}${r}`, { redirect: 'manual' });
    const loc = resp.headers.get('location');
    const body = await resp.text();
    let finalStatus = resp.status;
    let isWhitelabel = body.includes('Whitelabel Error Page');
    if (loc) {
      const f2 = await fetch(`${BASE}${loc}`);
      finalStatus = f2.status;
      const b2 = await f2.text();
      isWhitelabel = b2.includes('Whitelabel Error Page');
    }
    routeReport.push({ route: r, initialStatus: resp.status, redirectTo: loc, finalStatus, isWhitelabel });
    if (r === '/app/typography' || r === '/404.html' || r === '/app/unknown-audit-route') {
      const ok = !isWhitelabel && (r === '/app/typography' ? finalStatus === 200 : true);
      record(`RT-${r}`, 'Routing', 'HTTP Route', ok ? 'PASS' : 'FAIL', `initial=${resp.status} final=${finalStatus} whitelabel=${isWhitelabel}`, `${OUT}/console-logs/routes_http.json`);
    } else {
      const ok = finalStatus === 200 && !isWhitelabel;
      record(`RT-${r}`, 'Routing', 'HTTP Route', ok ? 'PASS' : 'FAIL', `initial=${resp.status} location=${loc || '-'} final=${finalStatus}`, `${OUT}/console-logs/routes_http.json`);
    }
  }
  fs.writeFileSync(`${OUT}/console-logs/routes_http.json`, JSON.stringify(routeReport, null, 2));

  // 2. Main Desktop Performance + Chrome Traces + Accessibility (AXTree + DOM) + Daylight/Moonlight Screenshots
  const page = await browser.newContext({ outRoot: OUT });

  // Capture Chrome trace on Home load
  const traceHome = await page.captureTrace('traces/home_load.json', async () => {
    await page.goto(`${BASE}/app/home`, 1400);
  });
  record('PERF-TRACE-HOME', 'Performance', 'Trace', traceHome.eventCount > 0 ? 'PASS' : 'FAIL', `Captured ${traceHome.eventCount} Chrome trace events`, traceHome.path);

  const traceMinigame = await page.captureTrace('traces/minigame_load.json', async () => {
    await page.goto(`${BASE}/app/minigame?qa=1`, 1800);
  });
  record('PERF-TRACE-MINIGAME', 'Performance', 'Trace', traceMinigame.eventCount > 0 ? 'PASS' : 'FAIL', `Captured ${traceMinigame.eventCount} Chrome trace events`, traceMinigame.path);

  // Measure Perf + A11y + Theme Toggle across all 9 app pages
  for (const pg of APP_PAGES) {
    await page.setViewport(1366, 860, false);
    await page.eval(() => localStorage.setItem('lexraid_theme_v1', 'daylight')).catch(() => {});
    await page.goto(`${BASE}${pg.path}`, 1300);

    // Performance metrics
    const cdpPerf = await page.send('Performance.getMetrics');
    const cdpMap = Object.fromEntries((cdpPerf.metrics || []).map((m) => [m.name, m.value]));
    const webPerf = await page.eval(() => {
      const nav = performance.getEntriesByType('navigation')[0];
      const resources = performance.getEntriesByType('resource');
      const totalBytes = resources.reduce((s, r) => s + (r.transferSize || r.encodedBodySize || 0), 0);
      const topResources = [...resources]
        .sort((a, b) => (b.encodedBodySize || 0) - (a.encodedBodySize || 0))
        .slice(0, 6)
        .map((r) => ({ name: r.name.replace(location.origin, ''), type: r.initiatorType, bytes: r.encodedBodySize || 0, durMs: Math.round(r.duration) }));
      return {
        ttfbMs: nav ? Math.round(nav.responseStart) : null,
        domInteractiveMs: nav ? Math.round(nav.domInteractive) : null,
        loadMs: nav ? Math.round(nav.loadEventEnd) : null,
        lcpMs: window.__QA_PERF__?.lcp ?? null,
        cls: Number((window.__QA_PERF__?.cls || 0).toFixed(4)),
        longTaskCount: (window.__QA_PERF__?.longTasks || []).length,
        resourceCount: resources.length,
        totalBytes,
        topResources
      };
    });

    let phaserFps = null;
    if (pg.id === 'minigame') {
      phaserFps = await page.eval(() => new Promise((resolve) => {
        let frames = 0;
        const t0 = performance.now();
        function step() {
          frames++;
          if (performance.now() - t0 >= 1500) {
            const elapsed = (performance.now() - t0) / 1000;
            resolve({ frames, fps: Math.round((frames / elapsed) * 10) / 10, renderer: window.__LEX_RAID_TEST_HOOKS__?.getRenderer?.() || 'unknown' });
          } else requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      }));
    }

    allPerf.push({
      page: pg.id,
      url: pg.path,
      ...webPerf,
      jsHeapUsedMB: Math.round(((cdpMap.JSHeapUsedSize || 0) / 1048576) * 100) / 100,
      domNodes: cdpMap.Nodes || null,
      phaserFps
    });

    // Accessibility AXTree + DOM checks
    const axTree = await page.send('Accessibility.getFullAXTree');
    const domA11y = await page.eval(AXE_DOM_AUDIT_FN);
    const axStats = {
      axNodes: (axTree.nodes || []).length,
      unnamedAxButtons: (axTree.nodes || []).filter((n) => n.role?.value === 'button' && !n.ignored && !(n.name?.value || '').trim()).length
    };
    allA11y.push({ page: pg.id, ...domA11y, ...axStats });
    const a11yHasBlockers = domA11y.dupIds.length > 0 || domA11y.unnamedButtons.length > 0 || domA11y.unlabeledInputs.length > 0 || domA11y.missingAlt.length > 0 || domA11y.headingSkips.length > 0;
    record(`A11Y-${pg.id}`, pg.id, 'Accessibility', a11yHasBlockers ? 'FAIL' : 'PASS',
      `unnamedBtns=${domA11y.unnamedButtons.length} unlabeledInputs=${domA11y.unlabeledInputs.length} headingSkips=${domA11y.headingSkips.length} dupIds=${domA11y.dupIds.length}`,
      `${OUT}/axe/a11y_audit.json`);

    // Daylight screenshot
    const themeBefore = await page.eval(() => document.documentElement.dataset.theme || 'daylight');
    await page.screenshot(`screenshots/${pg.id}_1366_daylight.png`, false);

    // Moonlight toggle + reload persistence check
    const hasToggle = await page.eval(() => Boolean(document.getElementById('themeToggleBtn')));
    if (hasToggle) {
      await page.click('#themeToggleBtn');
      await sleep(300);
      const themeAfter = await page.eval(() => document.documentElement.dataset.theme);
      await page.screenshot(`screenshots/${pg.id}_1366_moonlight.png`, false);
      await page.reload(900);
      const themePersisted = await page.eval(() => document.documentElement.dataset.theme);
      const okTheme = themeAfter !== themeBefore && themePersisted === themeAfter;
      record(`THEME-${pg.id}`, pg.id, 'Theme Daylight/Moonlight', okTheme ? 'PASS' : 'FAIL', `before=${themeBefore} after=${themeAfter} afterReload=${themePersisted}`, `screenshots/${pg.id}_1366_moonlight.png`);
      // Reset to daylight
      await page.click('#themeToggleBtn');
      await sleep(200);
    }
  }

  // 3. Responsive Matrix across ALL 8 viewports on 7 core routes
  const RESP_PAGES = [
    { id: 'home', path: '/app/home' },
    { id: 'volcard', path: '/app/volcard' },
    { id: 'quiz', path: '/app/quiz' },
    { id: 'account', path: '/app/account' },
    { id: 'minigame', path: '/app/minigame?qa=1' },
    { id: 'auth', path: '/app/auth' },
    { id: 'memory', path: '/app/memory' }
  ];

  for (const vp of VIEWPORTS) {
    for (const pg of RESP_PAGES) {
      await page.setViewport(vp.w, vp.h, vp.mobile);
      await page.goto(`${BASE}${pg.path}`, 900);
      const metrics = await page.eval(LAYOUT_CHECK_FN, vp.mobile);
      responsiveMatrix.push({ viewport: vp.name, page: pg.id, ...metrics });
      if (vp.name === '390x844' || vp.name === '320x568') {
        await page.screenshot(`screenshots/${pg.id}_${vp.name}_daylight.png`, false);
      }
      const pass = metrics.overflowPx === 0 && metrics.clippedCount === 0;
      record(`RESP-${pg.id}-${vp.name}`, pg.id, `Responsive ${vp.name}`, pass ? 'PASS' : 'FAIL',
        `overflow=${metrics.overflowPx}px clipped=${metrics.clippedCount} smallTouchTargets=${metrics.smallTouchTargetsCount}`,
        (vp.name === '390x844' || vp.name === '320x568') ? `screenshots/${pg.id}_${vp.name}_daylight.png` : `${OUT}/console-logs/responsive_matrix.json`);
    }
  }

  // 4. Mobile Hamburger Drawer Test at 390x844
  await page.setViewport(390, 844, true);
  await page.goto(`${BASE}/app/home`, 900);
  await page.click('#mobileNavToggle');
  await sleep(300);
  const mobileMenuOpen = await page.eval(() => {
    const nav = document.querySelector('#topNavLinks, .nav-links, [data-nav-drawer]');
    const r = nav ? nav.getBoundingClientRect() : null;
    return { toggleVisible: document.getElementById('mobileNavToggle')?.offsetParent !== null, navRect: r ? { w: Math.round(r.width), h: Math.round(r.height) } : null, hasOpenCls: Boolean(document.querySelector('.is-open, .nav-open')) };
  });
  await page.screenshot('screenshots/home_390_mobile_nav_open.png', false);
  record('MOB-NAV-DRAWER', 'Navigation', 'Mobile Drawer', mobileMenuOpen.hasOpenCls ? 'PASS' : 'FAIL', JSON.stringify(mobileMenuOpen), 'screenshots/home_390_mobile_nav_open.png');

  // 5. Reduced Motion & Keyframes + Keyboard Navigation & Modal Escape / Focus Trap Audits
  await page.setViewport(1366, 860, false);
  await page.setReducedMotion(true);
  await page.goto(`${BASE}/app/home`, 900);
  const rmCheck = await page.eval(() => {
    const st = getComputedStyle(document.querySelector('.companion-stage, .pixel-btn, body'));
    const rulesCount = Array.from(document.styleSheets).reduce((acc, ss) => {
      try {
        return acc + Array.from(ss.cssRules || []).filter((r) => r.conditionText && r.conditionText.includes('prefers-reduced-motion')).length;
      } catch { return acc; }
    }, 0);
    return { animationDuration: st.animationDuration, transitionDuration: st.transitionDuration, reducedMotionCssRules: rulesCount };
  });
  await page.setReducedMotion(false);
  record('A11Y-REDUCED-MOTION', 'Accessibility', 'Reduced Motion', rmCheck.reducedMotionCssRules > 0 ? 'PASS' : 'FAIL', JSON.stringify(rmCheck), `${OUT}/axe/a11y_audit.json`);

  // Keyboard Tab + Quick Auth Modal Escape/Focus Trap test on Home
  await page.goto(`${BASE}/app/home`, 900);
  await page.click('#heroQuickAuthBtn');
  await sleep(350);
  await page.screenshot('screenshots/home_quick_auth_modal.png', false);
  const modalOpened = await page.eval(() => Boolean(document.querySelector('#quickAuthModal.is-open, .pixel-modal.is-open')));
  await page.pressKey('Escape');
  await sleep(300);
  const modalAfterEsc = await page.eval(() => Boolean(document.querySelector('#quickAuthModal.is-open, .pixel-modal.is-open')));
  record('KBD-HOME-MODAL-ESC', 'Home', 'Keyboard & Modal Escape', (modalOpened && !modalAfterEsc) ? 'PASS' : 'FAIL', `opened=${modalOpened} openAfterEsc=${modalAfterEsc}`, 'screenshots/home_quick_auth_modal.png');

  // Keyboard Escape test on Minigame Boss Info Modal
  await page.goto(`${BASE}/app/minigame?qa=1`, 1400);
  await page.click('#bossInfoBtn');
  await sleep(300);
  await page.screenshot('screenshots/minigame_boss_modal.png', false);
  const bossOpen = await page.eval(() => document.getElementById('bossInfoModal')?.classList.contains('is-open'));
  await page.pressKey('Escape');
  await sleep(300);
  const bossAfterEsc = await page.eval(() => document.getElementById('bossInfoModal')?.classList.contains('is-open'));
  record('KBD-BOSS-MODAL-ESC', 'Lex Raid', 'Keyboard & Modal Escape', (bossOpen && !bossAfterEsc) ? 'PASS' : 'FAIL', `bossOpen=${bossOpen} openAfterEsc=${bossAfterEsc}`, 'screenshots/minigame_boss_modal.png');

  // Keyboard Walkthrough on Volcard (Tab + Space/ArrowRight flip)
  await page.goto(`${BASE}/app/volcard`, 1200);
  await page.pressKey('ArrowRight');
  await sleep(300);
  const wordBeforeFlip = await page.eval(() => document.querySelector('#flashWord, .flash-word')?.textContent?.trim());
  await page.click('#flipBtn');
  await sleep(160);
  await page.screenshot('screenshots/volcard_flip_midframe.png', false);
  await sleep(360);
  const isFlipped = await page.eval(() => Boolean(document.querySelector('.flashcard.is-flipped, #flashcard.is-flipped, [data-flipped="true"], .is-flipped')));
  await page.screenshot('screenshots/volcard_back_1366.png', false);
  record('UX-VOLCARD-FLIP', 'Volcard', 'Animation & Keyboard', isFlipped ? 'PASS' : 'FAIL', `word=${wordBeforeFlip} flipped=${isFlipped}`, 'screenshots/volcard_back_1366.png');

  // Persist structured outputs
  fs.writeFileSync(`${OUT}/lighthouse/performance_metrics.json`, JSON.stringify(allPerf, null, 2));
  fs.writeFileSync(`${OUT}/axe/a11y_audit.json`, JSON.stringify(allA11y, null, 2));
  fs.writeFileSync(`${OUT}/console-logs/responsive_matrix.json`, JSON.stringify(responsiveMatrix, null, 2));
  fs.writeFileSync(`${OUT}/console-logs/part1_console_errors.json`, JSON.stringify({ errors: page.consoleErrors, warnings: page.consoleWarnings, exceptions: page.pageExceptions }, null, 2));
  fs.writeFileSync(`${OUT}/network-logs/part1_network.json`, JSON.stringify(page.networkLogs, null, 2));
  fs.writeFileSync(`${OUT}/playwright-report/part1_results.json`, JSON.stringify(results, null, 2));

  const passCnt = results.filter((r) => r.status === 'PASS').length;
  const failCnt = results.filter((r) => r.status === 'FAIL').length;
  console.log(`PART1 COMPLETE: total=${results.length} PASS=${passCnt} FAIL=${failCnt} consoleErrors=${page.consoleErrors.length} exceptions=${page.pageExceptions.length}`);

  await page.close();
} finally {
  await browser.dispose();
}
