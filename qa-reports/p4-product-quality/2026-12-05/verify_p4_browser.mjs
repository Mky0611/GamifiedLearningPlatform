import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, sleep } from '../../full-product-audit/2026-12-04/cdp_lib.mjs';

const BASE = process.env.QA_BASE_URL || 'http://127.0.0.1:18090';
const OUT_ROOT = path.resolve('qa-reports/p4-product-quality/2026-12-05');
const STATE_FILE = process.env.QA_STATE_FILE || path.join(process.env.TEMP || 'C:/Windows/Temp', 'glp_p4_qa_state.json');

const args = new Set(process.argv.slice(2));
const PHASE = args.has('--phase=1') ? 'phase1' : (args.has('--phase=2') ? 'phase2' : 'all');

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERTION_FAILED: ${msg}`);
}

function parseRgb(str) {
  const m = String(str || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/i);
  if (!m) return null;
  return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] === undefined ? 1 : Number(m[4]) };
}

function relLuminance({ r, g, b }) {
  const c = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

function contrastRatio(fgStr, bgStr) {
  const fg = parseRgb(fgStr);
  const bg = parseRgb(bgStr);
  if (!fg || !bg) return null;
  const l1 = relLuminance(fg);
  const l2 = relLuminance(bg);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return Number(((hi + 0.05) / (lo + 0.05)).toFixed(2));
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

async function loginAs(page, identifier, password) {
  await page.goto(`${BASE}/app/auth`, 900);
  await page.click('#loginTab');
  await page.fill('#loginUsernameOrEmail', identifier);
  await page.fill('#loginPassword', password);
  await page.click('#loginForm button[type="submit"]');
  await page.waitFor(() => Boolean(window.appApi?.getAuth?.()?.accessToken), 9000, 150);
  await sleep(600);
}

async function runPhase1() {
  const report = { phase: 'phase1', checks: {}, errors: [] };
  const chrome = await launchBrowser('chrome');
  const page = await chrome.newContext({ outRoot: OUT_ROOT });
  try {
    const suffix = Date.now().toString().slice(-6);
    const u1 = {
      username: `p4hero_${suffix}`,
      email: `p4hero_${suffix}@lexraid.local`,
      displayName: 'Kỵ Sĩ Ánh Sáng Minh Khoa P4 Pro Max', // 36 chars (<40, long name truncation test)
      password: 'P4Test!Password123'
    };
    const u2 = {
      username: `p4ban_${suffix}`,
      email: `p4ban_${suffix}@lexraid.local`,
      displayName: 'Hiep Si Bi Khoa P4',
      password: 'P4Ban!Password123'
    };

    // 1. Register validation negative (<script> XSS in displayName)
    await page.goto(`${BASE}/app/auth`, 1000);
    const badRegApi = await page.eval(async (base) => {
      const r = await fetch(`${base}/api/v1/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'bad_xss_test',
          email: 'bad_xss_test@lexraid.local',
          displayName: '<script>alert(1)</script>',
          password: 'P4Test!Password123'
        })
      });
      const body = await r.json().catch(() => null);
      return { status: r.status, message: body?.message || '' };
    }, BASE);
    assert(badRegApi.status === 400, `Expected 400 for XSS displayName, got ${badRegApi.status}`);
    report.checks.registerXssRejected400 = badRegApi;

    // 2. Register u1 via real UI form (36-char displayName) & check nav chip ellipsis
    await page.click('#registerTab');
    await sleep(200);
    await page.fill('#registerDisplayName', u1.displayName);
    await page.fill('#registerUsername', u1.username);
    await page.fill('#registerEmail', u1.email);
    await page.fill('#registerPassword', u1.password);
    await page.fill('#registerConfirmPassword', u1.password);
    await page.click('#registerForm button[type="submit"]');
    await page.waitFor(() => Boolean(window.appApi?.getAuth?.()?.accessToken), 9000, 150);
    await sleep(700);

    const auth1 = await page.eval(() => {
      const a = window.appApi.getAuth();
      const chip = document.querySelector('.nav-user-chip');
      const strong = document.querySelector('.nav-user-chip__meta strong');
      const chipRect = chip ? chip.getBoundingClientRect() : null;
      const strongStyle = strong ? getComputedStyle(strong) : null;
      const navOverflow = document.documentElement.scrollWidth - window.innerWidth;
      return {
        userId: a?.userId,
        token: a?.accessToken,
        displayName: a?.displayName,
        chipWidth: chipRect ? Math.round(chipRect.width) : null,
        chipHeight: chipRect.height ? Math.round(chipRect.height) : null,
        textOverflow: strongStyle?.textOverflow || null,
        navOverflow
      };
    });
    assert(auth1.userId && auth1.token, 'u1 failed to obtain JWT on register');
    assert(auth1.chipWidth <= 230, `Nav user chip too wide: ${auth1.chipWidth}px`);
    assert(auth1.textOverflow === 'ellipsis', `Expected ellipsis overflow, got ${auth1.textOverflow}`);
    assert(auth1.navOverflow <= 0, `Long display name caused horizontal overflow: ${auth1.navOverflow}`);
    report.checks.longDisplayNameNavFit = {
      length: u1.displayName.length,
      chipWidth: auth1.chipWidth,
      textOverflow: auth1.textOverflow,
      navOverflow: auth1.navOverflow
    };

    // 3. Logout u1 via UI modal (Quán Trọ Hiệp Sĩ) & assert immediate replay = 401
    await page.click('#logoutBtn');
    await page.waitFor(() => Boolean(document.querySelector('#confirmLogoutActionBtn')), 4000, 100);
    await page.click('#confirmLogoutActionBtn');
    await page.waitFor(() => !window.appApi?.getAuth?.(), 6000, 150);
    await sleep(400);

    const immediateReplayStatus = await page.eval(async (base, tok) => {
      const r = await fetch(`${base}/api/v1/auth/me`, {
        headers: { Authorization: `Bearer ${tok}` }
      });
      return r.status;
    }, BASE, auth1.token);
    assert(immediateReplayStatus === 401, `Immediate post-logout /me expected 401, got ${immediateReplayStatus}`);
    report.checks.logoutImmediateReplay401 = immediateReplayStatus;

    // 4. Register u2 (will be set BANNED between boot1 and boot2)
    const reg2 = await page.eval(async (base, user) => {
      const r = await fetch(`${base}/api/v1/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(user)
      });
      const body = await r.json();
      return { status: r.status, userId: body?.data?.userId, token: body?.data?.accessToken };
    }, BASE, u2);
    assert((reg2.status === 200 || reg2.status === 201) && reg2.userId, `u2 registration failed: ${reg2.status}`);
    report.checks.u2Registered = { userId: reg2.userId, status: reg2.status };

    const statePayload = {
      user1: { ...u1, userId: auth1.userId, revokedToken: auth1.token },
      user2Ban: { ...u2, userId: reg2.userId, preBanToken: reg2.token }
    };
    fs.writeFileSync(STATE_FILE, JSON.stringify(statePayload, null, 2));
    report.consoleErrors = page.consoleErrors;
    report.pageExceptions = page.pageExceptions;
  } finally {
    await page.close();
    await chrome.dispose();
  }
  fs.mkdirSync(path.join(OUT_ROOT, 'logs'), { recursive: true });
  fs.writeFileSync(path.join(OUT_ROOT, 'logs/p4_phase1_report.json'), JSON.stringify(report, null, 2));
  console.log('PHASE1_OK', JSON.stringify(report.checks));
}

async function runPhase2() {
  const state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  const report = {
    phase: 'phase2',
    capturedAt: new Date().toISOString(),
    baseUrl: BASE,
    user1Id: state.user1.userId,
    user2Id: state.user2Ban.userId,
    checks: {},
    routes: {},
    a11y: {},
    viewports: {},
    edge: {},
    errors: []
  };

  const chrome = await launchBrowser('chrome');
  try {
    // --- A. Security & Routing Checks ---
    {
      const page = await chrome.newContext({ outRoot: OUT_ROOT });
      try {
        await page.goto(`${BASE}/app/auth`, 800);
        // 1. Post-restart JWT replay 401
        const postRestart401 = await page.eval(async (base, tok) => {
          const r = await fetch(`${base}/api/v1/auth/me`, { headers: { Authorization: `Bearer ${tok}` } });
          return r.status;
        }, BASE, state.user1.revokedToken);
        assert(postRestart401 === 401, `Post-restart JWT replay expected 401, got ${postRestart401}`);
        report.checks.postRestartJwtReplay401 = postRestart401;

        // 2. BANNED user preBanToken /me = 401/403 & UI login rejected 403
        const bannedMe = await page.eval(async (base, tok) => {
          const r = await fetch(`${base}/api/v1/auth/me`, { headers: { Authorization: `Bearer ${tok}` } });
          return r.status;
        }, BASE, state.user2Ban.preBanToken);
        assert(bannedMe === 401 || bannedMe === 403, `BANNED preBanToken /me expected 401/403, got ${bannedMe}`);

        await page.click('#loginTab');
        await page.fill('#loginUsernameOrEmail', state.user2Ban.username);
        await page.fill('#loginPassword', state.user2Ban.password);
        await page.click('#loginForm button[type="submit"]');
        await sleep(800);
        const bannedUiMsg = await page.eval(() => ({
          msg: document.getElementById('authMessage')?.innerText || '',
          hasAuth: Boolean(window.appApi?.getAuth?.())
        }));
        assert(!bannedUiMsg.hasAuth && bannedUiMsg.msg.length > 0, 'BANNED user should not log in and must see error message');
        report.checks.bannedUserCheck = { bannedMeStatus: bannedMe, uiRejected: !bannedUiMsg.hasAuth, message: bannedUiMsg.msg };

        // 3. SEO & Utility Routes (BUG-016)
        const routeProbe = await page.eval(async (base) => {
          const robots = await fetch(`${base}/robots.txt`);
          const sitemap = await fetch(`${base}/sitemap.xml`);
          const err404 = await fetch(`${base}/404.html`);
          const typo = await fetch(`${base}/app/typography`, { redirect: 'follow' });
          const missing = await fetch(`${base}/app/nonexistent-p4-route`);
          return {
            robotsStatus: robots.status,
            robotsLen: (await robots.text()).length,
            sitemapStatus: sitemap.status,
            sitemapHasLoc: (await sitemap.text()).includes('<loc>'),
            err404Status: err404.status,
            typoStatus: typo.status,
            typoRedirected: typo.redirected,
            typoUrl: typo.url,
            missingStatus: missing.status
          };
        }, BASE);
        assert(routeProbe.robotsStatus === 200 && routeProbe.sitemapStatus === 200 && routeProbe.sitemapHasLoc, 'robots/sitemap invalid');
        assert(routeProbe.err404Status === 200, `404.html returned ${routeProbe.err404Status}`);
        assert(routeProbe.typoRedirected && routeProbe.typoStatus === 200 && routeProbe.typoUrl.includes('typography-specimen.html'), `Unexpected /app/typography response: ${JSON.stringify(routeProbe)}`);
        assert(routeProbe.missingStatus === 404, `Expected 404 for unknown route, got ${routeProbe.missingStatus}`);
        report.checks.routingSeo = routeProbe;
      } finally {
        await page.close();
      }
    }

    // --- B. Authenticated Full Product Journey (user1) ---
    {
      const page = await chrome.newContext({ outRoot: OUT_ROOT });
      try {
        await loginAs(page, state.user1.username, state.user1.password);

        // B1. Volcard: No JP_BASIC, "Chưa phân cấp CEFR", Hover Contrast, Recall Challenge
        await page.goto(`${BASE}/app/volcard`, 1300);
        await page.waitFor(() => document.querySelectorAll('#topicList .topic-item').length > 0, 5000, 100);
        const volData = await page.eval(() => {
          const topics = Array.from(document.querySelectorAll('#topicList .topic-item')).map((b) => b.innerText.trim());
          const sets = Array.from(document.querySelectorAll('#setList .set-item')).map((b) => b.innerText.trim());
          const hasJpTopic = topics.some((t) => /jp|japanese|nhật|jp_basic/i.test(t));
          const cefrBadge = document.getElementById('flashCefr')?.innerText?.trim() || '';
          return { topics, sets, hasJpTopic, cefrBadge };
        });
        assert(!volData.hasJpTopic && volData.topics.length >= 2, `Unexpected topics on Volcard: ${JSON.stringify(volData.topics)}`);
        assert(!/Chưa gán/i.test(volData.cefrBadge), `Stale 'Chưa gán' label found: ${volData.cefrBadge}`);

        // Check Common English 6000 renders "CEFR: Chưa phân cấp" when selected (BUG-008 / UX wording)
        const clickedCommon = await page.eval(() => {
          const btn = Array.from(document.querySelectorAll('#topicList .topic-item, #setList .set-item')).find((b) => /common|6000/i.test(b.innerText));
          if (!btn) return false;
          btn.click();
          return true;
        });
        if (clickedCommon) {
          await sleep(600);
          volData.commonCefrBadge = await page.eval(() => document.getElementById('flashCefr')?.innerText?.trim() || '');
          assert(/Chưa phân cấp/i.test(volData.commonCefrBadge), `Expected 'CEFR: Chưa phân cấp' on Common English 6000, got '${volData.commonCefrBadge}'`);
        }

        // Real hover check on #volcardRecallBtn (BUG-009)
        await page.waitFor(() => {
          const b = document.getElementById('volcardRecallBtn');
          return Boolean(b && !b.hidden);
        }, 4000, 100);
        const recallBox = await page.eval(() => {
          const el = document.getElementById('volcardRecallBtn');
          if (!el) return null;
          el.scrollIntoView({ block: 'center', behavior: 'instant' });
          const r = el.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        });
        assert(recallBox, '#volcardRecallBtn missing');
        await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: recallBox.x, y: recallBox.y });
        await sleep(250);
        const hoverColors = await page.eval(() => {
          const el = document.getElementById('volcardRecallBtn');
          const st = getComputedStyle(el);
          return { color: st.color, bg: st.backgroundColor, text: el.innerText.trim() };
        });
        const hoverCr = contrastRatio(hoverColors.color, hoverColors.bg);
        assert(hoverCr !== null && hoverCr >= 4.5, `Volcard button hover contrast too low: ${hoverCr} (${JSON.stringify(hoverColors)})`);
        await page.screenshot('screenshots/after_volcard_hover_contrast.png');
        await page.click('#volcardRecallBtn');
        await page.waitFor(() => Boolean(document.querySelector('#volcardRecallBox [data-recall-option]')), 4000, 100);
        await page.click('#volcardRecallBox [data-recall-option]');
        await sleep(500);
        report.checks.volcard = { ...volData, hoverContrast: hoverCr, hoverColors };

        // B2. Account: No eager Phaser, Skill icons clean, Spellbook lazy-load Phaser, 6 chapters, in-place logout reset
        await page.goto(`${BASE}/app/account`, 1300);
        const accInit = await page.eval(() => {
          const res = performance.getEntriesByType('resource');
          const phaserInitial = res
            .filter((e) => e.name.includes('phaser.min.js') || e.name.includes('battle-scene') || e.name.includes('boot-scene') || e.name.includes('ui-scene') || e.name.includes('raid-phaser-main') || e.name.includes('raid-phaser-embed'))
            .map((e) => e.name);
          const resetBtn = document.getElementById('resetDemoProgBtn');
          const modeNote = document.getElementById('hallModeNote')?.innerText?.trim() || '';
          const tabs = Array.from(document.querySelectorAll('#hallTabs [data-hall-tab]')).length;
          return { phaserInitialCount: phaserInitial.length, totalPhaserPathCount: res.filter((e) => e.name.includes('phaser')).length, resetDemoHidden: Boolean(resetBtn?.hidden), modeNote, tabs };
        });
        assert(accInit.phaserInitialCount === 0, `Expected 0 eager Phaser engine/scene scripts on /app/account, got ${accInit.phaserInitialCount}`);
        assert(accInit.resetDemoHidden === true, '#resetDemoProgBtn must stay hidden when authenticated');
        assert(/SQL Server/i.test(accInit.modeNote), `Unexpected #hallModeNote: ${accInit.modeNote}`);

        // Tab 2: Skill Tree
        await page.click('[data-hall-tab="tree"]');
        await sleep(600);
        const treeCheck = await page.eval(() => {
          const imgs = Array.from(document.querySelectorAll('#skillTreeContainer img'));
          const broken = imgs.filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.src);
          const srcs = imgs.map((i) => i.getAttribute('src'));
          const pill = document.querySelector('#skillTreeContainer .skill-state-pill');
          const font = pill ? getComputedStyle(pill).fontFamily : '';
          return { totalImgs: imgs.length, broken, hasQuickShot: srcs.some((s) => s?.includes('quick_shot.png')), pillFont: font };
        });
        assert(treeCheck.totalImgs > 0 && treeCheck.broken.length === 0, `Broken images on Skill Tree: ${JSON.stringify(treeCheck.broken)}`);
        await page.screenshot('screenshots/after_account_skill_tree.png');

        // Tab 3: Spellbook & Dummy (Lazy-load Phaser now!)
        await page.click('[data-hall-tab="spellbook"]');
        await page.waitFor(() => performance.getEntriesByType('resource').some((e) => e.name.includes('phaser.min.js')), 8000, 150);
        await sleep(800);
        const spellCheck = await page.eval(() => {
          const phaserLoaded = performance.getEntriesByType('resource').filter((e) => e.name.includes('phaser')).length;
          const hasCanvas = Boolean(document.querySelector('#trainingStageMount canvas'));
          return { phaserLoaded, hasCanvas };
        });
        assert(spellCheck.phaserLoaded >= 1, 'Phaser failed to lazy-load on Spellbook tab');

        // Tab 5: Chapter Map -> strictly 6 chapters
        await page.click('[data-hall-tab="chapters"]');
        await sleep(300);
        const chapterCount = await page.eval(() => document.querySelectorAll('#chapterMapGrid .chapter-card').length);
        assert(chapterCount === 6, `Expected 6 chapters in Chapter Map, got ${chapterCount}`);

        // In-place Logout -> glp:auth-changed resets UI immediately without reload (BUG-020)
        await page.click('#logoutBtn');
        await page.waitFor(() => Boolean(document.querySelector('#confirmLogoutActionBtn')), 3000, 100);
        await page.click('#confirmLogoutActionBtn');
        await page.waitFor(() => !window.appApi?.getAuth?.(), 6000, 150);
        await sleep(450);
        const accAfterLogout = await page.eval(() => ({
          modeNote: document.getElementById('hallModeNote')?.innerText?.trim() || '',
          resetDemoHidden: Boolean(document.getElementById('resetDemoProgBtn')?.hidden),
          nameText: document.getElementById('accountDisplayName')?.innerText?.trim() || ''
        }));
        assert(/Chế độ Demo/i.test(accAfterLogout.modeNote), `Account mode note did not reset on logout: ${accAfterLogout.modeNote}`);
        assert(accAfterLogout.resetDemoHidden === false, '#resetDemoProgBtn should become visible in Demo mode after logout');
        report.checks.account = { accInit, treeCheck, spellCheck, chapterCount, accAfterLogout };

        // Log back in as u1 for Quiz + Minigame SQL flows
        await loginAs(page, state.user1.username, state.user1.password);

        // B3. Quiz: 3 active sets, no "testing", HTTP 500 error preserves answer & recovers, 5/5 completes -> RPG Toast
        await page.goto(`${BASE}/app/quiz`, 1200);
        const quizIntro = await page.eval(() => {
          const opts = Array.from(document.querySelectorAll('#quizMount [data-quiz-set]')).map((b) => ({
            id: b.dataset.quizSet,
            title: b.querySelector('strong')?.innerText?.trim() || ''
          }));
          const activeNav = Array.from(document.querySelectorAll('#mainNavLinks a.is-active')).map((a) => a.getAttribute('href'));
          return { opts, activeNav };
        });
        assert(quizIntro.opts.length === 3, `Expected 3 active Quiz sets, got ${quizIntro.opts.length}: ${JSON.stringify(quizIntro.opts)}`);
        assert(quizIntro.opts.every((o) => !/for testing/i.test(o.title)), 'Placeholder title still present in Quiz sets');

        await page.click('[data-quiz-start]');
        await page.waitFor(() => Boolean(document.querySelector('#quizMount .choice-btn')), 6000, 100);

        // Inject 500 on first submit attempt to verify recovery without losing choice
        await page.enableIntercept(async (p) => {
          if (p.request.method === 'POST' && p.request.url.includes('/api/v1/quiz/sessions/') && p.request.url.includes('/submit')) {
            await page.send('Fetch.fulfillRequest', {
              requestId: p.requestId,
              responseCode: 500,
              responseHeaders: [{ name: 'content-type', value: 'application/json' }],
              body: Buffer.from(JSON.stringify({ success: false, message: 'QA 500 injected' })).toString('base64')
            });
            return true;
          }
          return false;
        });

        await page.click('#quizMount .choice-btn[data-choice="0"]');
        await page.click('[data-quiz-confirm]');
        await page.waitFor(() => Boolean(document.querySelector('[data-quiz-submit-error]')), 5000, 100);
        const keptChoice = await page.eval(() => ({
          errText: document.querySelector('[data-quiz-submit-error]')?.innerText?.trim() || '',
          choice0Pressed: document.querySelector('.choice-btn[data-choice="0"]')?.getAttribute('aria-pressed')
        }));
        assert(keptChoice.choice0Pressed === 'true', 'Selected choice lost after 500 error');
        await page.disableIntercept();

        // Now complete Q1..Q5 cleanly
        for (let qi = 0; qi < 5; qi++) {
          if (qi > 0) {
            await page.waitFor(() => Boolean(document.querySelector('#quizMount .choice-btn[data-choice="0"]')), 4000, 100);
            await page.click('#quizMount .choice-btn[data-choice="0"]');
          }
          await page.click('[data-quiz-confirm]');
          if (qi < 4) {
            await page.waitFor(() => Boolean(document.querySelector('[data-quiz-next]')), 6000, 100);
            await page.click('[data-quiz-next]');
          } else {
            await page.waitFor(() => Boolean(document.querySelector('[data-quiz-restart]')), 6000, 100);
          }
        }
        await sleep(500);
        const quizDone = await page.eval(() => ({
          toastText: document.querySelector('.rpg-toast')?.innerText?.trim() || '',
          summaryText: document.getElementById('quizMount')?.innerText?.slice(0, 300) || '',
          userXp: window.appApi?.getAuth?.()?.xpTotal ?? null
        }));
        assert(quizDone.toastText.length > 0, 'Expected RPG XP Toast upon completing SQL Quiz');
        report.checks.quiz = { optsCount: quizIntro.opts.length, keptChoice, quizDone };

        // B4. Lite Games: Memory, Speed Math, Code Puzzle
        // Memory: nav fix + play to finish + reset timer & moves
        await page.goto(`${BASE}/app/memory`, 900);
        const memNav = await page.eval(() => Array.from(document.querySelectorAll('#mainNavLinks a.is-active')).map((a) => a.getAttribute('href')));
        assert(memNav.every((h) => !h.includes('/app/quiz')), `Memory had wrong Quiz active nav: ${JSON.stringify(memNav)}`);

        const tileCount = await page.eval(() => document.querySelectorAll('#memoryMount .memory-tile').length);
        const seenValues = new Map();
        const unmatched = Array.from({ length: tileCount }, (_, i) => i);
        let guard = 0;
        while (guard++ < 30) {
          const isDone = await page.eval(() => /Hoàn thành/i.test(document.getElementById('memoryState')?.innerText || ''));
          if (isDone) break;
          // pick two indices we already know form a pair
          let pair = null;
          for (const [val, idxs] of seenValues.entries()) {
            if (idxs.length >= 2) { pair = [idxs[0], idxs[1], val]; break; }
          }
          if (pair) {
            await page.click(`#memoryMount .memory-tile[data-index="${pair[0]}"]`);
            await sleep(80);
            await page.click(`#memoryMount .memory-tile[data-index="${pair[1]}"]`);
            seenValues.delete(pair[2]);
            await page.waitFor(() => document.querySelectorAll('#memoryMount .memory-tile.is-open').length === 0, 1500, 50);
          } else {
            const idxA = unmatched.shift();
            if (idxA === undefined) break;
            await page.click(`#memoryMount .memory-tile[data-index="${idxA}"]`);
            await sleep(80);
            const valA = await page.eval((i) => document.querySelector(`#memoryMount .memory-tile[data-index="${i}"]`)?.innerText?.trim() || '', idxA);
            if (!seenValues.has(valA)) seenValues.set(valA, []);
            seenValues.get(valA).push(idxA);
            if (seenValues.get(valA).length >= 2) {
              const pairIdx = seenValues.get(valA).find((i) => i !== idxA);
              await page.click(`#memoryMount .memory-tile[data-index="${pairIdx}"]`);
              seenValues.delete(valA);
              await page.waitFor(() => document.querySelectorAll('#memoryMount .memory-tile.is-open').length === 0, 1500, 50);
            } else {
              const idxB = unmatched.shift();
              if (idxB === undefined) break;
              await page.click(`#memoryMount .memory-tile[data-index="${idxB}"]`);
              await sleep(80);
              const valB = await page.eval((i) => document.querySelector(`#memoryMount .memory-tile[data-index="${i}"]`)?.innerText?.trim() || '', idxB);
              if (valB === valA) {
                seenValues.delete(valA);
              } else {
                if (!seenValues.has(valB)) seenValues.set(valB, []);
                seenValues.get(valB).push(idxB);
              }
              await page.waitFor(() => document.querySelectorAll('#memoryMount .memory-tile.is-open').length === 0, 1500, 50);
            }
          }
        }
        const memFinished = await page.eval(() => ({
          state: document.getElementById('memoryState')?.innerText?.trim(),
          timer: document.getElementById('memoryTimer')?.innerText?.trim(),
          moves: document.getElementById('memoryMoves')?.innerText?.trim()
        }));
        assert(/Hoàn thành/i.test(memFinished.state), `Memory did not finish: ${JSON.stringify(memFinished)}`);
        await page.click('#memoryResetBtn');
        await sleep(200);
        const memAfterReset = await page.eval(() => ({
          timer: document.getElementById('memoryTimer')?.innerText?.trim(),
          moves: document.getElementById('memoryMoves')?.innerText?.trim()
        }));
        assert(memAfterReset.moves === '0' && memAfterReset.timer === '00:00', `Memory reset failed: ${JSON.stringify(memAfterReset)}`);
        report.checks.memory = { memNav, memFinished, memAfterReset };

        // Speed Math: nav fix + blank rejection + label a11y + solve 1 + countdown 0 -> Replay
        await page.goto(`${BASE}/app/speed-math`, 900);
        const mathNav = await page.eval(() => Array.from(document.querySelectorAll('#mainNavLinks a.is-active')).map((a) => a.getAttribute('href')));
        assert(mathNav.every((h) => !h.includes('/app/quiz')), `Speed Math had wrong Quiz active nav: ${JSON.stringify(mathNav)}`);
        const hasMathLabel = await page.eval(() => Boolean(document.querySelector('#mathAnswer')?.getAttribute('aria-label')));
        assert(hasMathLabel, '#mathAnswer missing aria-label');
        await page.click('#mathSubmit');
        await sleep(150);
        const blankNote = await page.eval(() => ({
          note: document.getElementById('mathNote')?.innerText?.trim() || '',
          score: document.getElementById('mathScore')?.innerText?.trim() || ''
        }));
        assert(/nhập/i.test(blankNote.note) && blankNote.score === '0', `Blank submit wasn't cleanly rejected: ${JSON.stringify(blankNote)}`);
        // Solve 1 real equation before waiting for timer expiration
        const solvedMath = await page.eval(() => {
          const eqText = document.querySelector('#mathMount .math-eq, #mathMount')?.innerText || '';
          const m = eqText.match(/(\d+)\s*([+\-*×÷/])\s*(\d+)/);
          if (!m) return null;
          const a = Number(m[1]), op = m[2], b = Number(m[3]);
          const ans = op === '+' ? a + b : (op === '-' ? a - b : a * b);
          return { eq: m[0], ans: String(ans) };
        });
        assert(solvedMath, 'Could not read math equation on Speed Math');
        await page.fill('#mathAnswer', solvedMath.ans);
        await page.click('#mathSubmit');
        await sleep(200);
        const afterSolveScore = await page.eval(() => Number(document.getElementById('mathScore')?.innerText?.trim() || '0'));
        assert(afterSolveScore > 0, `Speed Math score did not increment after solving ${solvedMath.eq}=${solvedMath.ans}`);
        // Wait for real 45s timer to complete -> Replay!
        await page.waitFor(() => Boolean(document.getElementById('mathReplayBtn')), 49000, 500);
        await page.click('#mathReplayBtn');
        await sleep(200);
        const mathReplayed = await page.eval(() => ({
          score: document.getElementById('mathScore')?.innerText?.trim(),
          timer: document.getElementById('mathTimer')?.innerText?.trim()
        }));
        assert(mathReplayed.score === '0', `Math replay did not reset score: ${JSON.stringify(mathReplayed)}`);
        report.checks.speedMath = { mathNav, hasMathLabel, blankNote, afterSolveScore, mathReplayed };

        // Code Puzzle: nav fix + initial 1/5 + no pre-spoiler + complete all 5 + replay
        await page.goto(`${BASE}/app/code-puzzle`, 900);
        const puzzleNav = await page.eval(() => Array.from(document.querySelectorAll('#mainNavLinks a.is-active')).map((a) => a.getAttribute('href')));
        assert(puzzleNav.every((h) => !h.includes('/app/quiz')), `Code Puzzle had wrong Quiz active nav: ${JSON.stringify(puzzleNav)}`);
        const puzzleInit = await page.eval(() => ({
          progress: document.getElementById('codePuzzleProgress')?.innerText?.trim(),
          note: document.getElementById('codePuzzleNote')?.innerText?.trim()
        }));
        assert(puzzleInit.progress === '1 / 5', `Expected 1 / 5 initial progress, got ${puzzleInit.progress}`);
        assert(!/Biến|tham chiếu|scope|Promise|setTimeout/i.test(puzzleInit.note) && /chọn kết quả in ra chính xác/i.test(puzzleInit.note), `Code puzzle pre-spoiled explanation: ${puzzleInit.note}`);
        for (let pi = 0; pi < 5; pi++) {
          await page.waitFor(() => Boolean(document.querySelector('#codePuzzleMount .choice-btn[data-choice="0"]:not(:disabled)')), 4000, 100);
          await page.click('#codePuzzleMount .choice-btn[data-choice="0"]');
          await sleep(1100);
        }
        await page.waitFor(() => Boolean(document.getElementById('codePuzzleReplayBtn')), 4000, 100);
        const puzzleDoneProgress = await page.eval(() => document.getElementById('codePuzzleProgress')?.innerText?.trim());
        await page.click('#codePuzzleReplayBtn');
        await sleep(200);
        const puzzleAfterReplay = await page.eval(() => document.getElementById('codePuzzleProgress')?.innerText?.trim());
        assert(puzzleAfterReplay === '1 / 5', `Code puzzle replay reset failed: ${puzzleAfterReplay}`);
        report.checks.codePuzzle = { puzzleNav, puzzleInit, puzzleDoneProgress, puzzleAfterReplay };

        // B5. Minigame: no #themeToggleBtn, deterministic boss, modal Esc/focus-trap/return, wrong core 0->1, word submit, skill cast, above-the-fold, finish toast -> SQL
        await page.goto(`${BASE}/app/minigame?qa=1`, 1700);
        const mgInit = await page.eval(() => {
          const hooks = window.__LEX_RAID_TEST_HOOKS__;
          const hasThemeBtn = Boolean(document.getElementById('themeToggleBtn'));
          const bossName = document.getElementById('bossName')?.innerText?.trim() || '';
          const guessRect = document.getElementById('guessCoreBtn')?.getBoundingClientRect();
          return {
            hasThemeBtn,
            bossName,
            backendMode: hooks?.isBackendMode?.() || false,
            playMode: hooks?.getPlayMode?.() || null,
            guessBtnBottom: guessRect ? Math.round(guessRect.bottom) : null
          };
        });
        assert(!mgInit.hasThemeBtn, '#themeToggleBtn must NOT exist on /app/minigame');
        assert(mgInit.backendMode === true, 'Minigame should boot in backendMode when logged in');
        assert(mgInit.guessBtnBottom !== null && mgInit.guessBtnBottom <= 860, `Guess Core button not above fold (bottom=${mgInit.guessBtnBottom})`);
        await page.screenshot('screenshots/after_minigame_1366.png');

        // Modal WCAG Escape + Tab trap + focus return
        await page.click('#bossInfoBtn');
        await page.waitFor(() => document.getElementById('bossInfoModal')?.classList.contains('is-open'), 2500, 80);
        const modalRole = await page.eval(() => ({
          role: document.getElementById('bossInfoModal')?.getAttribute('role'),
          ariaModal: document.getElementById('bossInfoModal')?.getAttribute('aria-modal')
        }));
        await page.pressKey('Tab');
        await sleep(80);
        const focusInsideModal = await page.eval(() => Boolean(document.getElementById('bossInfoModal')?.contains(document.activeElement)));
        await page.pressKey('Escape');
        await page.waitFor(() => !document.getElementById('bossInfoModal')?.classList.contains('is-open'), 2500, 80);
        const returnedFocusId = await page.eval(() => document.activeElement?.id || null);
        assert(modalRole.role === 'dialog' && modalRole.ariaModal === 'true', `Missing dialog ARIA attrs: ${JSON.stringify(modalRole)}`);
        assert(focusInsideModal, 'Focus escaped modal on Tab');
        assert(returnedFocusId === 'bossInfoBtn', `Focus did not return to #bossInfoBtn on Escape, got ${returnedFocusId}`);

        // Find and click a valid word on the 5x5 board to deal damage + earn mana
        const wordPick = await page.eval(() => {
          const hooks = window.__LEX_RAID_TEST_HOOKS__;
          const board = hooks.getBoard();
          return { board, core: hooks.getActiveCoreWord() };
        });
        const bestPath = await page.eval((fnSrc) => {
          const fn = eval(`(${fnSrc})`);
          const hooks = window.__LEX_RAID_TEST_HOOKS__;
          return fn(hooks.getBoard(), (w) => hooks.isValidWord(w));
        }, findAdjacentWordPath.toString());
        assert(bestPath && bestPath.path.length >= 3, 'Could not find a 3+ letter valid word on Stage 1 board');
        for (const cell of bestPath.path) {
          await page.click(`#boardGrid .board-tile[data-row="${cell.row}"][data-col="${cell.col}"]`);
          await sleep(60);
        }
        await page.click('#submitWordBtn');
        await page.waitFor(() => !window.__LEX_RAID_TEST_HOOKS__.isSubmitting(), 6000, 100);
        await sleep(500);
        const afterWord = await page.eval(() => ({
          score: window.__LEX_RAID_TEST_HOOKS__.getScore(),
          mana: window.__LEX_RAID_TEST_HOOKS__.getSkillState()?.previewMana,
          bossHp: window.__LEX_RAID_TEST_HOOKS__.getBossHp(),
          bossShield: window.__LEX_RAID_TEST_HOOKS__.getBossShield()
        }));
        assert(afterWord.score > 0, `Word submit '${bestPath.word}' did not increase score`);

        // Wrong core word guess -> coreGuess must STAY 0 (BUG-005 guard), turn advances & boss counterattacks
        const beforeWrongGuess = await page.eval(() => ({
          turn: window.__LEX_RAID_TEST_HOOKS__.getTurn(),
          playerHp: window.__LEX_RAID_TEST_HOOKS__.getPlayerHp()
        }));
        await page.click('#clearPathBtn').catch(() => {});
        const wrongCells = [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 0, col: 2 }];
        for (const c of wrongCells) {
          await page.click(`#boardGrid .board-tile[data-row="${c.row}"][data-col="${c.col}"]`);
          await sleep(60);
        }
        await page.click('#guessCoreBtn');
        await page.waitFor(() => !window.__LEX_RAID_TEST_HOOKS__.isSubmitting(), 6000, 100);
        await sleep(450);
        const wrongGuessAfter = await page.eval(() => ({
          coreGuess: document.getElementById('coreGuessValue')?.innerText?.trim(),
          turn: window.__LEX_RAID_TEST_HOOKS__.getTurn(),
          playerHp: window.__LEX_RAID_TEST_HOOKS__.getPlayerHp(),
          status: document.getElementById('raidStatus')?.innerText?.trim() || ''
        }));
        assert(wrongGuessAfter.coreGuess === '0', `Wrong core guess must NOT increment coreGuess: got ${wrongGuessAfter.coreGuess}`);
        assert(wrongGuessAfter.turn > beforeWrongGuess.turn, `Wrong core guess must advance turn: ${beforeWrongGuess.turn} -> ${wrongGuessAfter.turn}`);
        const coreGuessAfter = wrongGuessAfter;

        // Cast an eligible skill in #knightSkillBar if ready, or wait animations then cast
        await page.waitFor(() => !window.__LEX_RAID_TEST_HOOKS__.isAnimationBusy(), 6000, 150);
        await page.waitFor(() => Boolean(document.querySelector('#knightSkillBar [data-skill-id]:not([disabled])')), 4000, 100).catch(() => null);
        const readySkillId = await page.eval(() => {
          const btn = document.querySelector('#knightSkillBar [data-skill-id]:not([disabled])');
          return btn?.dataset?.skillId || null;
        });
        let skillCastInfo = { cast: false };
        if (readySkillId) {
          await page.click(`#knightSkillBar [data-skill-id="${readySkillId}"]`);
          await sleep(1100);
          skillCastInfo = {
            cast: true,
            skillId: readySkillId,
            manaAfter: await page.eval(() => window.__LEX_RAID_TEST_HOOKS__.getSkillState()?.previewMana),
            cooldowns: await page.eval(() => window.__LEX_RAID_TEST_HOOKS__.getSkillState()?.cooldowns)
          };
        }

        // Finish battle -> verify /finish returns XP/Coins & RPG Toast (if xpEarned > 0)
        await page.click('#finishBattleBtn');
        await page.waitFor(() => window.__LEX_RAID_TEST_HOOKS__.isFinished(), 6000, 100);
        await sleep(600);
        const finishInfo = await page.eval(() => ({
          xpVal: document.getElementById('finishXpVal')?.innerText?.trim(),
          coinsVal: document.getElementById('finishCoinsVal')?.innerText?.trim(),
          scoreVal: document.getElementById('finishScoreVal')?.innerText?.trim(),
          toastTexts: Array.from(document.querySelectorAll('.rpg-toast')).map((t) => t.innerText.trim())
        }));
        assert(finishInfo.toastTexts.length > 0, `Expected RPG XP Toast on Lex Raid finish, got none: ${JSON.stringify(finishInfo)}`);

        // BUG-024 Stale response guard: start new session, clearAuth during in-flight /finish -> auth stays null
        await page.goto(`${BASE}/app/minigame?qa=1`, 1400);
        let delayedFinishIntercepted = false;
        await page.enableIntercept(async (p) => {
          if (p.request.method === 'POST' && p.request.url.includes('/api/v1/lex-raid/sessions/') && p.request.url.includes('/finish')) {
            delayedFinishIntercepted = true;
            await sleep(350);
          }
          return false;
        });
        await page.click('#finishBattleBtn');
        await sleep(120);
        await page.eval(() => window.appApi.clearAuth());
        await sleep(600);
        await page.disableIntercept();
        const staleGuardOk = await page.eval(() => ({
          authAfterClear: window.appApi.getAuth(),
          toastCount: document.querySelectorAll('.rpg-toast').length
        }));
        assert(staleGuardOk.authAfterClear === null, 'Stale finishBattle response resurrected auth state!');

        // Re-login & check Stage 6 Practice + deterministic boss
        await loginAs(page, state.user1.username, state.user1.password);
        await page.goto(`${BASE}/app/minigame?qa=1&mode=practice&stageId=6`, 1400);
        const stage6 = await page.eval(() => ({
          playMode: window.__LEX_RAID_TEST_HOOKS__?.getPlayMode?.(),
          title: document.getElementById('stageTitle')?.innerText?.trim(),
          bossName: document.getElementById('bossName')?.innerText?.trim()
        }));
        assert(stage6.playMode === 'practice', `Expected practice mode on Stage 6, got ${stage6.playMode}`);

        // Reload Stage 1 once to double-check deterministic boss name (BUG-019)
        await page.goto(`${BASE}/app/minigame?qa=1`, 1200);
        const bossReloadName = await page.eval(() => document.getElementById('bossName')?.innerText?.trim() || '');
        assert(bossReloadName === mgInit.bossName, `Boss changed randomly across reload: ${mgInit.bossName} -> ${bossReloadName}`);

        report.checks.minigame = {
          mgInit,
          bossReloadName,
          modalChecks: { ...modalRole, focusInsideModal, returnedFocusId },
          bestWord: bestPath.word,
          afterWord,
          coreGuessAfter,
          skillCastInfo,
          finishInfo,
          staleGuard: { delayedFinishIntercepted, ...staleGuardOk },
          stage6
        };
      } finally {
        await page.close();
      }
    }

    // --- C. 9-Route Desktop Perf + A11y Audit (1366x860) ---
    const ROUTES = [
      { key: 'home', path: '/app/home' },
      { key: 'auth', path: '/app/auth' },
      { key: 'account', path: '/app/account' },
      { key: 'volcard', path: '/app/volcard' },
      { key: 'quiz', path: '/app/quiz' },
      { key: 'memory', path: '/app/memory' },
      { key: 'speed-math', path: '/app/speed-math' },
      { key: 'code-puzzle', path: '/app/code-puzzle' },
      { key: 'minigame', path: '/app/minigame?qa=1' }
    ];
    for (const r of ROUTES) {
      const page = await chrome.newContext({ outRoot: OUT_ROOT });
      try {
        await page.setViewport(1366, 860, false);
        await page.goto(`${BASE}${r.path}`, 1500);
        const perf = await page.eval(() => {
          const nav = performance.getEntriesByType('navigation')[0];
          const res = performance.getEntriesByType('resource');
          const transferBytes = res.reduce((acc, e) => acc + (e.transferSize || e.encodedBodySize || 0), 0);
          const phaserReqs = res.filter((e) => e.name.includes('phaser')).map((e) => ({ name: e.name, transfer: e.transferSize || e.encodedBodySize || 0 }));
          const logoReqs = res.filter((e) => e.name.includes('logo-mark')).length;
          return {
            lcpMs: window.__QA_PERF__?.lcp ?? null,
            cls: Number((window.__QA_PERF__?.cls ?? 0).toFixed(4)),
            longTasks: (window.__QA_PERF__?.longTasks || []).length,
            inpMax: window.__QA_PERF__?.inpMax ?? 0,
            domInteractiveMs: nav ? Math.round(nav.domInteractive) : null,
            loadEventMs: nav ? Math.round(nav.loadEventEnd) : null,
            requestCount: res.length,
            transferKB: Number((transferBytes / 1024).toFixed(1)),
            phaserReqs,
            logoReqs,
            heapMB: performance.memory ? Number((performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(2)) : null
          };
        });
        const a11yDom = await page.eval(() => {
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
          return { lang: document.documentElement.lang, unnamedBtns, unlabeledInputs, headings, skips, dupIds };
        });
        const axTree = await page.send('Accessibility.getFullAXTree', { depth: 3 }).catch(() => ({ nodes: [] }));
        report.routes[r.key] = { ...perf, axNodes: (axTree.nodes || []).length, consoleErrors: page.consoleErrors.length, pageExceptions: page.pageExceptions.length };
        report.a11y[r.key] = a11yDom;
        if (r.key === 'home') await page.screenshot('screenshots/after_home_1366.png');
        if (r.key === 'account') await page.screenshot('screenshots/after_account_1366.png');
        if (r.key === 'minigame') {
          await page.captureTrace('traces/after_minigame_load.json', async () => {
            await page.goto(`${BASE}${r.path}`, 1200);
          });
        }
      } finally {
        await page.close();
      }
    }

    // --- D. 9-Viewport Matrix (Responsive Clipping + Small Targets) ---
    const VIEWPORTS = [
      { w: 320, h: 568, mobile: true },
      { w: 360, h: 800, mobile: true },
      { w: 375, h: 812, mobile: true },
      { w: 390, h: 844, mobile: true },
      { w: 430, h: 932, mobile: true },
      { w: 768, h: 1024, mobile: true },
      { w: 1024, h: 768, mobile: false },
      { w: 1366, h: 860, mobile: false },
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
        const page = await chrome.newContext({ outRoot: OUT_ROOT });
        try {
          await page.setViewport(vp.w, vp.h, vp.mobile);
          await page.goto(`${BASE}${r.path}`, 1100);
          const m = await page.eval(() => {
            const vw = window.innerWidth;
            const overflow = document.documentElement.scrollWidth - vw;
            let smallTargets = 0;
            let clipped = 0;
            for (const el of document.querySelectorAll('a,button,input,select,textarea,[role="button"],.skill-chip,.hero-class-chip')) {
              const st = getComputedStyle(el);
              if (st.display === 'none' || st.visibility === 'hidden') continue;
              const rect = el.getBoundingClientRect();
              if (rect.width <= 0 || rect.height <= 0) continue;
              if (rect.width < 40 || rect.height < 40) smallTargets++;
              if (rect.right > vw + 2 || rect.left < -2) clipped++;
            }
            return { overflow, smallTargets, clipped };
          });
          report.viewports[`${r.key}_${vp.w}x${vp.h}`] = m;
          if (vp.w === 320 && (r.key === 'home' || r.key === 'minigame')) {
            await page.screenshot(`screenshots/after_${r.key}_320x568.png`);
          }
          if (vp.w === 390 && r.key === 'minigame') {
            await page.screenshot('screenshots/after_minigame_390x844.png');
          }
        } finally {
          await page.close();
        }
      }
    }
  } finally {
    await chrome.dispose();
  }

  // --- E. Microsoft Edge Cross-Browser Smoke ---
  const edge = await launchBrowser('edge');
  try {
    for (const r of ['/app/home', '/app/volcard', '/app/quiz', '/app/account', '/app/minigame?qa=1']) {
      const page = await edge.newContext({ outRoot: OUT_ROOT });
      try {
        await page.setViewport(1366, 860, false);
        await page.goto(`${BASE}${r}`, 1300);
        const snap = await page.eval(() => ({
          overflow: document.documentElement.scrollWidth - window.innerWidth,
          title: document.title,
          h1: document.querySelector('h1')?.innerText?.trim() || null
        }));
        report.edge[r] = {
          ...snap,
          consoleErrors: page.consoleErrors.length,
          pageExceptions: page.pageExceptions.length
        };
      } finally {
        await page.close();
      }
    }
  } finally {
    await edge.dispose();
  }

  fs.mkdirSync(path.join(OUT_ROOT, 'logs'), { recursive: true });
  fs.writeFileSync(path.join(OUT_ROOT, 'logs/p4_browser_report.json'), JSON.stringify(report, null, 2));

  // Verify zero A11y regressions on key automated checks
  const a11yFailures = [];
  for (const [k, a] of Object.entries(report.a11y)) {
    if (a.unnamedBtns.length || a.unlabeledInputs.length || a.skips.length || a.dupIds.length) {
      a11yFailures.push({ route: k, ...a });
    }
  }
  if (report.routes.volcard && report.a11y.volcard.headings[0] !== 1) {
    a11yFailures.push({ route: 'volcard', reason: `First heading is h${report.a11y.volcard.headings[0]} instead of h1` });
  }
  const clippedFailures = Object.entries(report.viewports).filter(([, v]) => v.clipped > 0 || v.overflow > 0);
  if (a11yFailures.length || clippedFailures.length) {
    console.error('A11Y_OR_CLIP_ISSUES', JSON.stringify({ a11yFailures, clippedFailures }, null, 2));
    process.exitCode = 2;
  } else {
    console.log('PHASE2_ALL_GREEN');
  }
}

if (PHASE === 'phase1') {
  await runPhase1();
} else if (PHASE === 'phase2') {
  await runPhase2();
} else {
  await runPhase1();
  await runPhase2();
}
