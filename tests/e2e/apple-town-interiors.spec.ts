import { expect, test, type Locator, type Page } from '@playwright/test';
import { interPrefectureArrivalKey } from '../../src/core/progression/interPrefecture';
import world from '../../content/world/japan.json' with { type: 'json' };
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
});

async function startAtDoor(page: Page, town: string, x: number, y: number, door = 'shop') {
  const state = createNewGame({ name: 'ハル', grade: 1 });
  state.settings.movementControl = 'stick';
  state.progress.currentIsland = town === 'hokkaido' ? 'hokkaido' : 'tohoku';
  // Resume validation requires all earlier prefectures and a recorded arrival.
  const route = world.islands.find((island) => island.id === 'tohoku')!.areas;
  state.progress.areaSigns.push(...route.slice(0, town === 'hokkaido' ? route.length : route.indexOf(town)));
  if (town === 'hokkaido') state.progress.islandsCleared.push('tohoku');
  if (town !== 'aomori') state.progress.counters[interPrefectureArrivalKey(town)] = 1;
  state.progress.currentArea = town;
  state.progress.currentMap = town + '-town';
  state.progress.position = { x: x * 16, y: y * 16 };
  state.progress.fieldSnapshot.facing = 'up';
  state.progress.eventsDone.push('regionboss.aomori.nebuta', 'tutorial.battle-basics');
  Object.assign(state.progress.counters, {
    'story.prologue': 1,
    'story.hero-identity': 1,
    'story.aomori.first-wild': 2,
    ['story.town.' + town]: 1,
    'story.iwate-arrival': 1,
    'story.musubi-dama.guide': 1,
    'story.musubi-dama.complete': 1,
    ['visit:' + town + '-town']: 1,
  });
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  await seedFirstSaveSlot(page, state);
  await page.getByRole('menuitem', { name: /つづきから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();

  const field = page.locator('#game-root canvas');
  await expect(field).toHaveAttribute('data-player-tile', x + ',' + y, { timeout: 45_000 });
  await expect(field).toHaveAttribute('data-input-ready', 'true');
  await expect(page.locator('.apple-enter')).toHaveAttribute('data-door', door, { timeout: 30_000 });
  if (!door.startsWith('house-')) await expect(page.getByRole('button', { name: 'はなす' })).toBeVisible();
  await expect(page.locator('.apple-room')).toBeHidden();
}

test('りんごの町のお店を歩いて外へ戻ると、同じ場所で店主に話しかけられる', async ({
  page,
  hasTouch,
}, info) => {
  await startAtDoor(page, 'aomori', 13, 19);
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
  await startAtDoor(page, 'aomori', 13, 19);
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

// Fixed coordinates and dialogue fragments are from the original town maps and scripts,
// independent of the 3D door lookup and stand-alone walk's display copy.
const shops = [
  ['hokkaido', 21, 30, 'shop', 'じゃがいもも'],
  ['iwate', 13, 19, 'shop', 'わんこそばは'],
  ['miyagi', 21, 30, 'shop', 'やきたての ささかまぼこ'],
  ['akita', 13, 19, 'shop', 'きりたんぽなべ'],
  ['yamagata', 13, 19, 'shop', 'あまい さくらんぼ'],
  ['fukushima', 13, 19, 'shop', 'あまい もも'],
  ['miyagi', 39, 19, 'barber', 'かみがたを かえて'],
  ['hokkaido', 39, 30, 'house-39-28', null],
] as const;

test('北海道・東北の町で室内のカウンターから本編の会話に戻り、退室後も元の扉の前にいる', async ({
  page,
  isMobile,
  hasTouch,
}, info) => {
  // One urban plan and one traditional plan on each phone. The PC walks every town.
  const cases = isMobile ? shops.slice(0, 2) : shops;
  test.setTimeout(60_000 * cases.length);
  const field = page.locator('#game-root canvas');
  const room = page.locator('.apple-room');
  const press = (button: Locator) => (hasTouch ? button.tap() : button.click());
  for (const [town, x, y, door, greeting] of cases)
    await test.step(town + ' / ' + door, async () => {
      await startAtDoor(page, town, x, y, door);
      await press(page.locator('.apple-enter'));
      const canvas = room.locator('canvas[data-room="' + door + '"][data-town="' + town + '"]');
      await expect(canvas).toHaveAttribute('data-room-tile', '6,6', { timeout: 30_000 });
      await expect(room.locator('.nq-virtual-stick')).toBeVisible();
      await page.screenshot({ path: info.outputPath(town + '-' + door + '.png'), scale: 'css' });
      if (greeting) {
        for (const tile of ['6,5', '6,4', '6,3']) {
          if (hasTouch) {
            const stick = room.locator('.nq-virtual-stick');
            const bounds = (await stick.boundingBox())!;
            await stick.tap({ position: { x: bounds.width / 2, y: bounds.height * 0.2 } });
          } else await page.keyboard.press('ArrowUp');
          await expect(canvas).toHaveAttribute('data-room-tile', tile);
        }
        await press(room.getByRole('button', { name: 'はなす' }));
        await expect(page.locator('.nq-dlg-text')).toContainText(greeting);
      } else {
        await press(room.locator('.apple-leave'));
        await expect(field).toHaveAttribute('data-input-ready', 'true');
        await expect(page.locator('.apple-enter')).toHaveAttribute('data-door', door);
      }
      await expect(room).toBeHidden();
      await expect(field).toHaveAttribute('data-player-tile', x + ',' + y);
    });
});
