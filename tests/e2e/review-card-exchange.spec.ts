import { expect, test } from '@playwright/test';
import { seedFirstSaveSlot } from './newGame';
import { createNewGame } from '../../src/core/state/newGame';

test('街の交換係は完成カードを消費して報酬を保存する', async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await page.getByRole('menuitem', { name: /はじめから/ }).waitFor();
  const game = createNewGame({ name: 'ハル', grade: 1 });
  game.progress.currentMap = 'aomori-town';
  game.progress.position = { x: 96, y: 496 };
  game.progress.counters['story.prologue'] = 1;
  game.progress.counters['story.hero-identity'] = 1;
  game.progress.counters['story.aomori.first-wild'] = 2;
  game.progress.eventsDone.push('regionboss.aomori.nebuta');
  game.progress.counters['story.town.aomori'] = 1;
  game.progress.counters['story.musubi-dama.guide'] = 1;
  game.progress.counters['visit:aomori-town'] = 1;
  game.learning.reviewStamps = Array.from({ length: 12 }, (_, i) => ({
    questionId: `review-${i}`,
    at: 100,
    x: 0,
    y: 0,
    seed: 0,
  }));
  await seedFirstSaveSlot(page, game);
  await page.getByRole('menuitem', { name: /つづきから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  const canvas = page.locator('#game-root canvas');
  await expect(canvas).toHaveAttribute('data-player-tile', '6,31', { timeout: 30_000 });
  const skip = page.getByRole('button', { name: 'スキップ' });
  if (await skip.isVisible()) await skip.click();
  await page.keyboard.press('ArrowUp');
  await page.getByRole('button', { name: 'はなす' }).click();
  await expect(page.getByText('ふくしゅうの カードが できたら、どうぐと こうかん できるよ！')).toBeVisible({
    timeout: 20_000,
  });
  await page.keyboard.press('z');
  const dialog = page.getByRole('dialog', { name: 'カードを こうかん' });
  await expect(dialog).toContainText('カード 1まい');
  await dialog.getByRole('button', { name: 'こうかんする' }).click();
  await expect(dialog).toContainText('カード 0まい');
  await expect(dialog).toContainText('もらった！');
  await expect(dialog.getByRole('button', { name: 'こうかんする' })).toBeDisabled();
  await expect(dialog).toContainText('カードが あと 1まい ひつようだよ');
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const req = indexedDB.open('nihonquest');
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        const state = await new Promise<{
          learning: { redeemedReviewCards: number };
          inventory: Record<string, number>;
        }>((resolve, reject) => {
          const req = db.transaction('saves').objectStore('saves').get('save:1');
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        db.close();
        return [state.learning.redeemedReviewCards, state.inventory['akita-ogata-okome']];
      }),
    )
    .toEqual([1, 3]);
  await dialog.getByRole('button', { name: /とじる/ }).click();
  await expect(dialog).toBeHidden();
  await page.screenshot({ path: testInfo.outputPath('exchange-stall.png') });
});
