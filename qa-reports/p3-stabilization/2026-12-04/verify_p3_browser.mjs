import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { launchBrowser, sleep } from '../../full-product-audit/2026-12-04/cdp_lib.mjs';

const BASE_URL = process.env.QA_BASE_URL || 'http://127.0.0.1:18090';
const PHASE = process.argv.includes('--phase=1') ? '1' : '2';
const OUT_ROOT = path.resolve('qa-reports/p3-stabilization/2026-12-04');
const LOG_DIR = path.join(OUT_ROOT, 'logs');
const STATE_FILE = process.env.QA_STATE_FILE || path.join(os.tmpdir(), 'glp_p3_qa_session_state.json');

fs.mkdirSync(LOG_DIR, { recursive: true });
fs.mkdirSync(path.join(OUT_ROOT, 'screenshots'), { recursive: true });

function recordResult(results, id, status, details) {
  results.push({ id, status, details, ts: new Date().toISOString() });
  console.log(`[${status}] ${id}: ${JSON.stringify(details)}`);
}

async function loginViaUi(page, usernameOrEmail, password) {
  await page.goto(`${BASE_URL}/app/auth`, 1000);
  await page.click('#loginTab');
  await page.fill('#loginUsernameOrEmail', usernameOrEmail);
  await page.fill('#loginPassword', password);
  await page.click('#loginForm button[type="submit"]');
}

async function runPhase1() {
  const results = [];
  const chrome = await launchBrowser('chrome');
  const page = await chrome.newContext({ outRoot: OUT_ROOT });

  try {
    const suffix = Date.now();
    const user1 = {
      username: `p3qa_${suffix}`,
      email: `p3qa_${suffix}@test.local`,
      password: `P3QaPass!${String(suffix).slice(-4)}`,
      displayName: `P3 Hero ${String(suffix).slice(-4)}`
    };
    const user2Ban = {
      username: `p3ban_${suffix}`,
      email: `p3ban_${suffix}@test.local`,
      password: `P3BanPass!${String(suffix).slice(-4)}`,
      displayName: `P3 Banned ${String(suffix).slice(-4)}`
    };

    // 1. Register active test user via browser Auth form (#registerForm)
    await page.goto(`${BASE_URL}/app/auth`, 1100);
    await page.click('#registerTab');
    await page.fill('#registerDisplayName', user1.displayName);
    await page.fill('#registerUsername', user1.username);
    await page.fill('#registerEmail', user1.email);
    await page.fill('#registerPassword', user1.password);
    await page.fill('#registerConfirmPassword', user1.password);
    await page.click('#registerForm button[type="submit"]');

    await page.waitFor(() => {
      try {
        const raw = localStorage.getItem('glp.auth');
        return Boolean(raw && JSON.parse(raw)?.accessToken && location.pathname.includes('home'));
      } catch { return false; }
    }, 10000);
    await sleep(900);

    const auth1 = await page.eval(() => JSON.parse(localStorage.getItem('glp.auth')));
    const navText1 = await page.eval(() => document.getElementById('navUserArea')?.innerText || '');
    assert.ok(auth1?.accessToken, 'User 1 must receive JWT');
    assert.ok(auth1?.userId > 0, 'User 1 must have DB userId');
    await page.screenshot('screenshots/01_home_logged_in.png', false);
    recordResult(results, 'E2E-REG-HOME', 'PASS', { userId: auth1.userId, navText: navText1.trim() });

    // 2. Real Logout via UI popup + verify Authorization Bearer header sent + replay 401 BEFORE restart
    const logoutModalBtn = await page.eval(() => Boolean(document.querySelector('#navUserArea [data-logout-btn], #navUserArea button')));
    assert.ok(logoutModalBtn, 'Navbar must expose logout button when logged in');

    // Intercept outgoing request details from Fetch to inspect Authorization header on /logout
    let logoutSentBearer = false;
    await page.enableIntercept(async (reqPaused) => {
      if (reqPaused.request.url.includes('/api/v1/auth/logout')) {
        const authHdr = Object.entries(reqPaused.request.headers || {})
          .find(([k]) => k.toLowerCase() === 'authorization')?.[1] || '';
        logoutSentBearer = authHdr.startsWith('Bearer ') && authHdr.length > 20;
      }
      await page.send('Fetch.continueRequest', { requestId: reqPaused.requestId });
    });

    await page.eval(() => window.appApi.logout({ redirectTo: '/app/auth' }));
    await page.waitFor(() => !localStorage.getItem('glp.auth') && location.pathname.includes('auth'), 8000);
    await page.disableIntercept();
    await sleep(400);

    assert.equal(logoutSentBearer, true, 'BUG-003 frontend: POST /api/v1/auth/logout MUST send Authorization: Bearer');

    // Replay logged-out JWT against protected endpoints
    const replayStatus = await page.eval(async (tok) => {
      const r1 = await fetch('/api/v1/auth/me', { headers: { Authorization: `Bearer ${tok}` } });
      const r2 = await fetch('/api/v1/progression', { headers: { Authorization: `Bearer ${tok}` } });
      return { me: r1.status, progression: r2.status };
    }, auth1.accessToken);
    assert.equal(replayStatus.me, 401, 'Replaying logged-out token on /auth/me must return 401');
    assert.equal(replayStatus.progression, 401, 'Replaying logged-out token on /progression must return 401');
    recordResult(results, 'BUG-003-PRE-RESTART', 'PASS', { logoutSentBearer, replayStatus });

    // 3. Register second user via API so PowerShell can set status='BANNED' before Boot restart
    const banReg = await page.eval(async (u) => {
      const r = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(u)
      });
      return { status: r.status, json: await r.json() };
    }, user2Ban);
    assert.equal(banReg.status, 201);
    const tokenBan = banReg.json?.data?.accessToken;
    const userBanId = banReg.json?.data?.userId;
    assert.ok(tokenBan && userBanId);

    fs.writeFileSync(STATE_FILE, JSON.stringify({
      user1: { ...user1, userId: auth1.userId, loggedOutToken: auth1.accessToken },
      user2Ban: { ...user2Ban, userId: userBanId, preBanToken: tokenBan },
      phase1Results: results,
      phase1ConsoleErrors: page.consoleErrors,
      phase1Exceptions: page.pageExceptions
    }, null, 2));
  } finally {
    await chrome.dispose();
  }
}

