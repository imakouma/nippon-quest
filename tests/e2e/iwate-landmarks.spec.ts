import { expect, test } from '@playwright/test';
import { interPrefectureArrivalKey } from '../../src/core/progression/interPrefecture';
import { createNewGame } from '../../src/core/state/newGame';
import { seedFirstSaveSlot } from './newGame';

test('岩手フィールドに実在名所60点が表示される', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  const viewport = page.viewportSize();
  if (testInfo.project.use.isMobile && viewport) {
    await page.setViewportSize({ width: viewport.height, height: viewport.width });
  }
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  const state = createNewGame({ name: 'ハル', grade: 1 });
  state.progress.currentArea = 'iwate';
  state.progress.currentMap = 'iwate-field';
  state.progress.position = { x: 320, y: 624 };
  state.progress.counters['story.prologue'] = 1;
  state.progress.areaSigns.push('aomori');
  state.progress.counters[interPrefectureArrivalKey('iwate')] = 1;
  state.progress.counters['visit:iwate-field'] = 1;
  await seedFirstSaveSlot(page, state);
  const continueGame = page.getByRole('menuitem', { name: /つづきから/ });
  const slot = page.getByRole('button', { name: /スロット 1/ });
  if (testInfo.project.use.hasTouch) {
    await continueGame.tap({ timeout: 60_000 });
    await slot.tap();
  } else {
    await continueGame.click({ timeout: 60_000 });
    await slot.click();
  }
  const canvas = page.locator('#game-root canvas');
  await expect(canvas).toHaveAttribute('data-player-tile', '20,39', { timeout: 45_000 });
  await expect(canvas).toHaveAttribute('data-input-ready', 'true');
  const landmarks = await page.evaluate(() => {
    const scene = window.__nq.scene.getScene('Overworld');
    return scene.children
      .getAll()
      .filter(
        (object): object is Phaser.GameObjects.Image =>
          'texture' in object && (object as Phaser.GameObjects.Image).texture.key === 'field.landmarks.iwate',
      )
      .map(({ frame, x, y, visible }) => ({ name: frame.name, x, y, visible }));
  });
  expect(landmarks).toHaveLength(60);
  expect(new Set(landmarks.map(({ name }) => name)).size).toBe(60);
  expect(landmarks.every(({ visible }) => visible)).toBe(true);
  const point = (name: string) => landmarks.find((landmark) => landmark.name === name)!;
  expect(point('konjikido').y).toBeGreaterThan(point('iwate-bank').y);
  expect(point('jodogahama').x).toBeGreaterThan(point('iwate-bank').x);
  expect(point('kunohe-castle-wall').y).toBeLessThan(point('iwate-bank').y);
  await page.screenshot({ path: testInfo.outputPath('iwate-field.png') });

  if (testInfo.project.use.hasTouch) {
    await page.getByRole('button', { name: 'メニュー', exact: true }).tap();
    await expect(page.getByRole('dialog', { name: 'メニュー', exact: true })).toBeVisible();
  }
});
