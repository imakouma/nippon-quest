import { expect, test, type Locator } from '@playwright/test';
import { createNewGame } from '../../src/core/state/newGame';
import { seedFirstSaveSlot } from './newGame';

// Use the GPU-backed Chromium build on macOS. Only the room requires WebGL 2.
if (process.platform === 'darwin') {
  test.use({
    launchOptions: async ({ browserName, launchOptions }, use) => {
      await use(
        browserName === 'chromium'
          ? { ...launchOptions, channel: 'chromium', args: ['--enable-gpu', '--use-angle=metal'] }
          : launchOptions,
      );
    },
  });
}

test.beforeEach(async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 844, height: 390 });
  test.setTimeout(90_000);
  const state = createNewGame({ name: 'ハル', grade: 1 });
  state.settings.movementControl = 'stick';
  state.progress.currentMap = 'aomori-town';
  state.progress.position = { x: 13 * 16, y: 19 * 16 };
  state.progress.fieldSnapshot.facing = 'up';
  state.progress.eventsDone.push('regionboss.aomori.nebuta', 'tutorial.battle-basics');
  Object.assign(state.progress.counters, {
    'story.prologue': 1,
    'story.hero-identity': 1,
    'story.aomori.first-wild': 2,
    'story.town.aomori': 1,
    'story.musubi-dama.guide': 1,
    'story.musubi-dama.complete': 1,
    'visit:aomori-town': 1,
  });
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  await seedFirstSaveSlot(page, state);
  await page.getByRole('menuitem', { name: /つづきから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();

  const field = page.locator('#game-root canvas');
  await expect(field).toHaveAttribute('data-player-tile', '13,19', { timeout: 45_000 });
  await expect(field).toHaveAttribute('data-input-ready', 'true');
  await expect(page.locator('.apple-enter')).toHaveAttribute('data-door', 'shop', { timeout: 30_000 });
  await expect(page.getByRole('button', { name: 'はなす' })).toBeVisible();
  await expect(page.locator('.apple-room')).toBeHidden();
});

test('りんごの町のお店を歩いて外へ戻ると、同じ場所で店主に話しかけられる', async ({
  page,
  hasTouch,
}, info) => {
  const field = page.locator('#game-root canvas');
  const room = page.locator('.apple-room');
  const press = async (el: Locator, position?: { x: number; y: number }) =>
    hasTouch ? el.tap({ position }) : el.click({ position });
  await press(page.locator('.apple-enter'));

  const shop = room.locator('canvas[data-room="shop"]');
  await expect(shop).toBeVisible({ timeout: 30_000 });
  await expect(shop).toHaveAttribute('data-room-tile', '6,6');
  const stick = room.locator('.nq-virtual-stick');
  await expect(stick).toBeVisible();
  const pad = (await stick.boundingBox())!;
  await press(stick, { x: pad.width * 0.8, y: pad.height / 2 });
  await expect(shop).toHaveAttribute('data-room-tile', '7,6');
  await page.screenshot({ path: info.outputPath('apple-shop.png') });
  await press(room.locator('.apple-leave'));

  await expect(room).toBeHidden();
  await expect(field).toHaveAttribute('data-player-tile', '13,19');
  await expect(field).toHaveAttribute('data-input-ready', 'true');
  await page.getByRole('button', { name: 'はなす' }).click();
  await expect(page.locator('.nq-dlg-text')).toContainText('あまい りんごは いかが');
});

test('室内のカウンターでも本編の店主と会話でき、町の座標は変わらない', async ({ page }) => {
  await page.keyboard.press('e');
  const room = page.locator('.apple-room');
  const shop = room.locator('canvas[data-room="shop"]');
  await expect(shop).toHaveAttribute('data-room-tile', '6,6');
  for (const tile of ['6,5', '6,4', '6,3']) {
    await page.keyboard.press('ArrowUp');
    await expect(shop).toHaveAttribute('data-room-tile', tile);
  }
  await room.getByRole('button', { name: 'はなす' }).click();
  await expect(room).toBeHidden();
  await expect(page.locator('#game-root canvas')).toHaveAttribute('data-player-tile', '13,19');
  await expect(page.locator('.nq-dlg-text')).toContainText('あまい りんごは いかが');
});
