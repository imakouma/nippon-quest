import { expect, test } from '@playwright/test';
import { interPrefectureArrivalKey } from '../../src/core/progression/interPrefecture';
import { createNewGame } from '../../src/core/state/newGame';
import { seedFirstSaveSlot } from './newGame';

test('安藤醸造を覆う手前の稜線だけを隠す', async ({ page }, testInfo) => {
  test.setTimeout(240_000);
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
  state.progress.position = { x: 624, y: 928 };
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
  await expect(canvas).toHaveAttribute('data-player-tile', '39,58', { timeout: 90_000 });
  await expect(canvas).toHaveAttribute('data-input-ready', 'true');
  const webgl = await page.evaluate(() => window.__nq.renderer.type === 2);
  if (!webgl) {
    // The Canvas fallback draws terrain behind landmarks without foreground ridge sprites.
    await expect
      .poll(() =>
        page.evaluate(() => {
          const scene = window.__nq.scene.getScene('Overworld');
          const landmark = scene.children.getByName('akita-ando-brewery');
          return landmark && 'visible' in landmark && landmark.visible;
        }),
      )
      .toBe(true);
    await page.screenshot({ path: testInfo.outputPath('akita-ando-brewery-canvas.png') });
    return;
  }
  const foregroundDepth = 57 * 16;
  await expect
    .poll(
      async () =>
        page.evaluate((depth) => {
          const scene = window.__nq.scene.getScene('Overworld');
          const images = scene.children
            .getAll()
            .filter((item): item is Phaser.GameObjects.Image => 'texture' in item);
          const building = images.find((image) => image.name === 'akita-ando-brewery');
          const ridges = images.filter((image) => image.texture.key === 'overworld-3d-ridge-props');
          return {
            building: building?.visible,
            foregroundHidden: ridges.some((image) => image.depth === depth && !image.visible),
            otherRidgeVisible: ridges.some((image) => image.visible),
          };
        }, foregroundDepth),
      { timeout: 15_000 },
    )
    .toEqual({ building: true, foregroundHidden: true, otherRidgeVisible: true });
  await page.screenshot({ path: testInfo.outputPath('akita-ando-brewery.png') });
});
