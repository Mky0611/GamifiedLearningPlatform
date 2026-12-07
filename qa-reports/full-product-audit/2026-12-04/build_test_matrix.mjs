import fs from 'node:fs';

const OUT = 'qa-reports/full-product-audit/2026-12-04';
const p1 = JSON.parse(fs.readFileSync(`${OUT}/playwright-report/part1_results.json`, 'utf8'));
const p2 = JSON.parse(fs.readFileSync(`${OUT}/playwright-report/part2_results.json`, 'utf8'));
const fu = JSON.parse(fs.readFileSync(`${OUT}/playwright-report/followup_verify.json`, 'utf8'));

const rows = [
  { id: 'BASE-STATIC-P4B', module: 'Static Hygiene', category: 'Assets/Nav/Tokens', status: 'PASS', details: '43/43 checks PASS (exit 0)', evidence: 'src/main/resources/tools/test_p4b_verification.py' },
  { id: 'BASE-CASE-SENS', module: 'Static Hygiene', category: 'Phaser Asset Case', status: 'PASS', details: '544 files indexed, 134 Phaser URLs, 0 missing/mismatch (exit 0)', evidence: 'src/main/resources/tools/check_case_sensitivity.py' },
  { id: 'BASE-SMOKE-CHECK', module: 'Static Hygiene', category: 'HTML/JS Crossref', status: 'FAIL', details: 'exit 1: 0 JS syntax errors; 3 dynamic DOM ID warnings in minigame.js + 1 template-literal in account.js', evidence: 'src/main/resources/tools/smoke_check.py' },
  { id: 'BASE-SEC-SCANNER-UT', module: 'Security Tooling', category: 'Scanner Unit Tests', status: 'PASS', details: '13/13 PASS (exit 0)', evidence: 'src/main/resources/tools/test_security_scanner.py' },
  { id: 'BASE-SEO', module: 'SEO', category: 'Static Routes/Schema', status: 'PASS', details: '11 routes + sitemap + robots + 404 + JSON-LD + og:image PASS (exit 0)', evidence: 'src/main/resources/tools/verify_seo.js' },
  { id: 'BASE-CONTRAST-LOCAL', module: 'Accessibility', category: 'Contrast Static Tool', status: 'PASS', details: '34 views (daylight/moonlight/combat) 0 issues (exit 0)', evidence: 'src/main/resources/tools/audit_contrast_chromium.js' },
  { id: 'BASE-PROD-PROBE', module: 'Production Static', category: 'Vercel demo-static', status: 'PASS', details: '16/16 GET 200 on Vercel demo-static ONLY (P2 NOT deployed to Prod)', evidence: 'src/main/resources/tools/probe_deployment.py' },
  { id: 'BASE-JAVA-UNIT', module: 'Backend Unit', category: 'JUnit 5 Java 21', status: 'PASS', details: '44/44 PASS across 10 test classes (exit 0)', evidence: 'pom.xml' },
  { id: 'BASE-SQL-IT', module: 'SQL Integration', category: 'Spring Boot P6_Test', status: 'PASS', details: '3/3 PASS (MainTests, P2VolcardQuizIntegrationTest, P61SqlServerIntegrationTest; exit 0)', evidence: 'pom.xml' }
];

for (const r of p1) rows.push(r);
for (const r of p2.results) rows.push(r);
for (const c of fu) {
  rows.push({
    id: `FU-${c.id}`,
    module: c.id.startsWith('SEC') ? 'Security' : (c.id.startsWith('ROUTE') ? 'Routing' : 'Verification'),
    category: 'Follow-up Direct Check',
    status: c.status,
    details: JSON.stringify(c.data),
    evidence: `${OUT}/playwright-report/followup_verify.json`
  });
}

