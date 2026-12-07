import fs from 'node:fs';
import { launchBrowser } from './cdp_lib.mjs';

const BASE = process.env.QA_BASE_URL || 'http://127.0.0.1:18090';
const OUT_DIR = 'qa-reports/full-product-audit/2026-12-04';

const routes = [
  '/', '/app/home', '/app/auth', '/app/account', '/app/volcard',
  '/app/quiz', '/app/memory', '/app/speed-math', '/app/code-puzzle',
  '/app/minigame', '/app/typography', '/404.html', '/app/non-existent-route'
];

const browser = await launchBrowser('chrome');
const dump = {};
try {
  const page = await browser.newContext({ outRoot: OUT_DIR });
  for (const r of routes) {
    await page.goto(`${BASE}${r}`, 900);
    dump[r] = await page.eval(() => ({
      finalUrl: location.pathname + location.search,
      title: document.title,
      h1: document.querySelector('h1')?.innerText?.trim() || null,
      controls: Array.from(document.querySelectorAll('a[id],button,input,select,textarea')).map((el) => ({
        tag: el.tagName,
        id: el.id || null,
        name: el.name || null,
        type: el.type || null,
        placeholder: el.placeholder || null,
        href: el.getAttribute('href') || null,
        cls: (el.className || '').toString().slice(0, 50),
        text: (el.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 45),
        visible: el.offsetParent !== null
      }))
    }));
  }
  await page.close();
} finally {
  await browser.dispose();
}
fs.writeFileSync(`${OUT_DIR}/console-logs/dom_inventory.json`, JSON.stringify(dump, null, 2));
console.log('Saved DOM inventory for', Object.keys(dump).length, 'routes');
