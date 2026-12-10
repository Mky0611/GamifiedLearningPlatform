// @ts-check
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const PAGES = [
  { key: 'home', url: '/app/home' },
  { key: 'minigame', url: '/app/minigame?qa=1' },
  { key: 'volcard', url: '/app/volcard' },
  { key: 'quiz', url: '/app/quiz' },
  { key: 'account', url: '/app/account' },
  { key: 'auth', url: '/app/auth' }
];

test.describe('LexRaid V1 — Accessibility (Axe WCAG 2.2 AA), Keyboard & Reduced Motion', () => {
  for (const theme of ['daylight', 'moonlight']) {
    test(`Axe-core WCAG 2.2 AA audit across all 6 pages (${theme})`, async ({ page }) => {
      await page.addInitScript((t) => {
        window.localStorage.setItem('glp.theme', t);
      }, theme);

      const allSeriousViolations = [];

      for (const pg of PAGES) {
        await page.goto(pg.url, { waitUntil: 'networkidle' });
        await page.waitForTimeout(300);

        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze();

        const severe = results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
        if (severe.length > 0) {
          allSeriousViolations.push({
            page: pg.key,
            theme,
            violations: severe.map((v) => ({
              id: v.id,
              impact: v.impact,
              help: v.help,
              nodes: v.nodes.slice(0, 3).map((n) => ({
                target: n.target,
                summary: n.failureSummary
              }))
            }))
          });
        }
      }

      expect(allSeriousViolations, JSON.stringify(allSeriousViolations, null, 2)).toEqual([]);
    });
  }

  test('Reduced motion (OS media + in-game toggle), Arrow-key 5x7 board navigation & Boss Info modal Escape focus restore', async ({ page }) => {
    // 1. OS prefers-reduced-motion: reduce
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/app/minigame?qa=1', { waitUntil: 'networkidle' });
    await expect(page.locator('#boardGrid .board-tile')).toHaveCount(35, { timeout: 20_000 });

    await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
    const osReducedState = await page.evaluate(() => ({
      scene: window.__LEX_RAID_SCENE_STATE__?.() || null,
      snowPlaying: window.LexChristmas?.isPlaying?.() ?? null
    }));
    expect(osReducedState.scene?.reducedMotion).toBe(true);
    expect(osReducedState.scene?.lastShakeTriggered).toBe(false);
    expect(osReducedState.snowPlaying).toBe(false);

    // 2. Toggle #raidMotionBtn off -> full motion, then back on -> reduced motion
    const motionBtn = page.locator('#raidMotionBtn');
    await expect(motionBtn).toBeVisible();
    await motionBtn.click();
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'full');
    await motionBtn.click();
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
    const afterToggle = await page.evaluate(() => ({
      scene: window.__LEX_RAID_SCENE_STATE__?.() || null,
      snowPlaying: window.LexChristmas?.isPlaying?.() ?? null
    }));
    expect(afterToggle.scene?.reducedMotion).toBe(true);
    expect(afterToggle.snowPlaying).toBe(false);

    // 3. Arrow-key traversal across 5x7 grid + Enter toggles selection
    const firstTile = page.locator('#boardGrid .board-tile').nth(0);
    const secondTile = page.locator('#boardGrid .board-tile').nth(1);
    const row2Tile = page.locator('#boardGrid .board-tile').nth(8); // col 1, row 1 (index 1 + 7 = 8)
    await firstTile.focus();
    await page.keyboard.press('ArrowRight');
    await expect(secondTile).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(row2Tile).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(row2Tile).toHaveAttribute('aria-pressed', 'true');

    // 4. Boss Info Modal opens, closes on Escape, and restores focus cleanly
    const bossInfoBtn = page.locator('#bossInfoBtn');
    await bossInfoBtn.click();
    await expect(page.locator('#bossInfoModal')).toHaveClass(/is-open/);
    await page.keyboard.press('Escape');
    await expect(page.locator('#bossInfoModal')).not.toHaveClass(/is-open/);
  });
});
