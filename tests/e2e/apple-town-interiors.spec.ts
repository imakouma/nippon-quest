import { expect, test, type Locator, type Page, type TestInfo } from '@playwright/test';
import { interPrefectureArrivalKey } from '../../src/core/progression/interPrefecture';
import world from '../../content/world/japan.json' with { type: 'json' };
import { createNewGame } from '../../src/core/state/newGame';
import { seedFirstSaveSlot } from './newGame';

// Use the GPU-backed Chromium build on macOS. The town and room both require WebGL 2.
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

const usesWalkInDoors = (town: string) =>
  ['iwate', 'miyagi', 'akita', 'yamagata', 'fukushima'].includes(town);

async function startAtDoor(
  page: Page,
  town: string,
  x: number,
  y: number,
  door: string | null = 'shop',
  facing: 'up' | 'right' = 'up',
) {
  const state = createNewGame({ name: 'ハル', grade: 1 });
  state.settings.movementControl = 'stick';
  // The same resume checks as a normal journey require earlier regions, signs and an arrival.
  const region = world.islands.find((island) => island.areas.includes(town));
  if (!region) throw new Error('Unknown town in test: ' + town);
  state.progress.currentIsland = region.id;
  for (const earlier of world.islands) {
    if (earlier.status !== 'playable' || earlier.order >= region.order) continue;
    state.progress.islandsCleared.push(earlier.id);
    state.progress.areaSigns.push(...earlier.areas);
  }
  state.progress.areaSigns.push(...region.areas.slice(0, region.areas.indexOf(town)));
  if (town !== 'aomori') state.progress.counters[interPrefectureArrivalKey(town)] = 1;
  state.progress.currentArea = town;
  state.progress.currentMap = town + '-town';
  state.progress.position = { x: x * 16, y: y * 16 };
  state.progress.fieldSnapshot.facing = facing;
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
  // The tile is set before the first 3D frame unlocks field controls.
  await expect(field).toHaveAttribute('data-input-ready', 'true', { timeout: 30_000 });
  if (usesWalkInDoors(town)) await expect(page.locator('.apple-enter')).toHaveCount(0);
  else if (door) {
    const button = page.locator('.apple-enter');
    await expect(button).toHaveAttribute('data-door', door, { timeout: 30_000 });
    await expect(button).toHaveCSS('position', 'fixed');
  }
  if (door && !door.startsWith('house-'))
    await expect(page.getByRole('button', { name: 'はなす' })).toBeVisible();
  await expect(page.locator('.apple-room')).toBeHidden();
}

async function walkIntoDoor(page: Page, touch: boolean) {
  if (touch) {
    const stick = page.locator('.nq-virtual-stick');
    const pad = (await stick.boundingBox())!;
    await stick.tap({ position: { x: pad.width / 2, y: pad.height * 0.2 } });
  } else {
    await page.keyboard.down('ArrowUp');
    await expect(page.locator('.apple-room')).toBeVisible({ timeout: 30_000 });
    await page.keyboard.up('ArrowUp');
  }
}

async function checkDoorMovement(page: Page, town: string, x: number, y: number, door: string) {
  await startAtDoor(page, town, x - 1, y, null, 'right');
  const field = page.locator('#game-root canvas');
  const room = page.locator('.apple-room');
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(
    ([doorX, row]) => {
      const [px, py] = document
        .querySelector<HTMLCanvasElement>('#game-root canvas')!
        .dataset.playerTile!.split(',')
        .map(Number);
      return px! > doorX! && py === row;
    },
    [x, y],
  );
  await page.keyboard.up('ArrowRight');
  await expect(room).toBeHidden();
  await startAtDoor(page, town, x, y, door);
  await page.keyboard.down('ArrowUp');
  await expect(room.locator('canvas')).toHaveAttribute('data-room', door, { timeout: 30_000 });
  await page.keyboard.down('ArrowUp'); // OS repeat from the same held key.
  await room.locator('.apple-leave').click();
  await page.keyboard.down('ArrowUp');
  await expect(room).toBeHidden();
  await expect(field).toHaveAttribute('data-player-tile', x + ',' + y);
  await expect(field).toHaveAttribute('data-input-ready', 'false');
  await page.keyboard.up('ArrowUp');
  await expect(field).toHaveAttribute('data-input-ready', 'true');
  await walkIntoDoor(page, false);
  await expect(room.locator('canvas')).toHaveAttribute('data-room', door, { timeout: 30_000 });
  // Release outside entry, then hold a new indoor movement key across an Escape exit.
  await page.keyboard.down('ArrowUp');
  await expect(room.locator('canvas')).toHaveAttribute('data-room-tile', /^6,[0-5]$/);
  await page.keyboard.press('Escape');
  await expect(room).toBeHidden();
  await page.keyboard.down('ArrowUp');
  await expect(field).toHaveAttribute('data-input-ready', 'false');
  await page.keyboard.up('ArrowUp');
  await expect(field).toHaveAttribute('data-input-ready', 'true');
  await expect(room).toBeHidden();
}

