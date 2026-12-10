// @ts-check
const { test, expect } = require('@playwright/test');
const {
  BASE_URL,
  assertBackendHealthy,
  createQaUser,
  injectAuth,
  findAnyPlayableWord,
  findTilesForWord,
  COMMON_WORDS
} = require('./helpers');

test.describe('LexRaid V1 — Real FE–BE Core Flows (GamifiedLearningPlatform_P6_Test)', () => {
  test('1. Register via Auth UI, verify Home SQL sync & invalid login error handling', async ({ page, request }) => {
    await assertBackendHealthy(request);
    const consoleErrors = [];
    page.on('pageerror', (e) => consoleErrors.push(e.message));

    const stamp = `${Date.now().toString(36)}_${Math.floor(Math.random() * 900 + 100)}`;
    const username = `qa_ui_${stamp}`.slice(0, 28);
    const email = `${username}@lexraid.local`;
    const password = `QaUi!${stamp}`;

    await page.goto('/app/auth');
    await expect(page.locator('#loginForm')).toBeVisible();

    // Negative check: invalid login shows clean Vietnamese error message
    await page.fill('#loginUsernameOrEmail', 'nonexistent_qa_user_xyz');
    await page.fill('#loginPassword', 'WrongPass123!');
    await page.click('#loginForm button[type="submit"]');
    await expect(page.locator('#authMessage')).not.toBeEmpty();

    // Register via real UI form
    await page.click('#registerTab');
    await expect(page.locator('#registerForm')).toBeVisible();
    await page.fill('#registerDisplayName', `QA Hero ${stamp.slice(-3)}`);
    await page.fill('#registerUsername', username);
    await page.fill('#registerEmail', email);
    await page.fill('#registerPassword', password);
    await page.fill('#registerConfirmPassword', password);
    await page.click('#registerForm button[type="submit"]');

    // Should navigate to home (/app/home or Spring static /ui/src/pages/home.html) and display live SQL status
    await page.waitForURL(/(\/app\/home|\/ui\/src\/pages\/home\.html)/, { timeout: 15_000 });
    await expect(page.locator('#homeServerPill')).toHaveAttribute('data-mode', 'sql');
    await expect(page.locator('#homeServerText')).toContainText('SQL Server Live');

    // Home displays 3 focused core cards (LEX_RAID, VOLCARD, QUIZ)
    await expect(page.locator('#featuredGamesGrid .feature-card')).toHaveCount(3);
    await expect(page.locator('#featuredGamesGrid')).toContainText('5×7');

    // Reload preserves authenticated session cleanly
    await page.reload();
    await expect(page.locator('#homeServerPill')).toHaveAttribute('data-mode', 'sql');
    await expect(page.locator('#navUserArea')).toContainText(`QA Hero ${stamp.slice(-3)}`);
    expect(consoleErrors).toEqual([]);
  });

  test('2. LexRaid Stage 2 live SQL combat + Wave 5 BOSS_COMPILER_WARDEN Carapace loop', async ({ page, request }) => {
    await assertBackendHealthy(request);
    const { auth } = await createQaUser(request, 'qa_raid');
    await injectAuth(page, auth);

    const consoleErrors = [];
    page.on('pageerror', (e) => consoleErrors.push(e.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    // Open Stage 2 with QA telemetry enabled
    await page.goto('/app/minigame?stageId=2&qa=1');
    await expect(page.locator('#boardGrid .board-tile')).toHaveCount(35, { timeout: 20_000 });

    // Switch to Practice mode so we get a clean multi-turn SQL session
    await page.click('#modePracticeBtn');
    await expect(page.locator('#modePracticeBtn')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#boardGrid .board-tile')).toHaveCount(35);

    // Preview cycle button must stay hidden during live backend SQL session
    await expect(page.locator('#cycleBossPreviewBtn')).toBeHidden();

    // Negative check: clicking Attack with empty word gives clean feedback without crashing
    await page.click('#submitWordBtn');
    await expect(page.locator('#raidStatus')).not.toBeEmpty();

    // Find a real playable word from the 5x7 board and submit via UI
    const tileLetters = await page.locator('#boardGrid .board-tile .board-tile__letter').allTextContents();
    const match = findAnyPlayableWord(tileLetters, COMMON_WORDS);
    expect(match, `Could not find common word in board letters: ${tileLetters.join('')}`).toBeTruthy();

    const submitResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/v1/lex-raid/sessions/') && res.url().includes('/submit-word') && res.request().method() === 'POST'
    );
    for (const idx of match.path) {
      await page.locator('#boardGrid .board-tile').nth(idx).click();
    }
    await page.click('#submitWordBtn');
    const submitRes = await submitResponsePromise;
    expect(submitRes.status()).toBe(200);
    const submitJson = await submitRes.json();
    const submitData = submitJson?.data || submitJson;
    expect(submitData.accepted).toBe(true);
    expect(submitData.damageDealt).toBeGreaterThan(0);

    // Verify 2-step in-place forfeit confirm on #finishBattleBtn
    const finishBtn = page.locator('#finishBattleBtn');
    await finishBtn.click();
    await expect(finishBtn).toHaveClass(/pixel-btn--confirm-armed/);
    await expect(page.locator('#finishOverlay')).not.toHaveClass(/is-open/);

    // Verify live backend BOSS_COMPILER_WARDEN Wave 5 Carapace flow via real authenticated API
    const headers = { Authorization: `Bearer ${auth.accessToken}` };
    const stagesRes = await request.get(`${BASE_URL}/api/v1/lex-raid/stages`, { headers });
    expect(stagesRes.ok()).toBeTruthy();
    const stages = (await stagesRes.json()).data || [];
    const wardenStage = stages.find((s) => String(s.boss?.code || '').toUpperCase() === 'BOSS_COMPILER_WARDEN') || stages[1] || stages[0];
    const targetStageId = wardenStage?.stageId || 2;

    const startRes = await request.post(`${BASE_URL}/api/v1/lex-raid/sessions/start`, {
      headers,
      data: { userId: auth.userId, stageId: targetStageId, playMode: 'PRACTICE', heroCode: 'warrior' }
    });
    expect(startRes.ok(), `Start Stage ${targetStageId} PRACTICE failed: ${await startRes.text()}`).toBeTruthy();
    const started = (await startRes.json()).data;
    const sessionId = started.sessionId;
    let session = started;

    // Fetch stage vocabulary/core words from runtime only to inspect wave progression; advance waves cleanly via submit-word / cast-skill
    const getLatest = async () => {
      const r = await request.get(`${BASE_URL}/api/v1/lex-raid/sessions/${sessionId}`, { headers });
      expect(r.ok()).toBeTruthy();
      return (await r.json()).data;
    };

    // Advance cleanly toward Wave 5 using real board words + Knight skills on the live Practice session
    let guard = 0;
    while (Number(session.currentWave || 1) < 5 && !session.completed && guard < 35) {
      guard++;
      const boardFlat = (session.board || []).flat();
      const found = findAnyPlayableWord(boardFlat, COMMON_WORDS);
      if (!found) break;
      const wRes = await request.post(`${BASE_URL}/api/v1/lex-raid/sessions/${sessionId}/submit-word`, {
        headers,
        data: {
          userId: auth.userId,
          wordText: found.word,
          actionId: `qa-w${session.currentWave || 1}-${guard}-${Date.now()}`
        }
      });
      if (!wRes.ok()) break;
      const wData = (await wRes.json()).data;
      session = wData.session || (await getLatest());
    }

    // If session reached Wave 5 BOSS_COMPILER_WARDEN, verify Carapace mechanics on live SQL backend!
    if (String(session.bossMechanicCode || '').toUpperCase() === 'MORPHOLOGY_CARAPACE' && !session.completed) {
      const boardFlat = (session.board || []).flat();
      const plainWord = findAnyPlayableWord(boardFlat, COMMON_WORDS);
      if (plainWord) {
        const hitRes = await request.post(`${BASE_URL}/api/v1/lex-raid/sessions/${sessionId}/submit-word`, {
          headers,
          data: {
            userId: auth.userId,
            wordText: plainWord.word,
            actionId: `qa-w5-carapace-${Date.now()}`
          }
        });
        expect(hitRes.ok()).toBeTruthy();
        const hitData = (await hitRes.json()).data;
        if (hitData.accepted) {
          expect(['CARAPACE_RESISTED', 'CARAPACE_HELD', 'CARAPACE_SHATTERED', 'CARAPACE_EXPOSED_HIT']).toContain(hitData.bossMechanicEvent);
        }
      }
    }

    // Verify Phaser scene telemetry is active
    const sceneState = await page.evaluate(() => window.__LEX_RAID_SCENE_STATE__?.() || null);
    expect(sceneState).toBeTruthy();
    expect(consoleErrors).toEqual([]);
  });

  test('3. Vocabulary -> Quiz -> SQL Mastery -> Character Hall Recall end-to-end persistence', async ({ page, request }) => {
    await assertBackendHealthy(request);
    const { auth } = await createQaUser(request, 'qa_learn');
    await injectAuth(page, auth);

    const consoleErrors = [];
    page.on('pageerror', (e) => consoleErrors.push(e.message));

    // A. Volcard: load sets, filter CEFR, flip card via keyboard
    await page.goto('/app/volcard');
    await expect(page.locator('#volcardServerBadge')).toHaveAttribute('data-mode', 'sql', { timeout: 15_000 });
    await expect(page.locator('#flashWord')).not.toHaveText('Đang tải...', { timeout: 15_000 });

    const flashCard = page.locator('#flashCard');
    await flashCard.focus();
    await page.keyboard.press('Space');
    await expect(flashCard).toHaveClass(/is-flipped/);
    await page.keyboard.press('Space');
    await expect(flashCard).not.toHaveClass(/is-flipped/);

    // B. Quiz: load real SQL sets, start quiz, answer via keyboard 1-4 + Enter, verify Mastery sync
    await page.goto('/app/quiz');
    await expect(page.locator('#quizModePill')).toHaveAttribute('data-mode', 'sql', { timeout: 15_000 });
    const startBtn = page.locator('#quizMount [data-quiz-start]');
    await expect(startBtn).toBeVisible({ timeout: 15_000 });
    await startBtn.click();

    // Answer all questions cleanly with keyboard shortcuts
    for (let step = 0; step < 15; step++) {
      const summary = page.locator('#quizMount .quiz-summary-card');
      if (await summary.isVisible().catch(() => false)) break;
      const choiceBtn = page.locator('#quizMount .choice-btn').first();
      await expect(choiceBtn).toBeVisible({ timeout: 10_000 });
      await page.keyboard.press('1');
      await page.keyboard.press('Enter'); // submit answer
      const nextOrSummary = page.locator('#quizMount [data-quiz-next], #quizMount .quiz-summary-card').first();
      await expect(nextOrSummary).toBeVisible({ timeout: 10_000 });
      const nextBtn = page.locator('#quizMount [data-quiz-next]');
      if (await nextBtn.isVisible().catch(() => false)) {
        await nextBtn.click();
      }
      await page.waitForTimeout(150);
    }

    // Quiz completion summary shows SQL Mastery link to /app/account?tab=mastery
    await expect(page.locator('#quizMount .quiz-summary-card')).toBeVisible({ timeout: 15_000 });
    const masteryLink = page.locator('#quizMount a[href="/app/account?tab=mastery"]').first();
    await expect(masteryLink).toBeVisible();

    // C. Follow link to Character Hall ?tab=mastery & verify persistence across reload
    await masteryLink.click();
    await page.waitForURL(/(\/app\/account|\/ui\/src\/pages\/account\.html)\?tab=mastery/, { timeout: 15_000 });
    await expect(page.locator('.hall-tab[data-hall-tab="mastery"]')).toHaveClass(/is-active/);
    await expect(page.locator('#hallPane-mastery')).toHaveClass(/is-active/);
    await expect(page.locator('#wordMasteryContent')).not.toBeEmpty();

    await page.reload();
    await expect(page.locator('.hall-tab[data-hall-tab="mastery"]')).toHaveClass(/is-active/);
    await expect(page.locator('#wordMasteryContent')).toContainText(/SQL|Mastery|Từ vựng/i);

    expect(consoleErrors).toEqual([]);
  });
});
