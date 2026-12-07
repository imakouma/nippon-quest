import { expect, test } from '@playwright/test';
import { AOMORI_FIRST_WILD_COUNTER } from '../../src/core/progression/battleTutorial';
import { createNewGame } from '../../src/core/state/newGame';
import { seedFirstSaveSlot } from './newGame';

test('青森フィールドの実在名所60点をマップの位置に描く', async ({ page }) => {
  test.setTimeout(120_000);
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  const state = createNewGame({ name: 'ハル', grade: 1 });
  state.progress.counters['story.prologue'] = 1;
  state.progress.counters[AOMORI_FIRST_WILD_COUNTER] = 2;
  await seedFirstSaveSlot(page, state);
  await page.getByRole('menuitem', { name: /つづきから/ }).click({ timeout: 60_000 });
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await expect(page.locator('#game-root canvas')).toHaveAttribute('data-input-ready', 'true', {
    timeout: 45_000,
  });

  const landmarks = await page.evaluate(() => {
    const scene = window.__nq.scene.getScene('Overworld');
    return scene.children
      .getAll()
      .filter(
        (object): object is Phaser.GameObjects.Image =>
          'texture' in object &&
          (object as Phaser.GameObjects.Image).texture.key === 'field.landmarks.aomori',
      )
      .map(({ frame, x, y, visible }) => ({ name: frame.name, x, y, visible }));
  });
  expect(new Set(landmarks.map(({ name }) => name)).size).toBe(60);
  expect(landmarks).toHaveLength(60);
  expect(landmarks.every(({ visible }) => visible)).toBe(true);
  const point = (name: string) => landmarks.find((landmark) => landmark.name === name)!;
  expect(point('aomori-hirosaki-keep').x).toBeLessThan(point('aomori-aspam').x);
  expect(point('aomori-osorezan-gate').y).toBeLessThan(point('aomori-aspam').y);
  expect(point('aomori-towada-cruise').y).toBeGreaterThan(point('aomori-aspam').y);
});
