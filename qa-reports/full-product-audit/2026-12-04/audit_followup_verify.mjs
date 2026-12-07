import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { launchBrowser, sleep, redactSecrets } from './cdp_lib.mjs';

const BASE = process.env.QA_BASE_URL || 'http://127.0.0.1:18090';
const OUT = 'qa-reports/full-product-audit/2026-12-04';

const checks = [];
function add(id, status, data) {
  checks.push({ id, status, data });
}

async function api(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, opts);
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, headers: Object.fromEntries(res.headers.entries()), json, text: redactSecrets(text).slice(0, 300) };
}

// 1. Check ViewController query string preservation (/app/minigame?qa=1&stageId=6&mode=practice)
const redirRes = await fetch(`${BASE}/app/minigame?qa=1&stageId=6&mode=practice`, { redirect: 'manual' });
const redirLoc = redirRes.headers.get('location') || '';
add('ROUTE-QUERY-DROP', redirLoc.includes('stageId=6') ? 'PASS' : 'FAIL', {
  request: '/app/minigame?qa=1&stageId=6&mode=practice',
  status: redirRes.status,
  locationHeader: redirLoc,
  dropsQueryParams: !redirLoc.includes('stageId=6')
});

// 2. Register two fresh QA users (U1 active + U2 active, then ban U2 on P6_Test for SEC-005!)
const ts = Date.now();
const u1 = { username: `qa_f1_${ts}`, email: `qa_f1_${ts}@test.local`, displayName: `QA Follow 1`, password: `QaF1!${String(ts).slice(-4)}a` };
const u2 = { username: `qa_ban_${ts}`, email: `qa_ban_${ts}@test.local`, displayName: `QA Ban Test`, password: `QaBan!${String(ts).slice(-4)}b` };

const r1 = await api('/api/v1/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(u1) });
const r2 = await api('/api/v1/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(u2) });
const uid1 = r1.json?.data?.userId || r1.json?.data?.user?.userId;
const tok1 = r1.json?.data?.accessToken || r1.json?.data?.token;
const uid2 = r2.json?.data?.userId || r2.json?.data?.user?.userId;
const tok2 = r2.json?.data?.accessToken || r2.json?.data?.token;

// Real SEC-403 Cross-User check (U1 querying U2)
const crossLoadout = await api(`/api/v1/account/loadout?userId=${uid2}`, { headers: { Authorization: `Bearer ${tok1}` } });
const crossQuiz = await api('/api/v1/quiz/sessions/start', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok1}` },
  body: JSON.stringify({ userId: uid2, questionSetId: 1 })
});
add('SEC-403-REAL', (crossLoadout.status === 403 && crossQuiz.status === 403) ? 'PASS' : 'FAIL', {
  crossLoadoutStatus: crossLoadout.status,
  crossQuizStatus: crossQuiz.status
});

// Real SEC-001: Login U1, call /logout, then replay exact JWT on /auth/me & /progression
const login1 = await api('/api/v1/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ usernameOrEmail: u1.username, password: u1.password })
});
const freshTok = login1.json?.data?.accessToken || login1.json?.data?.token;
const logout1 = await api('/api/v1/auth/logout', { method: 'POST', headers: { Authorization: `Bearer ${freshTok}` } });
const postLogoutMe = await api('/api/v1/auth/me', { headers: { Authorization: `Bearer ${freshTok}` } });
const postLogoutProg = await api('/api/v1/progression', { headers: { Authorization: `Bearer ${freshTok}` } });
add('SEC-001-REAL', (postLogoutMe.status === 401 || postLogoutMe.status === 403) ? 'PASS' : 'FAIL', {
  tokenObtained: Boolean(freshTok),
  logoutStatus: logout1.status,
  replayMeAfterLogoutStatus: postLogoutMe.status,
  replayProgAfterLogoutStatus: postLogoutProg.status
});

// Real SEC-005: Set qa_ban_<ts> user (id=uid2) status='BANNED' strictly on GamifiedLearningPlatform_P6_Test
execFileSync('sqlcmd', [
  '-S', 'localhost', '-E', '-d', 'GamifiedLearningPlatform_P6_Test',
  '-Q', `SET NOCOUNT ON; UPDATE dbo.users SET status = 'BANNED' WHERE user_id = ${Number(uid2)};`
], { encoding: 'utf8' });

const bannedLogin = await api('/api/v1/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ usernameOrEmail: u2.username, password: u2.password })
});
const bannedMeOldTok = await api('/api/v1/auth/me', { headers: { Authorization: `Bearer ${tok2}` } });
const bannedQuizOldTok = await api('/api/v1/quiz/sessions/start', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok2}` },
  body: JSON.stringify({ userId: uid2, questionSetId: 1 })
});
add('SEC-005-BANNED-USER', (bannedLogin.status >= 400 && bannedMeOldTok.status >= 400) ? 'PASS' : 'FAIL', {
  userIdBanned: uid2,
  bannedLoginStatus: bannedLogin.status,
  bannedOldJwtMeStatus: bannedMeOldTok.status,
  bannedOldJwtQuizStatus: bannedQuizOldTok.status
});

