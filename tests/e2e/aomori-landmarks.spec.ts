import { expect, test } from '@playwright/test';
import { AOMORI_FIRST_WILD_COUNTER } from '../../src/core/progression/battleTutorial';
import { createNewGame } from '../../src/core/state/newGame';
import { seedFirstSaveSlot } from './newGame';

test('青森のワ・ラッセを陸に表示し、横の道を往復して説明を読める', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  const state = createNewGame({ name: 'ハル', grade: 1 });
  state.progress.counters['story.prologue'] = 1;
  state.progress.counters[AOMORI_FIRST_WILD_COUNTER] = 2;
  state.progress.position = { x: 70 * 16, y: 64 * 16 };
  state.progress.fieldSnapshot.facing = 'up';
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

  const canvas = page.locator('#game-root canvas');
  await expect(canvas).toHaveAttribute('data-player-tile', '70,64');
  for (const [key, destination] of [
    ['ArrowRight', '71,64'],
    ['ArrowLeft', '70,64'],
  ] as const) {
    await page.evaluate((key) => {
      const scene = window.__nq.scene.getScene('Overworld') as Phaser.Scene & {
        playerLocomotion: { phase: string };
      };
      const release = () => {
        if (scene.playerLocomotion.phase !== 'stepping') return;
        const keyCode = key === 'ArrowRight' ? 39 : 37;
        window.dispatchEvent(new KeyboardEvent('keyup', { key, code: key, keyCode, bubbles: true }));
        scene.events.off('postupdate', release);
      };
      scene.events.on('postupdate', release);
    }, key);
    await page.keyboard.down(key);
    try {
      await page.waitForFunction(
        (tile) => document.querySelector('#game-root canvas')?.getAttribute('data-player-tile') === tile,
        destination,
        { timeout: 5_000 },
      );
    } finally {
      await page.keyboard.up(key);
    }
    await expect(canvas).toHaveAttribute('data-player-tile', destination);
  }
  await page.keyboard.down('ArrowUp');
  try {
    await expect(canvas).toHaveAttribute('data-last-movement', 'blocked');
    await expect(canvas).toHaveAttribute('data-player-tile', '70,64');
  } finally {
    await page.keyboard.up('ArrowUp');
  }

  const inspect = page.getByRole('button', { name: /調べる|しらべる/ });
  if (testInfo.project.use.hasTouch) await inspect.tap();
  else await inspect.click();
  const dialogue = page.getByRole('dialog', { name: 'かいわ' });
  await expect(dialogue).toContainText('ねぶたの家 ワ・ラッセ');
  await expect(dialogue).toContainText('外壁を包む赤い縦のルーバー');
  await expect(page.locator('.nq-atitle')).toBeHidden();
  await page.screenshot({ path: testInfo.outputPath('aomori-landmark-inspection.png') });
  if (testInfo.project.use.hasTouch) await dialogue.tap();
  else await dialogue.click();
  await expect(dialogue).toBeHidden();
});
