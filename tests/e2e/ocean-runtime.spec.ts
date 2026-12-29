import { expect, test, type Page } from '@playwright/test';
import { completeNewGameSetup } from './newGame';

interface SavedFieldState {
  inventory: Record<string, number>;
  progress: {
    currentIsland: string;
    currentArea: string;
    currentMap: string;
    position: { x: number; y: number };
    areaSigns: string[];
    islandsCleared: string[];
    counters: Record<string, number>;
    eventsDone: string[];
    chestsOpened: string[];
  };
}

interface TeleportDestination {
  area: string;
  map: string;
  island?: string;
  devAll?: boolean;
}

async function startField(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page.getByRole('menuitem', { name: /はじめから/ })).toBeVisible({ timeout: 30_000 });
  await page.getByRole('menuitem', { name: /はじめから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await completeNewGameSetup(page);
  await expect(page.getByRole('button', { name: 'メニュー' })).toBeVisible({ timeout: 30_000 });
}

async function teleport(
  page: Page,
  tile: [number, number],
  destination: TeleportDestination = { area: 'aomori', map: 'aomori-field' },
): Promise<void> {
  await page.getByRole('button', { name: 'メニュー' }).click();
  await page.getByRole('button', { name: 'せってい', exact: true }).click();
  await page
    .getByRole('dialog', { name: 'せってい' })
    .getByRole('button', { name: /ほごしゃ/ })
    .click();
  await page.getByLabel('あんしょうばんごう').fill('123456');
  await page.getByRole('button', { name: 'ひらく', exact: true }).click();
  await page.getByRole('button', { name: /JSONを(?:表示|ひょうじ)/ }).click();
  const jsonBox = page.getByLabel('セーブデータJSON');
  const state = JSON.parse(await jsonBox.inputValue()) as SavedFieldState;
  state.progress.currentArea = destination.area;
  state.progress.currentMap = destination.map;
  if (destination.island) state.progress.currentIsland = destination.island;
  state.progress.position = { x: tile[0] * 16, y: tile[1] * 16 };
  state.progress.counters['story.prologue'] = 1;
  if (destination.area === 'kagoshima') {
    state.progress.islandsCleared = [
      'tohoku',
      'hokkaido',
      'kanto',
      'hokuriku',
      'koshinetsu',
      'tokai',
      'kinki',
      'chugoku',
      'shikoku',
    ];
    state.progress.areaSigns.push('kagoshima');
  }
  if (destination.devAll) state.progress.counters['dev:all'] = 1;
  await jsonBox.fill(JSON.stringify(state));
  await page.getByRole('button', { name: /JSONを(?:読みこむ|よみこむ)/ }).click();
  await expect(page.locator('.nq-parent-content')).toHaveCount(0, { timeout: 10_000 });
  await expect(page.locator('#game-root canvas')).toHaveAttribute(
    'data-player-tile',
    `${tile[0]},${tile[1]}`,
    { timeout: 30_000 },
  );
  const menu = page.getByRole('dialog', { name: 'メニュー' });
  if (await menu.isVisible()) await menu.getByRole('button', { name: /とじる/ }).click();
  await expect(page.getByRole('button', { name: 'メニュー' })).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(750);
}

async function walkOneTile(
  page: Page,
  key: 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight',
  expected?: [number, number],
): Promise<void> {
  const canvas = page.locator('canvas[data-player-tile]');
  const before = await canvas.getAttribute('data-player-tile');
  await canvas.evaluate((element) => {
    delete (element as HTMLElement).dataset.lastMovement;
    delete (element as HTMLElement).dataset.testStepStarted;
  });
  await page.evaluate((key) => {
    const scene = window.__nq.scene.getScene('Overworld') as Phaser.Scene & {
      playerLocomotion: { phase: string };
    };
    const keyCode = { ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39 }[key];
    // CIとの往復中に2歩進まないよう、開始フレーム内でキーを離す。
    const release = () => {
      if (scene.playerLocomotion.phase !== 'stepping') return;
      window.dispatchEvent(new KeyboardEvent('keyup', { key, code: key, keyCode, bubbles: true }));
      scene.events.off('postupdate', release);
      scene.game.canvas.dataset.testStepStarted = 'true';
    };
    scene.events.on('postupdate', release);
  }, key);
  await page.keyboard.down(key);
  try {
    await expect(canvas).toHaveAttribute('data-test-step-started', 'true');
  } finally {
    await page.keyboard.up(key);
  }
  await expect(canvas).toHaveAttribute('data-last-movement', 'move');
  await expect(canvas).not.toHaveAttribute('data-player-tile', before!);
  if (expected) await expect(canvas).toHaveAttribute('data-player-tile', `${expected[0]},${expected[1]}`);
}

test('実ゲームの海面が動き続ける', async ({ page }) => {
  test.setTimeout(120_000);
  await startField(page);
  await teleport(page, [69, 14], { area: 'aomori', map: 'aomori-field', devAll: true });
  const view = page.locator('#aomori-field-3d');
  await expect(view).toHaveAttribute('data-field-tile', '69,14', { timeout: 60_000 });
  // Sample the water north of the avatar directly from the visible 3D canvas.
  const coast = async () => {
    const box = (await view.boundingBox())!;
    return page.screenshot({
      clip: {
        x: box.x + box.width * 0.25,
        y: box.y + box.height * 0.08,
        width: box.width * 0.5,
        height: box.height * 0.18,
      },
    });
  };
  const expectWaves = async () => {
    const first = await coast();
    await expect.poll(async () => (await coast()).equals(first), { timeout: 15000 }).toBe(false);
  };
  await expectWaves();
  await walkOneTile(page, 'ArrowRight', [70, 14]);
  await expect(view).toHaveAttribute('data-field-tile', '70,14');
  await expectWaves();
  await page.evaluate(() => Object.defineProperty(document, 'hidden', { configurable: true, value: true }));
  const hidden = await coast();
  await page.waitForTimeout(500);
  expect((await coast()).equals(hidden)).toBe(true);
  await page.evaluate(() => Reflect.deleteProperty(document, 'hidden'));
  await expectWaves();
  await teleport(page, [44, 86], { area: 'aomori', map: 'aomori-field', devAll: true });
  await expect(view).toHaveAttribute('data-field-tile', '44,86');
  await teleport(page, [69, 14], { area: 'aomori', map: 'aomori-field', devAll: true });
  await expect(view).toHaveAttribute('data-field-tile', '69,14');
  await expectWaves();
});