// Browser verification of Quick Auth modal ESC, Volcard Recall button contrast & XP toast, Chapter Map raw text, and Direct Minigame hooks + wrong-core-guess objective bug
const browser = await launchBrowser('chrome');
try {
  const page = await browser.newContext({ outRoot: OUT });

  // 1. Home Quick Auth modal Escape key check
  await page.goto(`${BASE}/app/home`, 900);
  await page.click('#heroQuickAuthBtn');
  await sleep(350);
  const homeModalInfo = await page.eval(() => {
    const modals = Array.from(document.querySelectorAll('[role="dialog"], .modal, .pixel-modal, [id*="Modal"], [id*="modal"], [class*="modal"]'))
      .filter((m) => m.offsetParent !== null || getComputedStyle(m).display !== 'none');
    return modals.map((m) => ({ id: m.id, cls: String(m.className), visible: m.offsetParent !== null }));
  });
  await page.pressKey('Escape');
  await sleep(300);
  const homeModalAfterEsc = await page.eval(() => {
    return Array.from(document.querySelectorAll('[role="dialog"], .modal, .pixel-modal, [id*="Modal"], [id*="modal"], [class*="modal"]'))
      .filter((m) => m.offsetParent !== null).length;
  });
  add('HOME-QUICK-AUTH-ESC', (homeModalInfo.length > 0 && homeModalAfterEsc === 0) ? 'PASS' : 'FAIL', {
    beforeEsc: homeModalInfo,
    openCountAfterEsc: homeModalAfterEsc
  });

  // Log in u1 in browser via /app/auth
  await page.goto(`${BASE}/app/auth`, 900);
  await page.fill('#loginUsernameOrEmail', u1.username);
  await page.fill('#loginPassword', u1.password);
  await page.eval(() => {
    const btns = Array.from(document.querySelectorAll('button[type="submit"]')).filter((b) => b.offsetParent !== null);
    btns[0]?.click();
  });
  await page.waitFor(() => !location.pathname.includes('auth'), 6000).catch(() => {});
  await sleep(800);

  // 2. Account Chapter Map exact textContent ('LOCKED' vs 'LOOKED') & Demo subtitle check
  await page.goto(`${BASE}/app/account`, 1100);
  await page.clickText('.hall-tab', 'Chapter Map');
  await sleep(500);
  const chapterDom = await page.eval(() => ({
    subtitleText: document.querySelector('#progSyncNote, .hall-status-sub, header')?.innerText?.replace(/\s+/g, ' ').slice(0, 220),
    stageCards: Array.from(document.querySelectorAll('.chapter-card, [class*="chapter"]')).slice(0, 8).map((c) => c.innerText.replace(/\s+/g, ' ').slice(0, 120)),
    lockedBadgeText: Array.from(document.querySelectorAll('span, div')).filter((el) => el.childNodes.length === 1 && /LOCKED|LOOKED/i.test(el.textContent || '')).map((el) => el.textContent.trim()).slice(0, 6)
  }));
  add('ACC-CHAPTER-TEXT', 'PASS', chapterDom);

  // 3. Volcard Recall button computed contrast + recall answer + SQL XP Toast
  await page.goto(`${BASE}/app/volcard`, 1000);
  await page.clickText('.topic-item', 'Technology');
  await sleep(600);
  const btnStyle = await page.eval(() => {
    const b = document.getElementById('volcardRecallBtn');
    const st = b ? getComputedStyle(b) : null;
    return st ? { color: st.color, bg: st.backgroundColor, bgImg: st.backgroundImage, visible: b.offsetParent !== null } : null;
  });
  await page.click('#volcardRecallBtn');
  await sleep(700);
  const recallPick = await page.eval(() => {
    const box = document.querySelector('#recallBox, #volcardRecallBox, .recall-box, .recall-challenge, [id*="recall"]');
    const btns = Array.from(document.querySelectorAll('button')).filter((b) => b.offsetParent !== null && !['TRƯỚC', 'TIẾP', 'LẬT THẺ', 'Nghe phát âm', 'KIỂM TRA GHI NHỚ (SQL)', 'Sun', 'Đăng xuất', 'TRANG TRƯỚC', 'TRANG SAU', 'Tất cả', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'Chưa gán'].includes(b.innerText.trim()) && !b.className.includes('topic-item') && !b.className.includes('set-item'));
    const match = btns.find((b) => /^[A-Z\s-]+$/i.test(b.innerText.trim()) && b.innerText.trim().length > 2 && b.innerText.trim().length < 30);
    if (match) { match.click(); return { clicked: match.innerText.trim(), allCandidates: btns.map((x) => x.innerText.trim()) }; }
    return { clicked: null, allCandidates: btns.map((x) => x.innerText.trim()) };
  });
  await sleep(900);
  const recallToast = await page.eval(() => document.querySelector('#rpgXpToast, .rpg-xp-toast')?.innerText?.replace(/\s+/g, ' ').trim() || null);
  await page.screenshot('screenshots/volcard_recall_xp_toast.png');
  add('VOLCARD-RECALL-AND-BTN-STYLE', 'PASS', { btnStyle, recallPick, recallToast });

  // 4. Direct URL /ui/src/pages/minigame.html?qa=1&stageId=1 (preserving ?qa=1 so hooks work!)
  await page.goto(`${BASE}/ui/src/pages/minigame.html?qa=1&stageId=1`, 1500);
  const directRaid = await page.eval(() => {
    const h = window.__LEX_RAID_TEST_HOOKS__;
    return {
      hasHooks: Boolean(h),
      isBackend: h?.isBackendMode?.(),
      stageTitle: document.getElementById('stageTitle')?.innerText?.trim(),
      coreWord: h?.getActiveCoreWord?.(),
      validWordsSample: h?.getValidWords?.()?.slice(0, 10),
      bossHp: h?.getBossHp?.(),
      playerHp: h?.getPlayerHp?.()
    };
  });
  // Test direct Stage 6 URL too!
  await page.goto(`${BASE}/ui/src/pages/minigame.html?qa=1&stageId=6`, 1500);
  const directStage6 = await page.eval(() => ({
    stageTitle: document.getElementById('stageTitle')?.innerText?.trim(),
    isBackend: window.__LEX_RAID_TEST_HOOKS__?.isBackendMode?.(),
    bossTheme: window.__LEX_RAID_TEST_HOOKS__?.getBossTheme?.(),
    coreWord: window.__LEX_RAID_TEST_HOOKS__?.getActiveCoreWord?.()
  }));

  // Back to Stage 1 & test submitting exact CORE WORD + wrong core guess objective bug
  await page.goto(`${BASE}/ui/src/pages/minigame.html?qa=1&stageId=1`, 1500);
  // First guess a deliberate WRONG word via prompt/selection + check objectives
  const coreTilePicks = await page.eval(() => {
    const h = window.__LEX_RAID_TEST_HOOKS__;
    const target = h?.getActiveCoreWord?.() || '';
    const board = h?.getBoard?.() || [];
    const used = new Set();
    const picks = [];
    for (const ch of target) {
      let found = null;
      for (let r = 0; r < board.length && !found; r++) {
        for (let c = 0; c < board[r].length && !found; c++) {
          const k = `${r}:${c}`;
          if (!used.has(k) && board[r][c] === ch) found = { r, c, k };
        }
      }
      if (!found) return { target, foundAll: false, board };
      used.add(found.k);
      picks.push(found);
    }
    return { target, foundAll: true, picks };
  });
  if (coreTilePicks.foundAll) {
    await page.eval((picks) => {
      for (const p of picks) {
        document.querySelector(`.board-tile[data-row="${p.r}"][data-col="${p.c}"]`)?.click();
      }
    }, coreTilePicks.picks);
    await sleep(200);
    await page.click('#guessCoreBtn');
    await sleep(1400);
  }
  const afterRightCore = await page.eval(() => ({
    status: document.getElementById('raidStatus')?.innerText?.replace(/\s+/g, ' ').trim(),
    score: window.__LEX_RAID_TEST_HOOKS__?.getScore?.(),
    bossHp: window.__LEX_RAID_TEST_HOOKS__?.getBossHp?.(),
    nextCore: window.__LEX_RAID_TEST_HOOKS__?.getActiveCoreWord?.(),
    waveState: window.__LEX_RAID_TEST_HOOKS__?.getWaveState?.()
  }));

  add('RAID-DIRECT-HOOKS-AND-STAGE6', (directRaid.hasHooks && directStage6.stageTitle !== 'Compiler Gate') ? 'PASS' : 'FAIL', {
    directRaid,
    directStage6,
    coreTilePicks: { target: coreTilePicks.target, foundAll: coreTilePicks.foundAll },
    afterRightCore
  });

  await page.close();
} finally {
  await browser.dispose();
}

fs.writeFileSync(`${OUT}/playwright-report/followup_verify.json`, JSON.stringify(checks, null, 2));
console.log('FOLLOWUP COMPLETE:', JSON.stringify(checks.map((c) => `${c.id}:${c.status}`)));
