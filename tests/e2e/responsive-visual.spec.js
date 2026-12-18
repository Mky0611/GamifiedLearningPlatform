// @ts-check
const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');

const SCREENSHOT_DIR = path.join(process.cwd(), 'qa-artifacts', 'screenshots');
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

const VIEWPORTS = [
  { name: 'mobile-360', width: 360, height: 800, capture: true },
  { name: 'mobile-390', width: 390, height: 844, capture: true },
  { name: 'tablet-768', width: 768, height: 1024, capture: true },
  { name: 'laptop-1024', width: 1024, height: 768, capture: false },
  { name: 'desktop-1440', width: 1440, height: 900, capture: true },
  { name: 'landscape-844', width: 844, height: 390, capture: true }
];

const PAGES = [
  { key: 'home', url: '/app/home' },
  { key: 'minigame', url: '/app/minigame?qa=1' },
  { key: 'volcard', url: '/app/volcard' },
  { key: 'quiz', url: '/app/quiz' },
  { key: 'account', url: '/app/account' },
  { key: 'auth', url: '/app/auth' }
];

test.describe('LexRaid V1 — Responsive Layout, Asset Integrity & Visual Capture', () => {
  for (const vp of VIEWPORTS) {
    test(`Viewport ${vp.name} (${vp.width}x${vp.height}) — zero horizontal overflow, console errors, or broken images`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      for (const pg of PAGES) {
        // Landscape test focuses on gameplay + key surfaces
        if (vp.name === 'landscape-844' && !['minigame', 'home'].includes(pg.key)) continue;

        const pageErrors = [];
        const consoleErrors = [];
        const failedRequests = [];

        const onPageError = (err) => pageErrors.push(err.message);
        const onConsole = (msg) => {
          if (msg.type() === 'error') consoleErrors.push(msg.text());
        };
        const onResponse = (res) => {
          if (res.status() >= 400 && !res.url().includes('/api/v1/auth/me')) {
            failedRequests.push(`${res.status()} ${res.url()}`);
          }
        };

        page.on('pageerror', onPageError);
        page.on('console', onConsole);
        page.on('response', onResponse);

        await page.goto(pg.url, { waitUntil: 'networkidle' });
        await page.waitForTimeout(350);

        const metrics = await page.evaluate(() => {
          const docEl = document.documentElement;
          const overflow = docEl.scrollWidth - window.innerWidth;
          const brokenImgs = Array.from(document.querySelectorAll('img'))
            .filter((img) => {
              const style = window.getComputedStyle(img);
              if (style.display === 'none' || style.visibility === 'hidden' || img.offsetParent === null) return false;
              return !img.complete || img.naturalWidth === 0;
            })
            .map((img) => img.getAttribute('src'));
          return {
            scrollWidth: docEl.scrollWidth,
            innerWidth: window.innerWidth,
            overflow,
            brokenImgs
          };
        });

        expect(metrics.overflow, `${pg.key} @ ${vp.name}: horizontal overflow ${metrics.overflow}px (${metrics.scrollWidth} > ${metrics.innerWidth})`).toBeLessThanOrEqual(1);
        expect(metrics.brokenImgs, `${pg.key} @ ${vp.name}: broken visible images`).toEqual([]);
        expect(pageErrors, `${pg.key} @ ${vp.name}: uncaught page errors`).toEqual([]);
        expect(consoleErrors, `${pg.key} @ ${vp.name}: console errors`).toEqual([]);
        expect(failedRequests, `${pg.key} @ ${vp.name}: HTTP >= 400`).toEqual([]);

        if (vp.capture && ['desktop-1440', 'tablet-768', 'mobile-390', 'landscape-844'].includes(vp.name)) {
          if (pg.key === 'home' && vp.name === 'desktop-1440') {
            await page.evaluate(async () => {
              for (let y = 0; y <= document.body.scrollHeight; y += 500) {
                window.scrollTo(0, y);
                await new Promise((r) => setTimeout(r, 80));
              }
              window.scrollTo(0, 0);
              await new Promise((r) => setTimeout(r, 250));
            });
          }
          await page.screenshot({
            path: path.join(SCREENSHOT_DIR, `${pg.key}-${vp.name}.png`),
            fullPage: pg.key === 'home' && vp.name === 'desktop-1440'
          });
        }

        page.off('pageerror', onPageError);
        page.off('console', onConsole);
        page.off('response', onResponse);
      }
    });
  }

  test('Dark Mode (Moonlight) screenshot verification on Home & LexRaid desktop', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.addInitScript(() => {
      window.localStorage.setItem('glp.theme', 'moonlight');
    });
    for (const pg of [
      { key: 'home', url: '/app/home' },
      { key: 'minigame', url: '/app/minigame?qa=1' }
    ]) {
      await page.goto(pg.url, { waitUntil: 'networkidle' });
      await page.waitForTimeout(350);
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'moonlight');
      if (pg.key === 'home') {
        await page.evaluate(async () => {
          for (let y = 0; y <= document.body.scrollHeight; y += 500) {
            window.scrollTo(0, y);
            await new Promise((r) => setTimeout(r, 80));
          }
          window.scrollTo(0, 0);
          await new Promise((r) => setTimeout(r, 250));
        });
      }
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `${pg.key}-desktop-1440-moonlight.png`),
        fullPage: pg.key === 'home'
      });
    }
  });
});
