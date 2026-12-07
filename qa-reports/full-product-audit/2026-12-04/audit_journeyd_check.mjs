import fs from 'node:fs';
import { launchBrowser, sleep } from './cdp_lib.mjs';

const BASE = process.env.QA_BASE_URL || 'http://127.0.0.1:18090';
const OUT = 'qa-reports/full-product-audit/2026-12-04';
const ts = Date.now();
const uA = { username: `qa_da_${ts}`, email: `qa_da_${ts}@test.local`, displayName: `Switch A ${String(ts).slice(-4)}`, password: `QaDA!${String(ts).slice(-4)}a` };
const uB = { username: `qa_db_${ts}`, email: `qa_db_${ts}@test.local`, displayName: `Switch B ${String(ts).slice(-4)}`, password: `QaDB!${String(ts).slice(-4)}b` };

const regA = await fetch(`${BASE}/api/v1/auth/register`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(uA) }).then((r) => r.json());
const regB = await fetch(`${BASE}/api/v1/auth/register`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(uB) }).then((r) => r.json());
const authA = regA.data;
const authB = regB.data;

const browser = await launchBrowser('chrome');
let res = {};
try {
  const page = await browser.newContext({ outRoot: OUT });
  await page.goto(`${BASE}/app/auth`, 900);
  await page.fill('#loginUsernameOrEmail', uA.username);
  await page.fill('#loginPassword', uA.password);
  await page.eval(() => {
    const btns = Array.from(document.querySelectorAll('button[type="submit"]')).filter((b) => b.offsetParent !== null);
    btns[0]?.click();
  });
  await page.waitFor(() => !location.pathname.includes('auth'), 7000).catch(() => {});
  await sleep(600);

  const apiKeys = await page.eval(() => ({
    appApiKeys: Object.keys(window.appApi || {}),
    localStorageKeys: Object.keys(localStorage),
    loggedInUser: window.appApi?.getAuth?.()?.username
  }));

  let releasePendingA = null;
  await page.enableIntercept(async (p, pg) => {
    if (p.request.url.includes('/api/v1/account/profile') && !releasePendingA) {
      releasePendingA = () => pg.send('Fetch.continueRequest', { requestId: p.requestId }).catch(() => {});
      return true;
    }
    return false;
  });

  await page.goto(`${BASE}/app/account`, 400);
  // Immediately switch session cleanly to User B while A's profile response is still in flight
  await page.eval((b) => {
    window.appApi?.logout?.();
    window.appApi?.saveAuth?.(b);
  }, authB);
  await sleep(200);
  if (releasePendingA) releasePendingA();
  await page.disableIntercept();
  await sleep(800);

  const afterRace = await page.eval(() => ({
    storedUser: window.appApi?.getAuth?.()?.username,
    storedDisplay: window.appApi?.getAuth?.()?.displayName,
    navPillText: document.querySelector('.nav-auth-pill')?.innerText?.replace(/\s+/g, ' ').trim(),
    leftCardName: document.querySelector('.account-name, .profile-name, h2, aside')?.innerText?.replace(/\s+/g, ' ').slice(0, 120)
  }));

  res = { apiKeys, afterRace, leakedAToB: afterRace.storedUser !== uB.username || (afterRace.navPillText || '').includes('Switch A') || (afterRace.leftCardName || '').includes('Switch A') };
  await page.close();
} finally {
  await browser.dispose();
}

fs.writeFileSync(`${OUT}/playwright-report/journeyd_verify.json`, JSON.stringify(res, null, 2));
console.log('JOURNEY D VERIFIED:', JSON.stringify({ leakedAToB: res.leakedAToB, storedUser: res.afterRace?.storedUser, navPill: res.afterRace?.navPillText }));
