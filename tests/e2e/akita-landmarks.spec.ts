import { expect, test } from '@playwright/test';
import { interPrefectureArrivalKey } from '../../src/core/progression/interPrefecture';
import { createNewGame } from '../../src/core/state/newGame';
import { seedFirstSaveSlot } from './newGame';

test('秋田フィールドに実在名所80点が表示される', async ({ page }, testInfo) => {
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
  state.progress.currentArea = 'akita';
  state.progress.currentMap = 'akita-field';
  state.progress.position = { x: 304, y: 736 };
  state.progress.counters['story.prologue'] = 1;
  state.progress.areaSigns.push('aomori', 'iwate', 'miyagi');
  state.progress.counters[interPrefectureArrivalKey('akita')] = 1;
  state.progress.counters['visit:akita-field'] = 1;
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
  await expect(canvas).toHaveAttribute('data-player-tile', '19,46', { timeout: 45_000 });
  await expect(canvas).toHaveAttribute('data-input-ready', 'true');
  const landmarks = await page.evaluate(() => {
    const scene = window.__nq.scene.getScene('Overworld');
    return scene.children
      .getAll()
      .filter(
        (object): object is Phaser.GameObjects.Image =>
          'texture' in object && (object as Phaser.GameObjects.Image).texture.key === 'field.landmarks.akita',
      )
      .map(({ frame, x, y, visible }) => ({ name: frame.name, x, y, visible }));
  });
  expect(landmarks).toHaveLength(80);
  expect(new Set(landmarks.map(({ name }) => name)).size).toBe(80);
  expect(landmarks.every(({ visible }) => visible)).toBe(true);
  const point = (name: string) => landmarks.find((landmark) => landmark.name === name)!;
  expect(point('akita-kosaka-office').y).toBeLessThan(point('akita-kanto').y);
  expect(point('akita-nyudo-lighthouse').x).toBeLessThan(point('akita-kanto').x);
  expect(point('akita-tatsuko').x).toBeGreaterThan(point('akita-kanto').x);
  expect(point('akita-kurikoma').y).toBeGreaterThan(point('akita-yokote-castle').y);
  expect(point('akita-chokai').x).toBeLessThan(point('akita-yokote-castle').x);
  await page.screenshot({ path: testInfo.outputPath('akita-field.png') });

  if (testInfo.project.use.hasTouch) {
    await page.getByRole('button', { name: 'メニュー', exact: true }).tap();
    await expect(page.getByRole('dialog', { name: 'メニュー', exact: true })).toBeVisible();
  }
});
