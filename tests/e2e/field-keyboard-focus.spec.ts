import { expect, test } from '@playwright/test';
import { seedFirstSaveSlot } from './newGame';
import { createNewGame } from '../../src/core/state/newGame';

for (const key of ['Enter', 'Space']) {
  test(`フォーカスした地図ボタンへ ${key} を押しても隣のNPCと会話しない`, async ({ page }) => {
    test.setTimeout(90000);
    await page.goto('/');
    await page.getByRole('menuitem', { name: /はじめから/ }).waitFor();
    const game = createNewGame({ name: 'ハル', grade: 1 });
    game.progress.currentMap = 'aomori-town';
    game.progress.position = { x: 208, y: 496 };
    for (const flag of [
      'story.prologue',
      'story.town.aomori',
      'story.musubi-dama.guide',
      'visit:aomori-town',
    ])
      game.progress.counters[flag] = 1;
    await seedFirstSaveSlot(page, game);
    await page.getByRole('menuitem', { name: /つづきから/ }).click();
    await page.getByRole('button', { name: /スロット 1/ }).click();
    await expect(page.locator('#game-root canvas')).toHaveAttribute('data-input-ready', 'true', {
      timeout: 45000,
    });
    await page.keyboard.press('ArrowUp');
    await expect(page.getByRole('button', { name: 'はなす' })).toBeVisible();
    await page.getByRole('button', { name: /青森県の ちずを ひらく/ }).press(key);
    await expect(page.locator('.nq-dlg')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /ちずを とじる|とじる/ }).first()).toBeVisible();
  });
}