async function runPhase2() {
  const saved = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  const results = [...(saved.phase1Results || [])];
  const chrome = await launchBrowser('chrome');
  const page = await chrome.newContext({ outRoot: OUT_ROOT });

  try {
    await page.goto(`${BASE_URL}/app/auth`, 900);

    // 1. BUG-003 POST-RESTART PERSISTENCE: old logged-out token STILL fails 401 after backend restart!
    const postRestartReplay = await page.eval(async (tok) => {
      const r1 = await fetch('/api/v1/auth/me', { headers: { Authorization: `Bearer ${tok}` } });
      const r2 = await fetch('/api/v1/progression', { headers: { Authorization: `Bearer ${tok}` } });
      return { me: r1.status, progression: r2.status };
    }, saved.user1.loggedOutToken);
    assert.equal(postRestartReplay.me, 401, 'Logged-out JWT MUST remain 401 after backend restart');
    assert.equal(postRestartReplay.progression, 401, 'Logged-out JWT MUST remain 401 on /progression after restart');
    recordResult(results, 'BUG-003-POST-RESTART', 'PASS', postRestartReplay);

    // 2. BUG-004: BANNED user rejected on UI Login (403, no JWT) & pre-ban JWT blocked (403)
    const preBanCheck = await page.eval(async (tok) => {
      const r = await fetch('/api/v1/auth/me', { headers: { Authorization: `Bearer ${tok}` } });
      const body = await r.json().catch(() => null);
      return { status: r.status, errorCode: body?.errorCode || null };
    }, saved.user2Ban.preBanToken);
    assert.equal(preBanCheck.status, 403, 'Pre-ban JWT for BANNED user must be rejected 403');
    assert.equal(preBanCheck.errorCode, 'ACCOUNT_INACTIVE');

    await loginViaUi(page, saved.user2Ban.username, saved.user2Ban.password);
    await sleep(900);
    const bannedUiState = await page.eval(() => ({
      auth: localStorage.getItem('glp.auth'),
      msg: document.getElementById('authMessage')?.innerText || ''
    }));
    assert.equal(bannedUiState.auth, null, 'BANNED user login must NOT store auth JWT');
    assert.ok(bannedUiState.msg.includes('BANNED') || bannedUiState.msg.includes('khoa'), 'BANNED error message must show in UI');
    await page.screenshot('screenshots/02_auth_banned_blocked.png', false);
    recordResult(results, 'BUG-004-BANNED-UI', 'PASS', { preBanCheck, msg: bannedUiState.msg });

    // 3. Re-login active user1 cleanly for Journey B, C, E regressions
    await loginViaUi(page, saved.user1.username, saved.user1.password);
    await page.waitFor(() => {
      try { return Boolean(JSON.parse(localStorage.getItem('glp.auth') || '{}')?.accessToken && location.pathname.includes('home')); }
      catch { return false; }
    }, 10000);
    await sleep(700);

    // 4. Volcard P2 regression + overflow check
    await page.goto(`${BASE_URL}/app/volcard`, 1200);
    await page.click('#flipBtn');
    await sleep(350);
    const volcardState = await page.eval(() => ({
      word: document.getElementById('flashWord')?.textContent?.trim() || '',
      flipped: document.getElementById('flashCard')?.classList.contains('is-flipped') || false,
      recallVisible: !document.getElementById('volcardRecallBtn')?.hasAttribute('hidden'),
      overflowX: document.documentElement.scrollWidth > window.innerWidth
    }));
    assert.ok(volcardState.word.length > 0 && volcardState.word !== 'Đang tải...', 'Volcard word must load');
    assert.equal(volcardState.flipped, true, 'Volcard flip button must work');
    assert.equal(volcardState.overflowX, false, 'Volcard desktop must have 0 horizontal overflow');
    await page.screenshot('screenshots/03_volcard_desktop.png', false);
    recordResult(results, 'P2-VOLCARD-REGRESSION', 'PASS', volcardState);

    // 5. BUG-006: Quiz 500 error recovery + complete real SQL Quiz for XP reward
    await page.goto(`${BASE_URL}/app/quiz`, 1200);
    let simulated500Count = 0;
    await page.enableIntercept(async (reqPaused) => {
      if (reqPaused.request.url.includes('/api/v1/quiz/sessions/start') && simulated500Count === 0) {
        simulated500Count += 1;
        await page.send('Fetch.fulfillRequest', {
          requestId: reqPaused.requestId,
          responseCode: 500,
          responseHeaders: [{ name: 'Content-Type', value: 'application/json' }],
          body: Buffer.from(JSON.stringify({ success: false, message: 'Simulated Quiz 500 Server Error', data: null })).toString('base64')
        });
        return;
      }
      await page.send('Fetch.continueRequest', { requestId: reqPaused.requestId });
    });

    await page.click('[data-quiz-start]');
    await page.waitFor(() => {
      const btn = document.querySelector('[data-quiz-start]');
      const err = document.querySelector('#quizMount .inline-message[data-tone="danger"]');
      return Boolean(btn && err && !btn.disabled);
    }, 6000);
    await page.disableIntercept();

    const quizRecovered = await page.eval(() => {
      const btn = document.querySelector('[data-quiz-start]');
      const err = document.querySelector('#quizMount .inline-message[data-tone="danger"]')?.innerText || '';
      return { disabled: btn?.disabled, text: btn?.textContent?.trim(), err };
    });
    assert.equal(quizRecovered.disabled, false, 'BUG-006: Quiz Start button MUST re-enable after HTTP 500');
    assert.ok(!quizRecovered.text.includes('Đang khởi tạo'), 'BUG-006: Start button label must restore from Đang khởi tạo...');
    await page.screenshot('screenshots/04_quiz_500_recovered.png', false);
    recordResult(results, 'BUG-006-QUIZ-RECOVERY', 'PASS', quizRecovered);

    // Retry immediately without page reload -> run full real SQL Quiz to completion
    await page.click('[data-quiz-start]');
    await page.waitFor(() => Boolean(document.querySelector('#quizMount .choice-btn')), 8000);
    for (let q = 0; q < 10; q++) {
      const hasChoices = await page.eval(() => Boolean(document.querySelector('#quizMount .choice-btn')));
      if (!hasChoices) break;
      await page.click('#quizMount .choice-btn');
      await page.click('[data-quiz-confirm]');
      await page.waitFor(() => Boolean(document.querySelector('[data-quiz-next], #quizMount .quiz-summary-card')), 6000);
      const hasNext = await page.eval(() => Boolean(document.querySelector('[data-quiz-next]')));
      if (!hasNext) break;
      await page.click('[data-quiz-next]');
      await sleep(300);
    }
    const quizDone = await page.eval(() => ({
      score: document.getElementById('quizScore')?.textContent?.trim(),
      progress: document.getElementById('quizProgress')?.textContent?.trim(),
      hasSummary: Boolean(document.querySelector('#quizMount .quiz-summary-card, #quizMount [data-quiz-restart]')),
      note: document.getElementById('quizNote')?.textContent?.trim() || ''
    }));
    assert.equal(quizDone.hasSummary, true, 'P2-QUIZ-COMPLETE-SQL: Quiz summary card must render upon completion');
    await page.screenshot('screenshots/05_quiz_completed_xp.png', false);
    recordResult(results, 'P2-QUIZ-COMPLETE-SQL', 'PASS', quizDone);

    // 6. BUG-005: Memory Mini-game Timer, State, Matches & Reset
    await page.goto(`${BASE_URL}/app/memory`, 900);
    const memInitial = await page.eval(() => ({
      moves: document.getElementById('memoryMoves')?.textContent?.trim(),
      matches: document.getElementById('memoryMatches')?.textContent?.trim(),
      timer: document.getElementById('memoryTimer')?.textContent?.trim(),
      state: document.getElementById('memoryState')?.textContent?.trim()
    }));
    assert.equal(memInitial.moves, '0');
    assert.equal(memInitial.timer, '00:00');
    assert.equal(memInitial.state, 'Đang chờ');

    await page.eval(() => document.querySelectorAll('#memoryMount .memory-tile')[0]?.click());
    await sleep(150);
    await page.eval(() => document.querySelectorAll('#memoryMount .memory-tile')[1]?.click());
    await sleep(2250);
    const memPlaying = await page.eval(() => ({
      moves: document.getElementById('memoryMoves')?.textContent?.trim(),
      matches: document.getElementById('memoryMatches')?.textContent?.trim(),
      timer: document.getElementById('memoryTimer')?.textContent?.trim(),
      state: document.getElementById('memoryState')?.textContent?.trim()
    }));
    assert.equal(memPlaying.moves, '1');
    assert.notEqual(memPlaying.timer, '00:00', 'BUG-005: Memory timer must tick after play starts');
    assert.ok(memPlaying.state === 'Đang chơi' || memPlaying.state === 'Hoàn thành');
    await page.screenshot('screenshots/06_memory_playing.png', false);

    await page.click('#memoryResetBtn');
    await sleep(300);
    const memAfterReset = await page.eval(() => ({
      moves: document.getElementById('memoryMoves')?.textContent?.trim(),
      matches: document.getElementById('memoryMatches')?.textContent?.trim(),
      timer: document.getElementById('memoryTimer')?.textContent?.trim(),
      state: document.getElementById('memoryState')?.textContent?.trim()
    }));
    assert.equal(memAfterReset.moves, '0', 'BUG-005: Reset must clear moves to 0');
    assert.equal(memAfterReset.timer, '00:00', 'BUG-005: Reset must clear timer to 00:00');
    assert.equal(memAfterReset.state, 'Đang chờ', 'BUG-005: Reset must restore state Đang chờ');
    await page.screenshot('screenshots/07_memory_reset.png', false);
    recordResult(results, 'BUG-005-MEMORY', 'PASS', { memInitial, memPlaying, memAfterReset });

    // 7. BUG-002 locked Campaign Stage 6 honest guard + Practice CTA, then Practice Stage 6
    await page.goto(`${BASE_URL}/app/minigame?qa=1&stageId=6`, 1800);
    const lockedStage6Guard = await page.eval(() => ({
      url: location.href,
      lockedAttempt: window.__LEX_RAID_TEST_HOOKS__?.getLockedStageAttempt?.(),
      statusText: document.getElementById('raidStatus')?.innerText || '',
      hasPracticeLink: Boolean(document.querySelector('#raidStatus a[href*="mode=practice"]'))
    }));
    assert.equal(lockedStage6Guard.lockedAttempt?.requestedStageId, 6, 'Locked Campaign Stage 6 should record requestedStageId=6');
    assert.equal(lockedStage6Guard.hasPracticeLink, true, 'Locked Stage guard should offer one-click Practice Stage 6 link');
    recordResult(results, 'BUG-002-CAMPAIGN-GUARD', 'PASS', lockedStage6Guard);

    // Navigate via /app/minigame?qa=1&stageId=6&mode=practice
    await page.goto(`${BASE_URL}/app/minigame?qa=1&stageId=6&mode=practice`, 2200);
    const raidBoot = await page.eval(() => ({
      url: location.href,
      stageTitle: document.getElementById('stageTitle')?.textContent?.trim(),
      chips: document.getElementById('stageChipRow')?.innerText || '',
      skillBarText: document.getElementById('knightSkillBar')?.innerText || '',
      hasBackendLockedPill: Boolean(document.querySelector('#knightSkillBar .skill-mp-pill--locked')),
      isBackend: window.__LEX_RAID_TEST_HOOKS__?.isBackendMode?.(),
      playMode: window.__LEX_RAID_TEST_HOOKS__?.getPlayMode?.(),
      bossHp: window.__LEX_RAID_TEST_HOOKS__?.getBossHp?.(),
      bossShield: window.__LEX_RAID_TEST_HOOKS__?.getBossShield?.(),
      mana: window.__LEX_RAID_TEST_HOOKS__?.getSkillState?.()?.previewMana,
      heavySlashDisabled: document.querySelector('[data-skill-id="heavy_slash"]')?.disabled
    }));
    assert.ok(raidBoot.url.includes('stageId=6') && raidBoot.url.includes('mode=practice'), 'BUG-002: URL must preserve ?stageId=6&mode=practice');
    assert.equal(raidBoot.stageTitle, 'Lab Abyss', 'BUG-002: Stage 6 title must be Lab Abyss (not Stage 1)');
    assert.equal(raidBoot.isBackend, true, 'Stage 6 Practice must bind real backend SQL session');
    assert.equal(raidBoot.playMode, 'practice', 'Stage 6 Practice mode must activate Practice UI');
    assert.equal(raidBoot.hasBackendLockedPill, false, 'BUG-001: Skill Bar must NOT show Backend Skill Off');
    assert.ok(!raidBoot.skillBarText.includes('LOCK'), 'BUG-001: Skill chips must NOT show LOCK');
    assert.equal(raidBoot.heavySlashDisabled, false, 'BUG-001: Hero skill heavy_slash must be enabled with starting MP');
    await page.screenshot('screenshots/08_minigame_stage6_skills.png', false);
    recordResult(results, 'BUG-002-STAGE6-PRACTICE', 'PASS', raidBoot);

    // 8. BUG-007: Wrong Core Word guess keeps objective 0/1 (not green/1/1)
    await page.eval(() => {
      const tiles = Array.from(document.querySelectorAll('#boardGrid .board-tile'));
      if (tiles.length >= 2) { tiles[0].click(); tiles[1].click(); }
    });
    await sleep(150);
    await page.click('#guessCoreBtn');
    await page.waitFor(() => {
      const txt = document.getElementById('raidStatus')?.innerText || '';
      return txt.includes('chua dung') || txt.includes('Sai') || txt.includes('phản công');
    }, 8000);
    await sleep(400);
    const wrongCoreState = await page.eval(() => {
      const objEl = document.getElementById('objectiveList')?.innerText || '';
      const coreObjDone = Array.from(document.querySelectorAll('#objectiveList .objective-item'))
        .find((el) => el.textContent.toLowerCase().includes('core'))?.classList.contains('is-done') || false;
      return {
        coreGuessValue: document.getElementById('coreGuessValue')?.textContent?.trim(),
        coreObjDone,
        objText: objEl.trim(),
        statusText: document.getElementById('raidStatus')?.innerText?.trim(),
        bossShieldAfterPenalty: window.__LEX_RAID_TEST_HOOKS__?.getBossShield?.()
      };
    });
    assert.equal(wrongCoreState.coreGuessValue, '0', 'BUG-007: Wrong core guess must keep coreGuessValue=0');
    assert.equal(wrongCoreState.coreObjDone, false, 'BUG-007: CORE_GUESS_COUNT objective must NOT be marked done');
    await page.screenshot('screenshots/09_minigame_wrong_core_0of1.png', false);
    recordResult(results, 'BUG-007-WRONG-CORE', 'PASS', wrongCoreState);

    // 9. BUG-001: Cast Hero Skill (heavy_slash) + Shared Elemental Spell (sacred_recovery) via UI clicks -> HTTP 200
    await page.waitFor(() => !window.__LEX_RAID_TEST_HOOKS__?.isAnimationBusy?.() && !window.__LEX_RAID_TEST_HOOKS__?.isSubmitting?.(), 6000);
    const beforeHpShield = await page.eval(() => ({
      hp: window.__LEX_RAID_TEST_HOOKS__?.getBossHp?.(),
      shield: window.__LEX_RAID_TEST_HOOKS__?.getBossShield?.(),
      mana: window.__LEX_RAID_TEST_HOOKS__?.getSkillState?.()?.previewMana
    }));
    await page.click('[data-skill-id="heavy_slash"]');
    await page.waitFor(() => (window.__LEX_RAID_TEST_HOOKS__?.getSkillState?.()?.previewMana ?? 99) < 6, 8000);
    await sleep(500);
    const afterHeroCast = await page.eval(() => ({
      hp: window.__LEX_RAID_TEST_HOOKS__?.getBossHp?.(),
      shield: window.__LEX_RAID_TEST_HOOKS__?.getBossShield?.(),
      mana: window.__LEX_RAID_TEST_HOOKS__?.getSkillState?.()?.previewMana,
      cooldowns: window.__LEX_RAID_TEST_HOOKS__?.getSkillState?.()?.cooldowns,
      status: document.getElementById('raidStatus')?.innerText?.trim()
    }));
    assert.ok(afterHeroCast.mana < beforeHpShield.mana, 'BUG-001: Mana must decrease after hero skill cast');
    assert.ok((afterHeroCast.hp + afterHeroCast.shield) < (beforeHpShield.hp + beforeHpShield.shield), 'BUG-001: Boss HP/Shield must decrease');
    assert.ok((afterHeroCast.cooldowns?.heavy_slash || 0) > 0, 'BUG-001: Cooldown must sync from server');

    // Switch to Phép (4) deck and cast Sacred Recovery
    await page.click('#skillDeckToggle');
    await sleep(250);
    await page.waitFor(() => !document.querySelector('[data-skill-id="sacred_recovery"]')?.disabled, 6000);
    await page.click('[data-skill-id="sacred_recovery"]');
    await page.waitFor(() => (window.__LEX_RAID_TEST_HOOKS__?.getSkillState?.()?.cooldowns?.sacred_recovery || 0) > 0, 8000);
    await sleep(400);
    const afterSpellCast = await page.eval(() => ({
      mana: window.__LEX_RAID_TEST_HOOKS__?.getSkillState?.()?.previewMana,
      cooldowns: window.__LEX_RAID_TEST_HOOKS__?.getSkillState?.()?.cooldowns,
      status: document.getElementById('raidStatus')?.innerText?.trim()
    }));
    await page.screenshot('screenshots/10_minigame_skill_cast.png', false);
    const castCalls = page.networkLogs.filter((l) => l.url.includes('/cast-skill'));
    assert.ok(castCalls.length >= 2 && castCalls.every((c) => c.status === 200), 'BUG-001: Both cast-skill HTTP requests must succeed 200');
    recordResult(results, 'BUG-001-SKILL-BAR', 'PASS', { beforeHpShield, afterHeroCast, afterSpellCast, castCalls });

    // 10. Mobile 390x844 responsive sanity + screenshot check
    await page.setViewport(390, 844, true);
    await sleep(300);
    await page.screenshot('screenshots/11_minigame_mobile_390.png', false);
    await page.goto(`${BASE_URL}/app/memory`, 900);
    await page.screenshot('screenshots/12_memory_mobile_390.png', false);

    // 11. Microsoft Edge Cross-Browser Verification
    let edgeSummary = null;
    const edge = await launchBrowser('edge').catch(() => null);
    if (edge) {
      const ePage = await edge.newContext({ outRoot: OUT_ROOT });
      try {
        await ePage.goto(`${BASE_URL}/app/home`, 900);
        await ePage.goto(`${BASE_URL}/app/minigame?qa=1&stageId=6&mode=practice`, 1800);
        const edgeTitle = await ePage.eval(() => document.getElementById('stageTitle')?.textContent?.trim());
        await ePage.goto(`${BASE_URL}/app/memory`, 800);
        await ePage.goto(`${BASE_URL}/app/quiz`, 800);
        edgeSummary = {
          stage6TitleInEdge: edgeTitle,
          consoleErrors: ePage.consoleErrors.length,
          pageExceptions: ePage.pageExceptions.length
        };
        assert.equal(edgeTitle, 'Lab Abyss');
        assert.equal(edgeSummary.consoleErrors, 0);
        assert.equal(edgeSummary.pageExceptions, 0);
        recordResult(results, 'CROSS-BROWSER-EDGE', 'PASS', edgeSummary);
      } finally {
        await edge.dispose();
      }
    }

    const totalConsoleErrors = [...(saved.phase1ConsoleErrors || []), ...page.consoleErrors]
      .filter((e) => !e.text.includes('Simulated Quiz 500') && !e.text.includes('401') && !e.text.includes('403') && !e.text.includes('status of 500'));
    const totalExceptions = [...(saved.phase1Exceptions || []), ...page.pageExceptions];

    assert.equal(totalExceptions.length, 0, `Uncaught page exceptions found: ${JSON.stringify(totalExceptions)}`);

    fs.writeFileSync(path.join(LOG_DIR, 'p3_browser_report.json'), JSON.stringify({
      passed: results.filter((r) => r.status === 'PASS').length,
      total: results.length,
      results,
      unexpectedConsoleErrors: totalConsoleErrors,
      pageExceptions: totalExceptions,
      networkSummary: {
        totalRequests: page.networkLogs.length,
        server5xxUnexpected: page.networkLogs.filter((l) => l.status >= 500 && !l.url.includes('/quiz/sessions/start')).length
      }
    }, null, 2));

    console.log(`ALL P3 BROWSER REGRESSIONS PASSED (${results.length}/${results.length})`);
  } finally {
    await chrome.dispose();
  }
}

if (PHASE === '1') {
  runPhase1().catch((err) => { console.error(err); process.exit(1); });
} else {
  runPhase2().catch((err) => { console.error(err); process.exit(1); });
}
