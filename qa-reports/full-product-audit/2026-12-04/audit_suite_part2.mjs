import fs from 'node:fs';
import { launchBrowser, sleep, redactSecrets } from './cdp_lib.mjs';

const BASE = process.env.QA_BASE_URL || 'http://127.0.0.1:18090';
const OUT = 'qa-reports/full-product-audit/2026-12-04';

const results = [];
function record(id, module, category, status, details, evidence = '') {
  results.push({ id, module, category, status, details: redactSecrets(details), evidence });
}

async function apiJson(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, opts);
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, headers: Object.fromEntries(res.headers.entries()), json, text: redactSecrets(text).slice(0, 400) };
}

const ts = Date.now();
const userA = {
  username: `qa_a_${ts}`,
  email: `qa_a_${ts}@test.local`,
  displayName: `QA Hero <img src=x onerror=window.__XSS=1>`,
  password: `QaPass!${String(ts).slice(-4)}#9`
};
const userB = {
  username: `qa_b_${ts}`,
  email: `qa_b_${ts}@test.local`,
  displayName: `QA Rival ${String(ts).slice(-4)}`,
  password: `QbPass!${String(ts).slice(-4)}#8`
};

const browser = await launchBrowser('chrome');
const allNetwork = [];
const allConsole = { errors: [], warnings: [], exceptions: [] };
let userAId = null;
let userAToken = null;
let userBId = null;
let userBToken = null;