// Explicitly record Blocked/Not-Tested tool scopes per prompt rules
rows.push(
  { id: 'BLOCKED-FIREFOX-WEBKIT', module: 'Compatibility', category: 'Firefox/WebKit E2E', status: 'BLOCKED', details: 'Playwright & WebDriver packages not installed in offline/unapproved environment (Firefox binary present, automation driver missing)', evidence: '' },
  { id: 'BLOCKED-AXE-CLI', module: 'Accessibility', category: 'axe-core Automation', status: 'BLOCKED', details: '@axe-core/playwright not installed; replaced with Chrome CDP Accessibility.getFullAXTree + custom WCAG DOM audit', evidence: `${OUT}/axe/a11y_audit.json` },
  { id: 'BLOCKED-LIGHTHOUSE-CLI', module: 'Performance', category: 'Lighthouse CLI', status: 'BLOCKED', details: 'lighthouse CLI not installed; replaced with Chrome CDP Performance.getMetrics + PerformanceObserver + Tracing', evidence: `${OUT}/lighthouse/performance_metrics.json` },
  { id: 'BLOCKED-VIDEO-REC', module: 'Evidence', category: 'Video Capture', status: 'BLOCKED', details: 'Playwright video recording unavailable without playwright package; captured 55 PNG screenshots + 2 Chrome traces', evidence: `${OUT}/traces/` }
);

function csvCell(v) {
  const s = String(v ?? '').replace(/"/g, '""');
  return `"${s}"`;
}
const csv = ['ID,Module,Category,Status,Details,Evidence', ...rows.map((r) => [r.id, r.module, r.category, r.status, r.details, r.evidence].map(csvCell).join(','))].join('\n');
fs.writeFileSync(`${OUT}/TEST_MATRIX.csv`, csv);

const counts = {
  total: rows.length,
  pass: rows.filter((r) => r.status === 'PASS').length,
  fail: rows.filter((r) => r.status === 'FAIL').length,
  blocked: rows.filter((r) => r.status === 'BLOCKED').length
};

const html = `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<title>Lex Raid Automated Browser Audit Report (2026-12-04)</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; margin: 24px; background: #14171f; color: #eceff4; }
  h1, h2 { color: #f6c344; }
  .summary { display: flex; gap: 16px; margin-bottom: 20px; }
  .card { background: #1e2330; border: 1px solid #353d52; padding: 12px 18px; border-radius: 8px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { border: 1px solid #353d52; padding: 8px 10px; text-align: left; vertical-align: top; }
  th { background: #262c3d; }
  .PASS { color: #4ade80; font-weight: 700; }
  .FAIL { color: #f87171; font-weight: 700; }
  .BLOCKED { color: #fbbf24; font-weight: 700; }
  code { word-break: break-word; }
</style>
</head>
<body>
<h1>Lex Raid — Automated Browser & QA Report</h1>
<p>Runner: Node.js v24 + Google Chrome 158 (Chrome DevTools Protocol <code>--remote-debugging-pipe</code>) + Edge Chromium spot-check. Target DB: <code>GamifiedLearningPlatform_P6_Test</code>.</p>
<div class="summary">
  <div class="card">Total Checks: <strong>${counts.total}</strong></div>
  <div class="card">PASS: <strong class="PASS">${counts.pass}</strong></div>
  <div class="card">FAIL: <strong class="FAIL">${counts.fail}</strong></div>
  <div class="card">BLOCKED: <strong class="BLOCKED">${counts.blocked}</strong></div>
</div>
<table>
  <thead><tr><th>ID</th><th>Module</th><th>Category</th><th>Status</th><th>Details</th><th>Evidence</th></tr></thead>
  <tbody>
    ${rows.map((r) => `<tr><td><code>${r.id}</code></td><td>${r.module}</td><td>${r.category}</td><td class="${r.status}">${r.status}</td><td><code>${String(r.details).replace(/</g, '&lt;')}</code></td><td><code>${r.evidence}</code></td></tr>`).join('\n')}
  </tbody>
</table>
</body>
</html>`;
fs.writeFileSync(`${OUT}/playwright-report/index.html`, html);
console.log('BUILT MATRIX & HTML REPORT:', counts);