for (const [city, town, x, y, door] of [
  ['盛岡', 'iwate', 6, 8, 'house-6-7'],
  ['仙台', 'miyagi', 21, 30, 'shop'],
  ['秋田', 'akita', 6, 19, 'inn'],
  ['山形', 'yamagata', 13, 19, 'shop'],
  ['福島', 'fukushima', 13, 19, 'shop'],
] as const) {
  test(city + 'の玄関は横に通過でき、上を押すと一度だけ入り、離してからもう一度入れる', async ({ page }) => {
    await checkDoorMovement(page, town, x, y, door);
  });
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

test.describe('タッチ操作', () => {
  test.use({ hasTouch: true, isMobile: true });
  test('町と店の往復で最初の短押しが効き、再入室時は同じ描画先で玄関から歩ける', async ({ page }) => {
    await startAtDoor(page, 'aomori', 13, 19);
    const town = page.locator('#aomori-town-3d');
    const room = page.locator('.apple-room canvas[data-room="shop"]');
    const step = async (stick: Locator, side: number) => {
      const bounds = (await stick.boundingBox())!;
      await stick.tap({ position: { x: bounds.width * side, y: bounds.height / 2 } });
    };
    const outside = page.locator('#ui-layer .nq-virtual-stick');
    const enter = page.locator('.apple-enter');
    await enter.tap();
    const original = await room.evaluateHandle((canvas) => canvas);
    for (let visit = 0; visit < 2; visit++) {
      await expect(room).toHaveAttribute('data-room-tile', '6,6');
      await step(page.locator('.apple-room .nq-virtual-stick'), 0.8);
      await expect(room).toHaveAttribute('data-room-tile', '7,6');
      expect(await room.evaluate((canvas, first) => canvas === first, original)).toBe(true);
      await page.locator('.apple-leave').tap();
      await expect(room).toHaveCount(0);
      await step(outside, 0.8);
      await expect(town).toHaveAttribute('data-field-tile', '14,19');
      if (!visit) {
        await step(outside, 0.2);
        await expect(town).toHaveAttribute('data-field-tile', '13,19');
        await enter.tap();
      }
    }
  });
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
type DoorCase = readonly [town: string, x: number, y: number, door: string, greeting: string | null];
const shops = [
  ['hokkaido', 21, 30, 'shop', 'じゃがいもも'],
  ['fukushima', 13, 19, 'shop', 'あまい もも'],
  ['miyagi', 39, 18, 'barber', 'かみがたを かえて'],
  ['hokkaido', 39, 29, 'house-39-28', null],
] as const;

// The first two shops cover both city and traditional town layouts on each phone.
const otherShops = [
  ['tokyo', 21, 30, 'shop', 'あたりは わき'],
  ['okinawa', 13, 19, 'shop', 'ゴーヤーチャンプルーは'],
  ['ishikawa', 13, 19, 'shop', 'ほとんどが ここ'],
  ['yamanashi', 13, 19, 'shop', 'ぶどうも ももも'],
  ['aichi', 21, 30, 'shop', 'あまからい たれと'],
  ['osaka', 21, 30, 'shop', 'まいど！'],
  ['hiroshima', 13, 19, 'shop', 'キャベツと そばを'],
  ['tokushima', 13, 19, 'shop', 'すだちを ぎゅっと'],
  ['fukuoka', 21, 30, 'shop', 'ならんで にぎやか'],
] as const;

for (const [city, town, x, y, greeting] of [
  ['盛岡', 'iwate', 13, 19, 'わんこそばは'],
  ['仙台', 'miyagi', 21, 30, 'やきたての ささかまぼこ'],
  ['秋田', 'akita', 13, 19, 'きりたんぽなべ'],
  ['山形', 'yamagata', 13, 19, 'あまい さくらんぼ'],
  ['福島', 'fukushima', 13, 19, 'あまい もも'],
] as const) {
  test(city + 'では上入力で店に入り、カウンターで店主に話しかけられる', async ({ page, hasTouch }, info) => {
    await visitDoors(page, hasTouch, info, [[town, x, y, 'shop', greeting]]);
  });
}

test('北海道・東北の町で室内のカウンターから本編の会話に戻り、退室後も元の扉の前にいる', async ({
  page,
  isMobile,
  hasTouch,
}, info) => {
  await visitDoors(page, hasTouch, info, isMobile ? shops.slice(0, 1) : shops);
});

test('関東・中部・近畿・中国・四国・九州・沖縄の店で室内のカウンターから本編の店主に話しかけられる', async ({
  page,
  isMobile,
  hasTouch,
}, info) => {
  await visitDoors(page, hasTouch, info, isMobile ? otherShops.slice(0, 2) : otherShops);
});

async function visitDoors(page: Page, hasTouch: boolean, info: TestInfo, cases: readonly DoorCase[]) {
  test.setTimeout(60_000 * cases.length);
  const field = page.locator('#game-root canvas');
  const room = page.locator('.apple-room');
  const press = (button: Locator) => (hasTouch ? button.tap() : button.click());
  for (const [town, x, y, door, greeting] of cases)
    await test.step(town + ' / ' + door, async () => {
      await startAtDoor(page, town, x, y, door);
      if (usesWalkInDoors(town)) await walkIntoDoor(page, hasTouch);
      else await press(page.locator('.apple-enter'));
      const canvas = room.locator('canvas[data-room="' + door + '"][data-town="' + town + '"]');
      await expect(canvas).toHaveAttribute('data-room-tile', '6,6', { timeout: 30_000 });
      if (usesWalkInDoors(town)) {
        await press(room.locator('.apple-leave'));
        await expect(room).toBeHidden();
        await expect(field).toHaveAttribute('data-player-tile', x + ',' + y);
        await expect(field).toHaveAttribute('data-input-ready', 'true');
        await walkIntoDoor(page, hasTouch);
        await expect(canvas).toHaveAttribute('data-room-tile', '6,6');
      }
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
        if (usesWalkInDoors(town)) await expect(page.locator('.apple-enter')).toHaveCount(0);
        else await expect(page.locator('.apple-enter')).toHaveAttribute('data-door', door);
      }
      await expect(room).toBeHidden();
      await expect(field).toHaveAttribute('data-player-tile', x + ',' + y);
    });
}