try {
  // Pre-create User B via REST API for Cross-User 403 & Account Switch tests
  const regB = await apiJson('/api/v1/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(userB)
  });
  userBId = regB.json?.data?.user?.userId || regB.json?.data?.userId;
  userBToken = regB.json?.data?.token;
  record('SETUP-USERB', 'Auth', 'Setup API', regB.status === 201 ? 'PASS' : 'FAIL', `User B registered status=${regB.status} id=${userBId}`);

  // =========================================================================
  // JOURNEY A: NEW USER E2E
  // =========================================================================
  const page = await browser.newContext({ outRoot: OUT });

  // A1: Negative Auth Form Validation + Valid UI Registration
  await page.goto(`${BASE}/app/auth`, 900);
  await page.click('#registerTab');
  await sleep(300);

  // Weak password + mismatch check
  await page.fill('#registerDisplayName', userA.displayName);
  await page.fill('#registerUsername', userA.username);
  await page.fill('#registerEmail', userA.email);
  await page.fill('#registerPassword', '123');
  await page.fill('#registerConfirmPassword', '456');
  await page.eval(() => {
    const btns = Array.from(document.querySelectorAll('button[type="submit"]')).filter((b) => b.offsetParent !== null);
    btns[0]?.click();
  });
  await sleep(350);
  const weakPwdMsg = await page.eval(() => document.querySelector('#authAlert, .auth-alert, .inline-message')?.innerText || document.body.innerText.slice(0, 400));
  const stillGuest = await page.eval(() => !window.appApi?.getToken?.());
  record('AUTH-REG-NEG', 'Auth', 'Validation', stillGuest ? 'PASS' : 'FAIL', `Rejected weak/mismatch password; alert=${weakPwdMsg.replace(/\s+/g, ' ').slice(0, 120)}`);

  // Valid Register via UI (test HTML payload first; fallback to plain displayName if backend rejects < >)
  await page.fill('#registerPassword', userA.password);
  await page.fill('#registerConfirmPassword', userA.password);
  await page.eval(() => {
    const btns = Array.from(document.querySelectorAll('button[type="submit"]')).filter((b) => b.offsetParent !== null);
    btns[0]?.click();
  });
  await page.waitFor(() => {
    try { return Boolean(window.appApi?.getToken?.()) || !location.pathname.includes('auth'); } catch { return false; }
  }, 6000).catch(() => {});
  await sleep(900);
  const regXssOk = await page.eval(() => Boolean(window.appApi?.getToken?.()) || !location.pathname.includes('auth'));
  const acceptedHtmlDisplayName = regXssOk;
  if (!regXssOk) {
    userA.displayName = `QA Hero ${String(ts).slice(-4)}`;
    if (await page.eval(() => Boolean(document.getElementById('registerDisplayName')))) {
      await page.fill('#registerDisplayName', userA.displayName);
      await page.eval(() => {
        const btns = Array.from(document.querySelectorAll('button[type="submit"]')).filter((b) => b.offsetParent !== null);
        btns[0]?.click();
      });
      await page.waitFor(() => Boolean(window.appApi?.getToken?.()) || !location.pathname.includes('auth'), 7000).catch(() => {});
      await sleep(800);
    }
  }
  const authA = await page.eval(() => ({
    url: location.pathname,
    tokenPresent: Boolean(window.appApi?.getToken?.()),
    auth: window.appApi?.getAuth?.(),
    xssFired: Boolean(window.__XSS)
  }));
  userAId = authA.auth?.userId;
  userAToken = await page.eval(() => window.appApi?.getToken?.());
  record('JRN-A-REG', 'Auth', 'Journey A Register', authA.tokenPresent && !authA.xssFired ? 'PASS' : 'FAIL',
    `redirected=${authA.url} userId=${userAId} acceptedHtmlDisplayName=${acceptedHtmlDisplayName} xssFired=${authA.xssFired}`);

  // A2: Home & XSS displayName check + Session Reload
  await page.goto(`${BASE}/app/home`, 1000);
  await page.reload(900);
  const homeState = await page.eval(() => ({
    navText: document.getElementById('navLoginBtn')?.innerText?.trim() || document.querySelector('.nav-auth-pill')?.innerText?.trim(),
    xssFired: Boolean(window.__XSS),
    heroStats: document.querySelector('.hero-stage-card, .hero-facts')?.innerText?.replace(/\s+/g, ' ').slice(0, 150)
  }));
  await page.screenshot('screenshots/journeyA_home_logged_in.png');
  record('JRN-A-HOME-XSS', 'Home', 'Session & XSS', !homeState.xssFired && homeState.navText ? 'PASS' : 'FAIL', JSON.stringify(homeState), 'screenshots/journeyA_home_logged_in.png');

  // A3: Account Tabs, Loadout Persistence, Skill Tree, Training Dummy, Chapter Map
  await page.goto(`${BASE}/app/account`, 1200);
  const initAcc = await page.eval(() => ({
    h1: document.querySelector('h1')?.innerText,
    xpText: document.querySelector('#profileXpText, #accountXp, .profile-xp')?.innerText || null,
    heroCards: document.querySelectorAll('.hero-card, .hero-select-card, [data-hero-code]').length
  }));
  // Select Archer + Avatar 2 & Save Loadout
  await page.eval(() => {
    const btns = Array.from(document.querySelectorAll('button')).filter((b) => b.innerText.includes('Chọn xuất chiến') && b.offsetParent !== null);
    if (btns[0]) btns[0].click(); // Archer is 2nd hero (first unlocked non-selected starter)
    const avs = Array.from(document.querySelectorAll('.avatar-option'));
    if (avs[1]) avs[1].click();
  });
  await sleep(300);
  await page.click('#saveLoadoutBtn');
  await sleep(900);
  await page.reload(1000);
  const loadoutPersisted = await apiJson(`/api/v1/account/loadout?userId=${userAId}`, {
    headers: { Authorization: `Bearer ${userAToken}` }
  });
  record('JRN-A-LOADOUT', 'Account', 'Loadout SQL Persistence', loadoutPersisted.json?.data?.unitCode === 'archer' ? 'PASS' : 'FAIL',
    `API loadout unit=${loadoutPersisted.json?.data?.unitCode} avatar=${loadoutPersisted.json?.data?.avatarCode}`);

  // Inspect all 6 tabs + Chapter Map content (check if STAGE_TEST_* test routes appear!)
  const tabSnapshots = {};
  for (const tabLabel of ['Skill Tree', 'Spellbook & Dummy', 'Loadout (4+1)', 'Chapter Map', 'Word Mastery']) {
    await page.clickText('.hall-tab', tabLabel);
    await sleep(450);
    tabSnapshots[tabLabel] = await page.eval(() => {
      const activePanel = document.querySelector('#accountTabContent, .hall-stage, .hall-body, main');
      const txt = (activePanel?.innerText || document.body.innerText || '').replace(/\s+/g, ' ');
      return {
        len: txt.length,
        hasTestRoute: txt.includes('Test Route') || txt.includes('STAGE_TEST'),
        testRouteCount: (txt.match(/Test Route/g) || []).length,
        sample: txt.slice(0, 260)
      };
    });
    if (tabLabel === 'Chapter Map') await page.screenshot('screenshots/account_chapter_map_1366.png');
    if (tabLabel === 'Skill Tree') await page.screenshot('screenshots/account_skill_tree_1366.png');
  }
  record('ACC-CHAPTER-MAP-DATA', 'Account', 'Data Hygiene', tabSnapshots['Chapter Map']?.hasTestRoute ? 'FAIL' : 'PASS',
    `Chapter Map testRouteCount=${tabSnapshots['Chapter Map']?.testRouteCount} sample=${tabSnapshots['Chapter Map']?.sample.slice(0, 140)}`,
    'screenshots/account_chapter_map_1366.png');

  // A4: Volcard Search, CEFR Filter, Pagination, Flip, TTS & SQL Mastery Recall
  await page.goto(`${BASE}/app/volcard`, 1100);
  const firstWord = await page.eval(() => document.querySelector('#flashWord, .flash-word')?.textContent?.trim());
  await page.click('#nextBtn');
  await sleep(250);
  const secondWord = await page.eval(() => document.querySelector('#flashWord, .flash-word')?.textContent?.trim());
  // Select Technology topic -> check cards -> trigger SQL Mastery Recall if button visible
  await page.clickText('.topic-item', 'Technology').catch(() => {});
  await sleep(600);
  await page.fill('#volcardSearch', 'zzzznotfound999');
  await sleep(400);
  const emptyVisible = await page.eval(() => Boolean(document.getElementById('resetFilterBtn')?.offsetParent !== null));
  await page.click('#resetFilterBtn').catch(() => page.fill('#volcardSearch', ''));
  await sleep(500);
  await page.screenshot('screenshots/journeyA_volcard_desktop.png');
  const recallVisible = await page.eval(() => Boolean(document.getElementById('volcardRecallBtn')?.offsetParent !== null));
  let recallRes = { visible: recallVisible };
  if (recallVisible) {
    await page.click('#volcardRecallBtn');
    await sleep(600);
    await page.screenshot('screenshots/volcard_recall_modal.png');
    // Pick first option in recall challenge modal
    const clickedOpt = await page.eval(() => {
      const btn = document.querySelector('#recallOptions button, .recall-option, .recall-modal button[data-option], #volcardRecallModal .choice-btn');
      if (btn) { btn.click(); return btn.innerText; }
      return null;
    });
    await sleep(800);
    const toastSeen = await page.eval(() => Boolean(document.querySelector('.rpg-xp-toast, #rpgXpToast.is-visible, .xp-toast')));
    recallRes = { visible: recallVisible, clickedOpt, toastSeen };
  }
  record('JRN-A-VOLCARD', 'Volcard', 'Learning & Recall SQL', (firstWord !== secondWord && emptyVisible) ? 'PASS' : 'FAIL', JSON.stringify({ firstWord, secondWord, emptyVisible, recallRes }), 'screenshots/volcard_recall_modal.png');

  // A5: Quiz Full 5/5 Completion + Double-Click Guard + SQL XP Toast + Account Sync
  const beforeProfile = await apiJson('/api/v1/account/profile', { headers: { Authorization: `Bearer ${userAToken}` } });
  const xpBefore = beforeProfile.json?.data?.xpTotal ?? 0;

  await page.goto(`${BASE}/app/quiz`, 1200);
  await page.screenshot('screenshots/quiz_intro_1366.png');
  await page.eval(() => {
    const btns = Array.from(document.querySelectorAll('button')).filter((b) => b.offsetParent !== null);
    const startBtn = btns.find((b) => /bắt đầu|làm bài|khảo hạch|chơi/i.test(b.innerText)) || btns.find((b) => b.className.includes('pixel-btn--primary'));
    startBtn?.click();
  });
  await page.waitFor(() => Boolean(document.querySelector('.quiz-option, .choice-btn')), 5000);
  await page.screenshot('screenshots/quiz_active_1366.png');

  let doubleSubmitReqCount = 0;
  for (let q = 0; q < 5; q++) {
    await page.eval(() => {
      const opt = document.querySelector('.quiz-option, .choice-btn');
      opt?.click();
    });
    await sleep(150);
    if (q === 0) {
      const netBefore = page.networkLogs.filter((n) => n.url.includes('/submit')).length;
      const confirmSel = await page.eval(() => {
        const b = Array.from(document.querySelectorAll('button')).find((el) => el.offsetParent !== null && /xác nhận|chấm|trả lời/i.test(el.innerText));
        if (b && !b.id) b.setAttribute('data-qa-confirm', '1');
        return b ? (b.id ? `#${b.id}` : '[data-qa-confirm="1"]') : null;
      });
      if (confirmSel) await page.dblClick(confirmSel);
      await sleep(800);
      const netAfter = page.networkLogs.filter((n) => n.url.includes('/submit')).length;
      doubleSubmitReqCount = netAfter - netBefore;
    } else {
      await page.eval(() => {
        const b = Array.from(document.querySelectorAll('button')).find((el) => el.offsetParent !== null && /xác nhận|chấm|trả lời/i.test(el.innerText));
        b?.click();
      });
      await sleep(700);
    }
    await page.eval(() => {
      const b = Array.from(document.querySelectorAll('button')).find((el) => el.offsetParent !== null && /câu tiếp|tiếp theo|hoàn thành|xem kết quả/i.test(el.innerText));
      b?.click();
    });
    await sleep(500);
  }
  await sleep(600);
  const quizDone = await page.eval(() => ({
    bodySample: document.body.innerText.replace(/\s+/g, ' ').slice(0, 600),
    toastHtml: document.querySelector('#rpgXpToast, .rpg-xp-toast, .xp-toast')?.innerText?.replace(/\s+/g, ' ') || null
  }));
  await page.screenshot('screenshots/quiz_completed_xp_toast_1366.png');

  const afterProfile = await apiJson('/api/v1/account/profile', { headers: { Authorization: `Bearer ${userAToken}` } });
  const xpAfter = afterProfile.json?.data?.xpTotal ?? 0;
  record('JRN-A-QUIZ-XP', 'Quiz', 'Quiz 5/5 & SQL XP', xpAfter > xpBefore ? 'PASS' : 'FAIL',
    `xpBefore=${xpBefore} xpAfter=${xpAfter} doubleSubmitReqs=${doubleSubmitReqCount} toast=${quizDone.toastHtml}`,
    'screenshots/quiz_completed_xp_toast_1366.png');

  // Reload Quiz & verify whether in-progress/completed state is clean
  await page.reload(800);
  await page.screenshot('screenshots/quiz_after_reload.png');

  // A6: Mini-games (Memory, Speed Math, Code Puzzle)
  // Memory
  await page.goto(`${BASE}/app/memory`, 900);
  const memInit = await page.eval(() => ({
    moves: document.getElementById('memoryMoves')?.textContent?.trim(),
    matches: document.getElementById('memoryMatches')?.textContent?.trim(),
    timer: document.getElementById('memoryTimer')?.textContent?.trim(),
    state: document.getElementById('memoryState')?.textContent?.trim()
  }));
  await page.eval(() => {
    const tiles = document.querySelectorAll('.memory-tile');
    tiles[0]?.click();
    tiles[1]?.click();
  });
  await sleep(1300);
  const memMid = await page.eval(() => ({
    moves: document.getElementById('memoryMoves')?.textContent?.trim(),
    matches: document.getElementById('memoryMatches')?.textContent?.trim(),
    timer: document.getElementById('memoryTimer')?.textContent?.trim(),
    state: document.getElementById('memoryState')?.textContent?.trim()
  }));
  await page.click('#memoryResetBtn');
  await sleep(300);
  const memAfterReset = await page.eval(() => ({
    moves: document.getElementById('memoryMoves')?.textContent?.trim(),
    timer: document.getElementById('memoryTimer')?.textContent?.trim()
  }));
  await page.screenshot('screenshots/memory_1366.png');
  const memBrokenReset = memMid.moves === '1' && memAfterReset.moves === '1';
  const memDeadTimer = memInit.timer === memMid.timer;
  record('GAME-MEMORY', 'Mini-games', 'Memory Functionality', (!memBrokenReset && !memDeadTimer) ? 'PASS' : 'FAIL',
    `moves=${memInit.moves}->${memMid.moves}->reset:${memAfterReset.moves} timer=${memInit.timer}->${memMid.timer} matches=${memMid.matches} state=${memMid.state}`,
    'screenshots/memory_1366.png');

  // Speed Math
  await page.goto(`${BASE}/app/speed-math`, 900);
  const mathInit = await page.eval(() => ({
    expr: document.querySelector('.math-expression')?.textContent?.trim(),
    timer: document.getElementById('mathTimer')?.textContent?.trim(),
    score: document.getElementById('mathScore')?.textContent?.trim()
  }));
  await sleep(2200);
  const mathAns = await page.eval(() => {
    const expr = document.querySelector('.math-expression')?.textContent || '';
    const m = expr.match(/(\d+)\s*([+\-×])\s*(\d+)/);
    if (!m) return 0;
    const a = Number(m[1]), b = Number(m[3]);
    return m[2] === '+' ? a + b : (m[2] === '-' ? a - b : a * b);
  });
  await page.fill('#mathAnswer', String(mathAns));
  await page.click('#mathSubmit');
  await sleep(300);
  const mathAfter = await page.eval(() => ({
    timer: document.getElementById('mathTimer')?.textContent?.trim(),
    score: document.getElementById('mathScore')?.textContent?.trim(),
    streak: document.getElementById('mathStreak')?.textContent?.trim(),
    note: document.getElementById('mathNote')?.textContent?.trim()
  }));
  await page.screenshot('screenshots/speed_math_1366.png');
  record('GAME-SPEED-MATH', 'Mini-games', 'Speed Math Functionality', (mathAfter.score === '15' && mathAfter.timer !== mathInit.timer) ? 'PASS' : 'FAIL',
    `init=${JSON.stringify(mathInit)} after=${JSON.stringify(mathAfter)} (Note: pure frontend, no SQL XP sync)`,
    'screenshots/speed_math_1366.png');

  // Code Puzzle
  await page.goto(`${BASE}/app/code-puzzle`, 900);
  await page.eval(() => document.querySelectorAll('.choice-btn')[1]?.click());
  await sleep(300);
  await page.screenshot('screenshots/code_puzzle_1366.png');
  const codeScore = await page.eval(() => document.getElementById('codePuzzleScore')?.textContent?.trim());
  record('GAME-CODE-PUZZLE', 'Mini-games', 'Code Puzzle Functionality', codeScore === '25' ? 'PASS' : 'FAIL',
    `scoreAfterQ1=${codeScore} (Note: hardcoded 3 puzzles infinite loop, no completion/XP)`,
    'screenshots/code_puzzle_1366.png');

  // A7: Lex Raid Gameplay (Backend Session Mode, Tile Clicks, Word Attack, Skill Bar BACKEND_LOCKED, Finish)
  await page.goto(`${BASE}/app/minigame?qa=1&stageId=1`, 1700);
  const raidInit = await page.eval(() => {
    const h = window.__LEX_RAID_TEST_HOOKS__;
    const skills = Array.from(document.querySelectorAll('.skill-preview-chip')).map((el) => ({
      text: el.innerText.replace(/\s+/g, ' ').trim(),
      disabled: el.disabled,
      title: el.title || ''
    }));
    const deckBadge = document.querySelector('.skill-mp-pill')?.innerText?.trim() || null;
    return {
      isBackend: h?.isBackendMode?.(),
      coreWord: h?.getActiveCoreWord?.(),
      validWordsCount: h?.getValidWords?.()?.length || 0,
      renderer: h?.getRenderer?.(),
      bossTheme: h?.getBossTheme?.(),
      bossHp: h?.getBossHp?.(),
      playerHp: h?.getPlayerHp?.(),
      skills,
      deckBadge
    };
  });
  await page.screenshot('screenshots/minigame_backend_combat_1366.png');

  // Record BACKEND_LOCKED Skill Bar bug explicitly
  const allSkillsLocked = raidInit.isBackend && raidInit.skills.every((s) => s.disabled);
  record('RAID-SKILL-BAR-BACKEND', 'Lex Raid', 'Skill Casting Parity', allSkillsLocked ? 'FAIL' : 'PASS',
    `isBackend=${raidInit.isBackend} deckBadge="${raidInit.deckBadge}" allSkillsDisabled=${allSkillsLocked} (Backend /cast-skill exists yet UI locks all skills!)`,
    'screenshots/minigame_backend_combat_1366.png');

  // Test invalid word click path + Attack
  await page.eval(() => {
    const tiles = document.querySelectorAll('.board-tile');
    tiles[0]?.click();
    tiles[1]?.click();
  });
  await sleep(150);
  await page.click('#submitWordBtn');
  await sleep(700);
  const raidAfterInvalid = await page.eval(() => ({
    status: document.getElementById('raidStatus')?.innerText?.replace(/\s+/g, ' ').trim(),
    playerHp: window.__LEX_RAID_TEST_HOOKS__?.getPlayerHp?.()
  }));

  // Find tiles spelling coreWord or any valid word on the board and submit!
  const solvedTiles = await page.eval(() => {
    const h = window.__LEX_RAID_TEST_HOOKS__;
    const board = h?.getBoard?.() || [];
    const target = h?.getActiveCoreWord?.() || '';
    const candidates = [target, ...(h?.getValidWords?.() || []).filter((w) => w.length >= 3 && w.length <= 7)];
    for (const w of candidates) {
      const used = new Set();
      const picks = [];
      let ok = true;
      for (const ch of w) {
        let found = null;
        for (let r = 0; r < board.length && !found; r++) {
          for (let c = 0; c < board[r].length && !found; c++) {
            const k = `${r}:${c}`;
            if (!used.has(k) && board[r][c] === ch) found = { r, c, k };
          }
        }
        if (!found) { ok = false; break; }
        used.add(found.k);
        picks.push(found);
      }
      if (ok) return { word: w, isCore: w === target, picks };
    }
    return null;
  });

  if (solvedTiles) {
    await page.eval((picks) => {
      for (const p of picks) {
        const btn = document.querySelector(`.board-tile[data-row="${p.r}"][data-col="${p.c}"]`);
        btn?.click();
      }
    }, solvedTiles.picks);
    await sleep(150);
    await page.click(solvedTiles.isCore ? '#guessCoreBtn' : '#submitWordBtn');
    await sleep(1300);
  }
  const raidAfterWord = await page.eval(() => ({
    status: document.getElementById('raidStatus')?.innerText?.replace(/\s+/g, ' ').trim(),
    score: window.__LEX_RAID_TEST_HOOKS__?.getScore?.(),
    bossHp: window.__LEX_RAID_TEST_HOOKS__?.getBossHp?.(),
    bossShield: window.__LEX_RAID_TEST_HOOKS__?.getBossShield?.()
  }));
  await page.screenshot('screenshots/minigame_after_word_attack.png');

  // Click Finish Battle & verify End Modal + XP
  await page.click('#finishBattleBtn');
  await sleep(900);
  const raidFinished = await page.eval(() => ({
    finished: window.__LEX_RAID_TEST_HOOKS__?.isFinished?.(),
    modalOpen: Boolean(document.querySelector('#finishModal.is-open, .battle-finish-modal.is-open, .pixel-modal.is-open')),
    modalText: document.querySelector('#finishModal, .battle-finish-modal')?.innerText?.replace(/\s+/g, ' ').slice(0, 220) || null
  }));
  await page.screenshot('screenshots/minigame_finish_modal.png');
  record('JRN-A-LEX-RAID', 'Lex Raid', 'Combat & Persistence', (raidInit.isBackend && solvedTiles && raidFinished.finished) ? 'PASS' : 'FAIL',
    `word=${solvedTiles?.word}(core=${solvedTiles?.isCore}) score=${raidAfterWord.score} bossHp=${raidInit.bossHp}->${raidAfterWord.bossHp} status="${raidAfterWord.status}" finish=${JSON.stringify(raidFinished)}`,
    'screenshots/minigame_finish_modal.png');

  // Spot check Canvas Fallback renderer on Minigame + Stage 6
  await page.goto(`${BASE}/app/minigame?qa=1&stageId=6&renderer=canvas`, 1300);
  const canvasCheck = await page.eval(() => ({
    stageTitle: document.getElementById('stageTitle')?.innerText?.trim(),
    renderer: window.__LEX_RAID_TEST_HOOKS__?.getRenderer?.(),
    hasCanvas: Boolean(document.querySelector('#raidPhaserMount canvas'))
  }));
  record('RAID-CANVAS-FALLBACK', 'Lex Raid', 'Canvas Renderer & Stage 6', canvasCheck.hasCanvas ? 'PASS' : 'FAIL', JSON.stringify(canvasCheck));

  // A8 & B: Logout -> Returning User Re-login -> Data Sync Check
  await page.goto(`${BASE}/app/account`, 900);
  const acctBeforeLogout = await apiJson('/api/v1/account/profile', { headers: { Authorization: `Bearer ${userAToken}` } });
  // Trigger Logout via nav pill or account logout modal
  await page.eval(() => {
    window.appApi?.logout?.();
  });
  await sleep(400);
  const afterLogoutAuth = await page.eval(() => ({ token: Boolean(window.appApi?.getToken?.()), auth: window.appApi?.getAuth?.() }));

  // Re-login as User A via UI (/app/auth)
  await page.goto(`${BASE}/app/auth`, 900);
  await page.fill('#loginUsernameOrEmail', userA.username);
  await page.fill('#loginPassword', userA.password);
  await page.eval(() => {
    const btns = Array.from(document.querySelectorAll('button[type="submit"]')).filter((b) => b.offsetParent !== null);
    btns[0]?.click();
  });
  await page.waitFor(() => Boolean(window.appApi?.getToken?.()), 7000).catch(() => {});
  await sleep(800);
  await page.goto(`${BASE}/app/account`, 1000);
  const returningToken = await page.eval(() => window.appApi?.getToken?.());
  const returningProfile = await apiJson('/api/v1/account/profile', { headers: { Authorization: `Bearer ${returningToken}` } });
  const returningLoadout = await apiJson(`/api/v1/account/loadout?userId=${userAId}`, { headers: { Authorization: `Bearer ${returningToken}` } });
  record('JRN-B-RETURNING', 'E2E Returning', 'Logout & Re-login Sync',
    (!afterLogoutAuth.token && returningProfile.json?.data?.xpTotal === acctBeforeLogout.json?.data?.xpTotal && returningLoadout.json?.data?.unitCode === 'archer') ? 'PASS' : 'FAIL',
    `xp=${acctBeforeLogout.json?.data?.xpTotal}->${returningProfile.json?.data?.xpTotal} unit=${returningLoadout.json?.data?.unitCode}`);

  // =========================================================================
  // PART 8 SECURITY CHECKS: SEC-001 (JWT after logout), SEC-002 (Open Redirect), 403 Cross-User
  // =========================================================================
  const logoutRes = await apiJson('/api/v1/auth/logout', { method: 'POST', headers: { Authorization: `Bearer ${userAToken}` } });
  const replayMe = await apiJson('/api/v1/auth/me', { headers: { Authorization: `Bearer ${userAToken}` } });
  const replayProg = await apiJson('/api/v1/progression', { headers: { Authorization: `Bearer ${userAToken}` } });
  // Report strictly as FAIL if old JWT still accepted after logout (SEC-001 finding)
  record('SEC-001-LOGOUT-REPLAY', 'Security', 'Session Invalidation', (replayMe.status === 401 || replayMe.status === 403) ? 'PASS' : 'FAIL',
    `POST /auth/logout=${logoutRes.status}, replay old JWT -> /auth/me=${replayMe.status}, /progression=${replayProg.status} (Old JWT remains valid until TTL!)`);

  const crossLoadoutGet = await apiJson(`/api/v1/account/loadout?userId=${userBId}`, { headers: { Authorization: `Bearer ${returningToken}` } });
  const crossQuizStart = await apiJson('/api/v1/quiz/sessions/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${returningToken}` },
    body: JSON.stringify({ userId: userBId, questionSetId: 1 })
  });
  record('SEC-403-ISOLATION', 'Security', 'Cross-User Authorization', (crossLoadoutGet.status === 403 && crossQuizStart.status === 403) ? 'PASS' : 'FAIL',
    `User A querying User B -> GET loadout=${crossLoadoutGet.status}, POST quiz/start=${crossQuizStart.status}`);

  // SEC-002 Open Redirect check via browser
  const secPage = await browser.newContext({ outRoot: OUT });
  await secPage.goto(`${BASE}/app/auth?returnTo=//evil.com`, 800);
  await secPage.fill('#loginUsernameOrEmail', userA.username);
  await secPage.fill('#loginPassword', userA.password);
  await secPage.eval(() => document.querySelector('#loginPanel button[type="submit"], form button[type="submit"]')?.click());
  await secPage.waitFor(() => Boolean(window.appApi?.getToken?.()), 7000).catch(() => {});
  await sleep(700);
  const secUrl = await secPage.eval(() => location.href);
  record('SEC-002-OPEN-REDIRECT', 'Security', 'Open Redirect', secUrl.startsWith(BASE) ? 'PASS' : 'FAIL', `returnTo=//evil.com resolved to ${secUrl}`);
  await secPage.close();

  // =========================================================================
  // JOURNEY C: NETWORK ERROR / OFFLINE / 401 / 500 FAULT INJECTION
  // =========================================================================
  const errPage = await browser.newContext({ outRoot: OUT });
  await errPage.enableIntercept(async (p, pg) => {
    const u = p.request.url;
    if (u.includes('/api/v1/volcard/topics')) {
      await pg.send('Fetch.failRequest', { requestId: p.requestId, errorReason: 'InternetDisconnected' });
      return true;
    }
    return false;
  });
  await errPage.goto(`${BASE}/app/volcard`, 1000);
  const offlineVolcard = await errPage.eval(() => ({
    retryBtn: Boolean(document.getElementById('volcardRetryBtn')?.offsetParent !== null),
    cardsCount: document.querySelectorAll('.flash-word').length,
    wordText: document.querySelector('#flashWord, .flash-word')?.textContent?.trim(),
    bodySample: document.body.innerText.replace(/\s+/g, ' ').slice(0, 260)
  }));
  await errPage.screenshot('screenshots/error_volcard_offline.png');
  await errPage.disableIntercept();
  record('JRN-C-OFFLINE-VOLCARD', 'Error Handling', 'Offline Volcard', (offlineVolcard.retryBtn || offlineVolcard.bodySample.includes('Không') || offlineVolcard.bodySample.includes('kết nối')) ? 'PASS' : 'FAIL',
    JSON.stringify(offlineVolcard), 'screenshots/error_volcard_offline.png');

  // Inject HTTP 500 on Quiz Start & Submit while logged in as User B
  await errPage.goto(`${BASE}/app/auth`, 800);
  await errPage.fill('#loginUsernameOrEmail', userB.username);
  await errPage.fill('#loginPassword', userB.password);
  await errPage.eval(() => document.querySelector('#loginPanel button[type="submit"], form button[type="submit"]')?.click());
  await errPage.waitFor(() => Boolean(window.appApi?.getToken?.()), 6000).catch(() => {});
  await sleep(600);

  await errPage.enableIntercept(async (p, pg) => {
    if (p.request.url.includes('/api/v1/quiz/sessions/start')) {
      await pg.send('Fetch.fulfillRequest', {
        requestId: p.requestId,
        responseCode: 500,
        responseHeaders: [{ name: 'Content-Type', value: 'application/json' }],
        body: Buffer.from(JSON.stringify({ success: false, message: 'Injected QA 500 Error' })).toString('base64')
      });
      return true;
    }
    return false;
  });
  await errPage.goto(`${BASE}/app/quiz`, 900);
  await errPage.eval(() => {
    const btns = Array.from(document.querySelectorAll('button')).filter((b) => b.offsetParent !== null);
    const startBtn = btns.find((b) => /bắt đầu|làm bài|khảo hạch|chơi/i.test(b.innerText)) || btns.find((b) => b.className.includes('pixel-btn--primary'));
    startBtn?.click();
  });
  await sleep(700);
  const quiz500 = await errPage.eval(() => ({
    hasActiveQuiz: Boolean(document.querySelector('.quiz-option, .choice-btn')),
    errorShown: document.body.innerText.replace(/\s+/g, ' ').slice(0, 300)
  }));
  await errPage.screenshot('screenshots/error_quiz_500.png');
  await errPage.disableIntercept();
  record('JRN-C-QUIZ-500', 'Error Handling', 'Quiz HTTP 500', !quiz500.hasActiveQuiz ? 'PASS' : 'FAIL',
    `hasActiveQuiz=${quiz500.hasActiveQuiz} (No fake session!) text=${quiz500.errorShown.slice(0, 140)}`, 'screenshots/error_quiz_500.png');

  // Tampered JWT 401 Check on Account (find auth token key dynamically in localStorage)
  await errPage.eval(() => {
    for (const k of Object.keys(localStorage)) {
      const raw = localStorage.getItem(k);
      if (raw && raw.includes('eyJ')) {
        try {
          const obj = JSON.parse(raw);
          if (obj.token) { obj.token = obj.token.slice(0, -5) + 'XXXXX'; localStorage.setItem(k, JSON.stringify(obj)); }
        } catch {
          localStorage.setItem(k, raw.slice(0, -5) + 'XXXXX');
        }
      }
    }
  });
  await errPage.goto(`${BASE}/app/account`, 1000);
  const tamperedState = await errPage.eval(() => ({
    hasTokenAfterLoad: Boolean(window.appApi?.getToken?.()),
    navText: document.getElementById('navLoginBtn')?.innerText?.trim(),
    accountBanner: document.body.innerText.replace(/\s+/g, ' ').slice(0, 220)
  }));
  record('JRN-C-TAMPERED-JWT', 'Security', '401 Tampered JWT Recovery', !tamperedState.hasTokenAfterLoad ? 'PASS' : 'FAIL', JSON.stringify(tamperedState));
  await errPage.close();

  // =========================================================================
  // JOURNEY D: ACCOUNT SWITCHING WHILE REQUEST PENDING (User A -> User B)
  // =========================================================================
  const swPage = await browser.newContext({ outRoot: OUT });
  await swPage.goto(`${BASE}/app/auth`, 900);
  await swPage.fill('#loginUsernameOrEmail', userA.username);
  await swPage.fill('#loginPassword', userA.password);
  await swPage.eval(() => {
    const btns = Array.from(document.querySelectorAll('button[type="submit"]')).filter((b) => b.offsetParent !== null);
    btns[0]?.click();
  });
  await swPage.waitFor(() => !location.pathname.includes('auth') || Boolean(window.appApi?.getToken?.()), 9000).catch(() => {});
  await sleep(700);
  const swHasTok = await swPage.eval(() => Boolean(window.appApi?.getToken?.()));
  if (!swHasTok) {
    record('JRN-D-SWITCH', 'Concurrency', 'Account Switch Pending Request', 'FAIL', 'swPage login did not receive token within 9s');
  } else {
    let releasePendingA = null;
    await swPage.enableIntercept(async (p, pg) => {
      if (p.request.url.includes('/api/v1/account/profile') && !releasePendingA) {
        releasePendingA = () => pg.send('Fetch.continueRequest', { requestId: p.requestId }).catch(() => {});
        return true; // Hold User A profile request in flight!
      }
      return false;
    });
    await swPage.goto(`${BASE}/app/account`, 400);
    await swPage.eval((uB, tokB, uidB) => {
      window.appApi?.logout?.();
      window.appApi?.setAuth?.({ user: { userId: uidB, username: uB.username, displayName: uB.displayName }, token: tokB });
    }, userB, userBToken, userBId);
    await sleep(200);
    if (releasePendingA) releasePendingA();
    await swPage.disableIntercept();
    await sleep(700);
    const switchCheck = await swPage.eval(() => ({
      currentUser: window.appApi?.getCurrentUsername?.() || window.appApi?.getAuth?.()?.username,
      navUser: document.getElementById('navLoginBtn')?.innerText?.trim(),
      bodyHead: document.querySelector('.account-name, #accountDisplayName, h1')?.innerText?.trim()
    }));
    record('JRN-D-SWITCH', 'Concurrency', 'Account Switch Pending Request', switchCheck.currentUser === userB.username ? 'PASS' : 'FAIL', JSON.stringify(switchCheck));
  }
  await swPage.close();

  // =========================================================================
  // JOURNEY E: LONG SESSION NAVIGATION + HEAP / TOAST / LISTENER LEAK CHECK
  // =========================================================================
  const longPage = await browser.newContext({ outRoot: OUT });
  const hops = ['/app/home', '/app/volcard', '/app/quiz', '/app/account', '/app/minigame?qa=1', '/app/memory', '/app/home', '/app/volcard', '/app/quiz', '/app/account', '/app/home'];
  const heapSamples = [];
  for (const h of hops) {
    await longPage.goto(`${BASE}${h}`, 750);
    const m = await longPage.send('Performance.getMetrics');
    const map = Object.fromEntries(m.metrics.map((x) => [x.name, x.value]));
    const toastCount = await longPage.eval(() => document.querySelectorAll('#rpgXpToast, .rpg-xp-toast').length);
    heapSamples.push({ route: h, heapMB: Math.round((map.JSHeapUsedSize / 1048576) * 100) / 100, nodes: map.Nodes, toastEls: toastCount });
  }
  record('JRN-E-LONG-SESSION', 'Reliability', 'Long Session Heap/DOM', longPage.pageExceptions.length === 0 ? 'PASS' : 'FAIL',
    `exceptions=${longPage.pageExceptions.length} samples=${JSON.stringify(heapSamples.slice(0, 4))}..${JSON.stringify(heapSamples.slice(-2))}`);

  allConsole.errors.push(...page.consoleErrors, ...longPage.consoleErrors);
  allConsole.warnings.push(...page.consoleWarnings, ...longPage.consoleWarnings);
  allConsole.exceptions.push(...page.pageExceptions, ...longPage.pageExceptions);
  allNetwork.push(...page.networkLogs, ...longPage.networkLogs);
  await longPage.close();
  await page.close();
} finally {
  await browser.dispose();
}

