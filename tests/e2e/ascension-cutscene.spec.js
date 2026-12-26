// @ts-check
const { test, expect } = require('@playwright/test');

test.describe('LexRaid V2 — Holy Paladin 18s Ascension Cutscene, Dodge & 50-Floor Tower', () => {
  test('Minigame Ascension Strip, Dodge, 18s Cutscene Acts, Space Skip & 50-Floor Tower Blessing Modal', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
    });

    await page.goto('/app/minigame?qa=1', { waitUntil: 'networkidle' });
    await expect(page.locator('#boardGrid .board-tile')).toHaveCount(35, { timeout: 20_000 });

    // 1. Ascension strip & Dodge button visible and functional
    const ascendBtn = page.locator('#paladinAscendBtn');
    const dodgeBtn = page.locator('#quickDodgeBtn');
    const towerBtn = page.locator('#modeTowerBtn');
    await expect(ascendBtn).toBeVisible();
    await expect(dodgeBtn).toBeVisible();
    await expect(towerBtn).toBeVisible();

    await dodgeBtn.click();
    await page.waitForTimeout(250);

    // 2. Toggle 50-Floor Ascension Tower HUD and select 1 of 3 Blessings
    await towerBtn.click();
    const towerHud = page.locator('#towerHudBar');
    await expect(towerHud).toBeVisible();
    await expect(towerHud).toContainText('TẦNG 1 / 50');

    await page.locator('#towerAdvanceDemoBtn').click();
    const modal = page.locator('#towerBlessingModal');
    await expect(modal).toBeVisible();
    await expect(page.locator('#towerBlessingGrid .tower-blessing-card')).toHaveCount(3);
    await page.locator('#towerBlessingGrid .tower-blessing-card').first().click();
    await expect(modal).toBeHidden();
    await expect(towerHud).toContainText('TẦNG 2 / 50');

    // 3. Trigger Holy Paladin 60fps Anime Cutscene -> verify video/stage overlay opens & Space skips cleanly
    await ascendBtn.click();
    const cinema = page.locator('#lexCutsceneCinema');
    await expect(cinema).toBeVisible({ timeout: 5000 });
    await expect(page.locator('#lexCutsceneVideo, #lexCutsceneCanvas').first()).toBeVisible();
    await page.waitForTimeout(900);

    await page.keyboard.press('Space');
    await expect(cinema).toBeHidden({ timeout: 5000 });

    // Ascended Form indicator active after Ultimate
    await expect(page.locator('#ascensionStatusLabel')).toContainText('THÁNH KỴ SĨ');
    expect(errors, errors.join('\n')).toEqual([]);
  });

  test('Holy Paladin Cutscene respects Reduced Motion (calm showcase, zero errors)', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/app/minigame?qa=1', { waitUntil: 'networkidle' });
    await expect(page.locator('#paladinAscendBtn')).toBeVisible({ timeout: 15_000 });

    await page.locator('#paladinAscendBtn').click();
    const cinema = page.locator('#lexCutsceneCinema');
    await expect(cinema).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(450);

    await page.locator('#lexCutsceneSkipBtn').click();
    await expect(cinema).toBeHidden({ timeout: 5000 });
    expect(errors).toEqual([]);
  });

  test('Character Hall Training Dummy launches Holy Paladin 18s Cutscene cleanly', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/app/account', { waitUntil: 'networkidle' });
    // Sidebar showcase button is immediately visible on Tab 1
    await expect(page.locator('#playPaladinHeroShowcaseBtn')).toBeVisible({ timeout: 15_000 });

    // Switch to Spellbook tab and launch from Training Dummy button
    await page.locator('[data-hall-tab="spellbook"]').click();
    const dummyBtn = page.locator('#playPaladinCutsceneDummyBtn');
    await expect(dummyBtn).toBeVisible({ timeout: 10_000 });

    await dummyBtn.click();
    const cinema = page.locator('#lexCutsceneCinema');
    await expect(cinema).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(600);
    await page.keyboard.press('Escape');
    await expect(cinema).toBeHidden({ timeout: 5000 });
    expect(errors).toEqual([]);
  });
});
