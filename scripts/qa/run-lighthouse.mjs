import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import lighthouse from 'lighthouse';
import desktopConfig from 'lighthouse/core/config/desktop-config.js';

const require = createRequire(import.meta.url);
const { chromium } = require('@playwright/test');

const BASE_URL = process.env.BASE_URL || 'http://localhost:8086';
const OUT_DIR = path.join(process.cwd(), 'qa-artifacts', 'lighthouse');
fs.mkdirSync(OUT_DIR, { recursive: true });

const ROUTES = [
  { key: 'home', path: '/app/home' },
  { key: 'minigame', path: '/app/minigame' },
  { key: 'volcard', path: '/app/volcard' },
  { key: 'quiz', path: '/app/quiz' },
  { key: 'account', path: '/app/account' },
  { key: 'auth', path: '/app/auth' }
];

async function run() {
  const port = 9222 + Math.floor(Math.random() * 200);
  const browser = await chromium.launch({
    headless: true,
    args: [
      `--remote-debugging-port=${port}`,
      '--no-sandbox',
      '--disable-dev-shm-usage'
    ]
  });

  const summary = [];

  try {
    for (const route of ROUTES) {
      const url = `${BASE_URL}${route.path}`;
      const result = await lighthouse(
        url,
        {
          port,
          output: 'json',
          logLevel: 'error',
          onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo']
        },
        desktopConfig
      );

      const lhr = result.lhr;
      fs.writeFileSync(
        path.join(OUT_DIR, `${route.key}.json`),
        JSON.stringify(lhr, null, 2),
        'utf8'
      );

      const scores = {
        page: route.key,
        performance: Math.round((lhr.categories.performance?.score || 0) * 100),
        accessibility: Math.round((lhr.categories.accessibility?.score || 0) * 100),
        bestPractices: Math.round((lhr.categories['best-practices']?.score || 0) * 100),
        seo: Math.round((lhr.categories.seo?.score || 0) * 100),
        cls: Number((lhr.audits['cumulative-layout-shift']?.numericValue || 0).toFixed(3)),
        lcpMs: Math.round(lhr.audits['largest-contentful-paint']?.numericValue || 0)
      };

      const failingAudits = Object.values(lhr.audits)
        .filter((a) => a.score !== null && a.score < 0.9 && a.scoreDisplayMode !== 'informative' && a.scoreDisplayMode !== 'notApplicable')
        .map((a) => ({ id: a.id, title: a.title, score: Math.round(a.score * 100), displayValue: a.displayValue || '' }))
        .slice(0, 6);

      summary.push({ ...scores, failingAudits });
      console.log(
        `[Lighthouse] ${route.key.padEnd(10)} | Perf: ${String(scores.performance).padStart(3)} | A11y: ${String(scores.accessibility).padStart(3)} | BP: ${String(scores.bestPractices).padStart(3)} | SEO: ${String(scores.seo).padStart(3)} | LCP: ${String(scores.lcpMs).padStart(4)}ms | CLS: ${scores.cls}`
      );
      if (failingAudits.length) {
        for (const fa of failingAudits) {
          console.log(`   - (${fa.score}) ${fa.id}: ${fa.title}${fa.displayValue ? ' [' + fa.displayValue + ']' : ''}`);
        }
      }
    }
  } finally {
    await browser.close();
  }

  fs.writeFileSync(path.join(OUT_DIR, 'summary.json'), JSON.stringify(summary, null, 2), 'utf8');
  console.log(`\nSaved Lighthouse reports to ${OUT_DIR}`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