// Spot-check Edge Browser Compatibility
let edgeStatus = { tested: false };
try {
  const edge = await launchBrowser('edge');
  const ep = await edge.newContext({ outRoot: OUT });
  await ep.goto(`${BASE}/app/home`, 1000);
  const eHome = await ep.eval(() => ({ title: document.title, overflow: document.documentElement.scrollWidth - window.innerWidth }));
  await ep.goto(`${BASE}/app/minigame?qa=1`, 1300);
  const eMini = await ep.eval(() => ({ hasCanvas: Boolean(document.querySelector('#raidPhaserMount canvas')) }));
  edgeStatus = { tested: true, eHome, eMini, exceptions: ep.pageExceptions.length };
  record('COMPAT-EDGE', 'Compatibility', 'Microsoft Edge', (ep.pageExceptions.length === 0 && eMini.hasCanvas) ? 'PASS' : 'FAIL', JSON.stringify(edgeStatus));
  await ep.close();
  await edge.dispose();
} catch (err) {
  record('COMPAT-EDGE', 'Compatibility', 'Microsoft Edge', 'BLOCKED', String(err.message));
}

fs.writeFileSync(`${OUT}/console-logs/part2_console.json`, JSON.stringify(allConsole, null, 2));
fs.writeFileSync(`${OUT}/network-logs/part2_network.json`, JSON.stringify(allNetwork, null, 2));
fs.writeFileSync(`${OUT}/playwright-report/part2_results.json`, JSON.stringify({ results, edgeStatus, qaUserA: userA.username, qaUserAId: userAId }, null, 2));

const passCnt = results.filter((r) => r.status === 'PASS').length;
const failCnt = results.filter((r) => r.status === 'FAIL').length;
console.log(`PART2 COMPLETE: total=${results.length} PASS=${passCnt} FAIL=${failCnt} exceptions=${allConsole.exceptions.length} qaUser=${userA.username}(id=${userAId})`);
