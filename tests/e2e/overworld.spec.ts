import { expect, test, type Page } from '@playwright/test';
import { AOMORI_FIRST_WILD_COUNTER } from '../../src/core/progression/battleTutorial';
import { createBattle } from '../../src/core/battle/engine';
import { makeHero, makeMonster, makeParty } from '../../src/core/battle/factory';
import { elementTableSchema, monsterSchema, settingsSchema } from '../../src/core/content/schemas';
import { beginBattleResume } from '../../src/core/state/battleResume';
import { read } from '../unit/helpers';
import { createNewGame } from '../../src/core/state/newGame';
import { completeNewGameSetup, seedFirstSaveSlot } from './newGame';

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

async function interactByKeyAndTap(page: Page): Promise<void> {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.locator('#game-root canvas').click({ position: { x: 480, y: 270 } });
  await page.keyboard.press('Enter');
}

async function reachEventDialogue(page: Page): Promise<void> {
  const cutin = page.locator('.nq-cutin');
  const dialogue = page.locator('.nq-dlg');
  await expect(cutin.or(dialogue)).toBeVisible();
  if (await cutin.isVisible()) await cutin.click();
  await expect(dialogue).toBeVisible();
}

async function finishDialogue(page: Page): Promise<void> {
  const dialogue = page.locator('.nq-dlg');
  for (let step = 0; step < 30 && (await dialogue.isVisible()); step += 1) {
    await dialogue.click({ position: { x: 420, y: 410 } });
    await page.waitForTimeout(60);
  }
  await expect(dialogue).toHaveCount(0);
}

async function reachChoices(page: Page): Promise<void> {
  const choices = page.locator('.nq-dlg-choices');
  for (let step = 0; step < 30 && !(await choices.isVisible()); step += 1) {
    await page.locator('.nq-dlg').click({ position: { x: 420, y: 410 } });
    await page.waitForTimeout(60);
  }
  await expect(choices).toBeVisible();
}

async function areaMapHeroPosition(page: Page): Promise<{ x: number; y: number }> {
  await page.getByRole('button', { name: /の ちずを ひらく$/, exact: true }).click();
  const hero = page.locator('.nq-wmap-hero');
  await expect(hero).toBeVisible();
  const box = await hero.boundingBox();
  if (!box) throw new Error('県の地図で主人公の位置を取得できませんでした');
  await page.getByRole('button', { name: /とじる/ }).click();
  return { x: box.x, y: box.y };
}

async function savedState(page: Page): Promise<SavedFieldState> {
  return page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('nihonquest');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
    const state = await new Promise<SavedFieldState>((resolve, reject) => {
      const request = database.transaction('saves').objectStore('saves').get('save:1');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
    database.close();
    return state;
  });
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

async function skipArrivalStory(page: Page): Promise<void> {
  const story = page.getByRole('dialog', { name: 'ものがたりの シーン' });
  await expect(story).toBeVisible({ timeout: 10_000 });
  await story.getByRole('button', { name: 'スキップ' }).click();
  await expect(story).toHaveCount(0);
  await expect(page.locator('canvas[data-player-tile]')).toHaveAttribute('data-input-ready', 'true');
}

test('青森の石段を一段ずつ昇降し、段丘を実地形3Dで描く', async ({ page }) => {
  test.setTimeout(90_000);
  await startField(page);
  await teleport(page, [65, 77], { area: 'aomori', map: 'aomori-field', devAll: true });

  for (const y of [76, 75, 74, 73]) await walkOneTile(page, 'ArrowUp', [65, y]);
  for (const y of [74, 75, 76, 77]) await walkOneTile(page, 'ArrowDown', [65, y]);

  await expect
    .poll(() => page.evaluate(() => window.__nq.scene.getScene('Overworld').cameras.main.hasPostPipeline))
    .toBe(false);
  expect(
    await page.evaluate(() =>
      Math.max(
        0,
        ...window.__nq.scene
          .getScene('Overworld')
          .children.list.filter((child): child is Phaser.GameObjects.Mesh => child.type === 'Mesh')
          .map((mesh) => mesh.faces.length),
      ),
    ),
  ).toBeGreaterThan(0);
});

for (const y of [67, 68]) {
  test(`青森の横道 ${y} 行を一段ずつ往復する`, async ({ page }) => {
    test.setTimeout(90_000);
    await startField(page);
    await teleport(page, [71, y], { area: 'aomori', map: 'aomori-field', devAll: true });
    for (const x of [70, 69, 68, 67]) await walkOneTile(page, 'ArrowLeft', [x, y]);
    for (const x of [68, 69, 70, 71]) await walkOneTile(page, 'ArrowRight', [x, y]);
    await teleport(page, [56, y], { area: 'aomori', map: 'aomori-field', devAll: true });
    for (const x of [57, 58, 59, 60]) await walkOneTile(page, 'ArrowRight', [x, y]);
    for (const x of [59, 58, 57, 56]) await walkOneTile(page, 'ArrowLeft', [x, y]);
  });
}

test('雪山に向けて入力し続けても主人公とカメラが揺れない', async ({ page }) => {
  test.setTimeout(120_000);
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  const state = createNewGame({ name: 'ハル', grade: 1 });
  state.progress.currentMap = 'aomori-field';
  state.progress.position = { x: 44 * 16, y: 46 * 16 };
  state.progress.fieldSnapshot.facing = 'left';
  state.progress.counters['story.prologue'] = 1;
  state.progress.counters[AOMORI_FIRST_WILD_COUNTER] = 2;
  await seedFirstSaveSlot(page, state);
  await page.getByRole('menuitem', { name: /つづきから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  const canvas = page.locator('#game-root canvas');
  await expect(canvas).toHaveAttribute('data-player-tile', '44,46', { timeout: 30_000 });
  await expect(canvas).toHaveAttribute('data-input-ready', 'true', { timeout: 15_000 });
  await page.keyboard.down('ArrowDown');
  await expect(canvas).toHaveAttribute('data-last-movement', 'blocked');
  await expect
    .poll(async () => (await savedState(page)).progress, { timeout: 10_000 })
    .toMatchObject({ position: { x: 44 * 16, y: 46 * 16 }, fieldSnapshot: { facing: 'down' } });
  const sample = page.evaluate(async () => {
    const scene = window.__nq.scene.getScene('Overworld') as Phaser.Scene & {
      player: Phaser.GameObjects.Sprite;
    };
    const camera = scene.cameras.main;
    const scrolls = new Set<string>();
    const playerPoses = new Set<string>();
    const until = performance.now() + 700;
    do {
      scrolls.add(`${camera.scrollX},${camera.scrollY}`);
      playerPoses.add(`${scene.player.x},${scene.player.y},${scene.player.frame.name}`);
      await new Promise(requestAnimationFrame);
    } while (performance.now() < until);
    return { cameraPositions: scrolls.size, playerPoses: playerPoses.size };
  });
  const result = await sample;
  await page.keyboard.up('ArrowDown');

  expect(result.playerPoses).toBe(1);
  expect(result.cameraPositions).toBe(1);
  await expect(canvas).toHaveAttribute('data-last-movement', 'blocked');
  await expect(canvas).toHaveAttribute('data-player-tile', '44,46');
});

async function suppressFadeCompletionAndCountRestarts(page: Page): Promise<void> {
  await page.evaluate(() => {
    const browser = window as unknown as {
      Phaser: {
        Events: { EventEmitter: { prototype: { emit: (event: string, ...args: unknown[]) => boolean } } };
        Scenes: { ScenePlugin: { prototype: { restart: (...args: unknown[]) => unknown } } };
      };
      __mapTransitionRestarts?: number;
    };
    const emitter = browser.Phaser.Events.EventEmitter.prototype;
    const originalEmit = emitter.emit;
    emitter.emit = function (event: string, ...args: unknown[]) {
      if (event === 'camerafadeoutcomplete') return false;
      return originalEmit.call(this, event, ...args);
    };

    const scenePlugin = browser.Phaser.Scenes.ScenePlugin.prototype;
    const originalRestart = scenePlugin.restart;
    browser.__mapTransitionRestarts = 0;
    scenePlugin.restart = function (...args: unknown[]) {
      browser.__mapTransitionRestarts = (browser.__mapTransitionRestarts ?? 0) + 1;
      return originalRestart.apply(this, args);
    };
  });
}

test('フィールドと町を往復すると対応する入口へ配置されて操作が戻る', async ({ page }) => {
  test.setTimeout(90_000);
  await startField(page);

  const canvas = page.locator('canvas[data-player-tile]');
  const townLayer = () =>
    page.evaluate(() => {
      const scene = window.__nq.scene.getScene('Overworld');
      const layer = scene.children.list.find(
        (child) =>
          child.type === 'TilemapLayer' && (child as Phaser.Tilemaps.TilemapLayer).layer.name === 'town-view',
      ) as Phaser.Tilemaps.TilemapLayer | undefined;
      return layer ? layer.layer.data.flat().filter((tile) => tile.index >= 0).length : 0;
    });
  const waitForTransitionReady = () =>
    expect
      .poll(() =>
        page.evaluate(
          () => (window.__nq.scene.getScene('Overworld') as Phaser.Scene & { canWarp: boolean }).canWarp,
        ),
      )
      .toBe(true);
  expect(await townLayer()).toBe(0);
  await waitForTransitionReady();
  await page.keyboard.down('ArrowUp');
  await expect(canvas).toHaveAttribute('data-player-tile', '25,35', { timeout: 15_000 });
  await page.keyboard.up('ArrowUp');
  await expect
    .poll(async () => (await savedState(page)).progress, { timeout: 10_000 })
    .toMatchObject({ currentMap: 'aomori-town', position: { x: 400, y: 560 } });
  await skipArrivalStory(page);
  await expect.poll(townLayer).toBeGreaterThan(0);
  const presentation = await page.evaluate(() => {
    const children = window.__nq.scene.getScene('Overworld').children.list;
    const layers = children.filter(
      (child) => child.type === 'TilemapLayer',
    ) as Phaser.Tilemaps.TilemapLayer[];
    const background = layers.find((layer) => layer.layer.name === 'background')!;
    const town = layers.find((layer) => layer.layer.name === 'town-view')!;
    return {
      visible: town.visible,
      alpha: town.alpha,
      aboveBackground:
        town.depth > background.depth ||
        (town.depth === background.depth && children.indexOf(town) > children.indexOf(background)),
      roof: town.getTileAt(11, 13)?.index,
      paving: town.getTileAt(25, 19)?.index,
    };
  });
  expect(presentation).toEqual({ visible: true, alpha: 1, aboveBackground: true, roof: 25, paving: 15 });
  const treeStats = () =>
    page.evaluate(() => {
      const scene = window.__nq.scene.getScene('Overworld') as Phaser.Scene & {
        map: Phaser.Tilemaps.Tilemap;
      };
      const original = scene.map.getLayer('decor')!.data;
      const copy = scene.children.list.find(
        (child) =>
          child.type === 'TilemapLayer' &&
          (child as Phaser.Tilemaps.TilemapLayer).layer.name === 'town-decor',
      ) as Phaser.Tilemaps.TilemapLayer;
      const trees = scene.children.list.filter(
        (child) =>
          child.type === 'Image' && (child as Phaser.GameObjects.Image).texture.key === 'town-tree-round',
      ) as Phaser.GameObjects.Image[];
      const coordinates = original
        .flat()
        .filter((tile) => tile.index === 32)
        .map((tile) => ({ x: tile.x, y: tile.y }));
      return {
        expected: coordinates.length,
        images: trees.length,
        invalid: coordinates.filter(({ x, y }) => {
          const matches = trees.filter(
            (tree) => tree.x === x * 16 + 8 && tree.y === y * 16 + 15 && tree.depth === y * 16 + 8,
          );
          return copy.getTileAt(x, y)?.index !== undefined || matches.length !== 1;
        }).length,
      };
    });
  const initialTrees = await treeStats();
  expect(initialTrees.expected).toBeGreaterThan(0);
  expect(initialTrees).toEqual({
    expected: initialTrees.expected,
    images: initialTrees.expected,
    invalid: 0,
  });

  await expect(canvas).toHaveAttribute('data-input-ready', 'true');
  await waitForTransitionReady();
  await page.keyboard.down('ArrowDown');
  await expect(canvas).toHaveAttribute('data-player-tile', '61,68', { timeout: 15_000 });
  await page.keyboard.up('ArrowDown');
  expect(await townLayer()).toBe(0);
  await expect
    .poll(async () => (await savedState(page)).progress, { timeout: 10_000 })
    .toMatchObject({ currentMap: 'aomori-field', position: { x: 976, y: 1088 } });

  await expect(canvas).toHaveAttribute('data-input-ready', 'true');
  await waitForTransitionReady();
  await page.keyboard.down('ArrowUp');
  await expect(canvas).toHaveAttribute('data-player-tile', '25,35', { timeout: 15_000 });
  await page.keyboard.up('ArrowUp');
  await expect
    .poll(async () => (await savedState(page)).progress, { timeout: 10_000 })
    .toMatchObject({ currentMap: 'aomori-town', position: { x: 400, y: 560 } });

  for (let trip = 0; trip < 2; trip += 1) {
    await expect(canvas).toHaveAttribute('data-input-ready', 'true');
    await waitForTransitionReady();
    await page.keyboard.down('ArrowDown');
    await expect(canvas).toHaveAttribute('data-player-tile', '61,68', { timeout: 15_000 });
    await page.keyboard.up('ArrowDown');
    await expect(canvas).toHaveAttribute('data-input-ready', 'true');
    await waitForTransitionReady();
    await page.keyboard.down('ArrowUp');
    await expect(canvas).toHaveAttribute('data-player-tile', '25,35', { timeout: 15_000 });
    await page.keyboard.up('ArrowUp');
    await expect.poll(treeStats).toEqual(initialTrees);
  }
  await expect(canvas).toHaveAttribute('data-input-ready', 'true');
  await waitForTransitionReady();
  await page.keyboard.down('ArrowDown');
  await expect(canvas).toHaveAttribute('data-player-tile', '61,68', { timeout: 15_000 });
  await page.keyboard.up('ArrowDown');
  await expect
    .poll(async () => (await savedState(page)).progress, { timeout: 10_000 })
    .toMatchObject({ currentMap: 'aomori-field', position: { x: 976, y: 1088 } });
});

test('フィールドとダンジョンを往復すると対応する入口へ配置される', async ({ page }) => {
  test.setTimeout(90_000);
  await startField(page);
  await teleport(page, [84, 24], { area: 'aomori', map: 'aomori-field', devAll: true });

  await walkOneTile(page, 'ArrowUp');
  await expect
    .poll(async () => (await savedState(page)).progress, { timeout: 10_000 })
    .toMatchObject({ currentMap: 'aomori-dungeon', position: { x: 400, y: 560 } });

  await page.waitForTimeout(450);
  await walkOneTile(page, 'ArrowDown');
  await walkOneTile(page, 'ArrowDown');
  await walkOneTile(page, 'ArrowDown');
  await expect
    .poll(async () => (await savedState(page)).progress, { timeout: 10_000 })
    .toMatchObject({ currentMap: 'aomori-field', position: { x: 1344, y: 384 } });
});

test('船頭に頼んで県フィールドから離島へ移動する', async ({ page }) => {
  test.setTimeout(90_000);
  await startField(page);
  await teleport(page, [28, 61], {
    area: 'kagoshima',
    map: 'kagoshima-field',
    island: 'kyushu-okinawa',
  });

  await page.keyboard.press('ArrowUp');
  await interactByKeyAndTap(page);
  await expect(page.locator('.nq-dlg')).toBeVisible();
  await reachChoices(page);
  await page.getByRole('menuitem', { name: 'はい' }).click();
  await finishDialogue(page);
  await expect
    .poll(async () => (await savedState(page)).progress, { timeout: 10_000 })
    .toMatchObject({ currentMap: 'kagoshima-enclave', position: { x: 128, y: 528 } });
});

test('敗北後はフィールドの出発地点へ戻り、導入演出を再開せず入力が復帰する', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/?debug=battle&enemy=aomori-ringoron&lv=99');
  await expect(page.locator('.nq-battle')).toBeVisible({ timeout: 20_000 });
  await expect
    .poll(() =>
      page.evaluate(() => {
        const game = (window as unknown as { __nq: Phaser.Game }).__nq;
        const scene = game.scene.getScene('Overworld') as Phaser.Scene & {
          encounters: { active: { id: string } | null };
        };
        return scene.encounters.active?.id ?? null;
      }),
    )
    .not.toBeNull();
  await page.evaluate(() => {
    const game = (window as unknown as { __nq: Phaser.Game }).__nq;
    const scene = game.scene.getScene('Overworld') as Phaser.Scene & {
      encounters: { active: { id: string } | null };
    };
    const state = game.registry.get('game') as {
      progress: { counters: Record<string, number>; eventsDone: string[] };
    };
    game.registry.set('game', {
      ...state,
      progress: {
        ...state.progress,
        // 完了済みチュートリアルは導入を見終えた証拠。旧セーブでカウンターが欠けても再演しない。
        counters: { ...state.progress.counters, 'story.prologue': 0 },
        eventsDone: [...new Set([...state.progress.eventsDone, 'tutorial.battle-basics'])],
      },
    });
    const encounterId = scene.encounters.active!.id;
    const result = { outcome: 'defeat' as const, goldLost: 0 };
    const current = game.registry.get('game');
    game.registry.set('game', {
      ...current,
      battle: { ...current.battle, active: null },
    });
    game.events.emit('battle:end', { encounterId, result });
  });
  await expect(page.locator('.nq-battle')).toHaveCount(0, { timeout: 20_000 });
  await expect(page.getByRole('dialog', { name: 'ものがたりの シーン' })).toHaveCount(0);
  await page.waitForTimeout(1_000);
  await page.getByRole('button', { name: 'メニュー' }).click();
  await page.getByRole('button', { name: 'がくしゅう' }).click();
  await page.locator('.nq-learning-book-sansu').click();
  const atlas = page.frameLocator('.nq-roadmap-atlas');
  await expect(atlas.getByRole('heading', { name: '学習ロードマップ' })).toBeVisible();
});

test('fade 完了がなく連打されても fallback で一度だけ町へ移動する', async ({ page }) => {
  test.setTimeout(90_000);
  await startField(page);
  await suppressFadeCompletionAndCountRestarts(page);

  await walkOneTile(page, 'ArrowUp');
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(180);
  await page.keyboard.up('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowUp');

  await expect
    .poll(async () => (await savedState(page)).progress, { timeout: 10_000 })
    .toMatchObject({ currentMap: 'aomori-town', position: { x: 400, y: 560 } });
  expect(
    await page.evaluate(
      () => (window as unknown as { __mapTransitionRestarts?: number }).__mapTransitionRestarts,
    ),
  ).toBe(1);
});

test('にほんちずで移動した後に入力が戻る', async ({ page }) => {
  test.setTimeout(90_000);
  await startField(page);

  await page.getByRole('button', { name: /の ちずを ひらく$/, exact: true }).click();
  await page.getByRole('button', { name: 'にほんちず' }).click();
  await page.getByRole('button', { name: /この ちほうを くわしく みる/ }).click();
  await page.getByRole('button', { name: /ここへ.*いく/ }).click();
  await expect(page.getByRole('button', { name: 'メニュー' })).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(700);
  await page.getByRole('button', { name: 'メニュー' }).click();
  await page.getByRole('button', { name: 'がくしゅう' }).click();
  await page.locator('.nq-learning-book-sansu').click();
  const atlas = page.frameLocator('.nq-roadmap-atlas');
  await expect(atlas.getByRole('heading', { name: '学習ロードマップ' })).toBeVisible();
});

test('エリアの名前を切り替えると表示時間を最初から数える', async ({ page }) => {
  test.setTimeout(90_000);
  await startField(page);
  const title = page.locator('.nq-atitle');
  await expect(title).toBeHidden();
  await page.clock.install();
  const enter = (region: string) =>
    page.evaluate((next) => {
      const field = window.__nq.scene.getScene('Overworld') as unknown as {
        currentRegion: string | null;
        regionAt(x: number, y: number): string | null;
        enterRegion(x: number, y: number): void;
      };
      const regionAt = field.regionAt;
      field.currentRegion = next === 'nebuta' ? 'sannai' : 'nebuta';
      field.regionAt = () => next;
      try {
        field.enterRegion(0, 0);
      } finally {
        field.regionAt = regionAt;
      }
    }, region);

  await enter('nebuta');
  await expect(title).toContainText('ねぶた');
  await page.clock.runFor(2_400);
  await enter('sannai');
  await expect(title).toContainText(/三内|さんない/);
  await page.clock.runFor(300);
  await expect(title).toContainText(/三内|さんない/);
  await page.clock.runFor(2_600);
  await expect(title).toBeHidden();
});

test('名所のカットインをEnterで閉じた後に移動できる', async ({ page }) => {
  test.setTimeout(180_000);
  await startField(page);
  await teleport(page, [68, 65]);

  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Enter');
  await expect(page.locator('.nq-cutin')).toHaveCount(1);
  await expect(page.locator('.nq-cutin')).toContainText('ねぶた');

  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(350);
  await page.keyboard.up('ArrowRight');
  await expect(page.locator('.nq-cutin')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.nq-dlg')).toBeVisible();
  await finishDialogue(page);

  const lockedPosition = await areaMapHeroPosition(page);
  await page.waitForTimeout(300);
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(350);
  await page.keyboard.up('ArrowRight');
  await page.waitForTimeout(250);
  const releasedPosition = await areaMapHeroPosition(page);
  expect(releasedPosition.x).toBeGreaterThan(lockedPosition.x);
});

test('宝箱はキーとタップを重ねても報酬を一度だけ与え、完了後に再び調べられる', async ({ page }) => {
  test.setTimeout(180_000);
  await startField(page);
  // 宝箱そのもののマスは動的 collision で復帰先にしない。左の道から右を向いて調べる。
  await teleport(page, [122, 99]);
  await page.keyboard.press('ArrowRight');

  await interactByKeyAndTap(page);
  await expect(page.locator('.nq-cutin')).toHaveCount(1);
  await page.locator('.nq-cutin').click();
  await expect(page.locator('.nq-dlg')).toBeVisible();
  await finishDialogue(page);

  await expect
    .poll(async () => {
      const state = await savedState(page);
      return {
        apples: state.inventory['aomori-ringo'] ?? 0,
        opened: state.progress.chestsOpened.filter((key) => key === 'aomori-field:chest_aomori_field').length,
      };
    })
    .toEqual({ apples: 1, opened: 1 });

  await page.waitForTimeout(300);
  await interactByKeyAndTap(page);
  await expect(page.locator('.nq-dlg')).toContainText('からっぽ');
  await finishDialogue(page);
  expect((await savedState(page)).inventory['aomori-ringo']).toBe(1);
});

test('所持上限の宝箱は入手できなかったことを表示する', async ({ page }) => {
  test.setTimeout(90_000);
  await startField(page);
  await teleport(page, [122, 99]);
  await page.evaluate(() => {
    window.__nq.registry.get('game').inventory['aomori-ringo'] = Number.MAX_SAFE_INTEGER;
  });
  await page.keyboard.press('ArrowRight');
  await interactByKeyAndTap(page);
  await page.locator('.nq-cutin').click();
  const dialogue = page.locator('.nq-dlg');
  await expect(dialogue).toBeVisible();
  const message = dialogue.getByText(/てに はいらなかった/);
  for (let i = 0; i < 3 && !(await message.isVisible()); i++) {
    await dialogue.click({ position: { x: 420, y: 410 } });
  }
  await expect(message).toBeVisible();
  await finishDialogue(page);
  expect((await savedState(page)).inventory['aomori-ringo']).toBe(Number.MAX_SAFE_INTEGER);
});

test('通常イベントはキーとタップを重ねても選択肢を一度だけ出し、見送った後に再開できる', async ({ page }) => {
  test.setTimeout(180_000);
  await startField(page);
  await teleport(page, [41, 87]);

  await interactByKeyAndTap(page);
  await reachEventDialogue(page);
  await page.keyboard.down('z');
  try {
    await reachChoices(page);
    await page.keyboard.down('z');
    await expect(page.locator('.nq-dlg-choices')).toBeVisible();
  } finally {
    await page.keyboard.up('z');
  }
  for (const key of ['Escape', 'x']) {
    await page.locator('.nq-dlg').dispatchEvent('keydown', { key, repeat: true, bubbles: true });
    await expect(page.getByRole('menuitem', { name: 'いいえ' })).toBeVisible();
  }
  await page.keyboard.press('Escape');
  await expect(page.locator('.nq-dlg-choices')).toHaveCount(0);
  await finishDialogue(page);
  expect((await savedState(page)).progress.eventsDone).not.toContain('aomori-ev-ringoen');

  await page.waitForTimeout(300);
  await interactByKeyAndTap(page);
  await expect(page.locator('.nq-cutin')).toHaveCount(0);
  await reachChoices(page);
  await expect(page.locator('.nq-dlg-choices')).toHaveCount(1);
});

test('scripted イベントは選択→問題→score 0 報酬→完了 flag を実行する', async ({ page }) => {
  test.setTimeout(120_000);
  await startField(page);
  await teleport(page, [41, 87]);

  await interactByKeyAndTap(page);
  await reachEventDialogue(page);
  await reachChoices(page);
  await page.getByRole('menuitem', { name: 'はい' }).click();
  await expect(page.locator('.nq-q')).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: 'こたえる' }).click();
  await expect(page.locator('.nq-q')).toHaveCount(0, { timeout: 10_000 });
  await expect(page.locator('.nq-dlg')).toBeVisible();
  await finishDialogue(page);

  await expect
    .poll(async () => {
      const state = await savedState(page);
      return {
        apples: state.inventory['aomori-ringo'] ?? 0,
        completed: state.progress.eventsDone.includes('aomori-ev-ringoen'),
      };
    })
    .toEqual({ apples: 1, completed: true });
});

test('scripted movement は実在NPCを予約して1マス動かし、完了後に操作状態を戻す', async ({ page }) => {
  test.setTimeout(120_000);
  await startField(page);
  await teleport(page, [41, 87]);
  const expected = await page.evaluate(() => {
    const game = (window as unknown as { __nq: Phaser.Game }).__nq;
    const scene = game.scene.getScene('Overworld') as Phaser.Scene & {
      map: { width: number; height: number };
      player: Phaser.GameObjects.Sprite;
      npcs: Map<
        number,
        {
          key: string;
          role: string;
          name: string;
          lines: [];
          home: [number, number];
          moving: boolean;
          nextMoveAt: number;
          targetTile?: number;
          sprite: Phaser.GameObjects.Sprite;
          shadow: Phaser.GameObjects.Image;
        }
      >;
      blocked: Set<number>;
      transitions: Map<number, unknown>;
      isBlocked(x: number, y: number): boolean;
    };
    const content = game.registry.get('content') as {
      areas: Map<string, { events: Array<Record<string, unknown>> }>;
    };
    const directions = [
      { direction: 'down', dx: 0, dy: 1 },
      { direction: 'left', dx: -1, dy: 0 },
      { direction: 'right', dx: 1, dy: 0 },
      { direction: 'up', dx: 0, dy: -1 },
    ] as const;
    const player = [Math.floor(scene.player.x / 16), Math.floor(scene.player.y / 16)];
    const open = Array.from({ length: scene.map.height - 2 }, (_, y) => y + 1).flatMap((y) =>
      Array.from({ length: scene.map.width - 2 }, (_, x) => x + 1).flatMap((x) =>
        directions.map(({ direction, dx, dy }) => ({
          direction,
          fromX: x,
          fromY: y,
          x: x + dx,
          y: y + dy,
        })),
      ),
    );
    const candidate = open.find(({ fromX, fromY, x, y }) => {
      const fromTile = fromY * scene.map.width + fromX;
      const toTile = y * scene.map.width + x;
      return (
        !scene.isBlocked(fromX, fromY) &&
        !scene.isBlocked(x, y) &&
        !scene.transitions.has(fromTile) &&
        !scene.transitions.has(toTile) &&
        (player[0] !== fromX || player[1] !== fromY) &&
        (player[0] !== x || player[1] !== y)
      );
    });
    if (!candidate) throw new Error('scripted movement fixture に使える空きマスがありません');
    const objectId = 'e2e-scripted-npc';
    const fromTile = candidate.fromY * scene.map.width + candidate.fromX;
    const sprite = scene.add
      .sprite(
        candidate.fromX * 16 + 8,
        candidate.fromY * 16 + 8,
        scene.player.texture.key,
        scene.player.frame.name,
      )
      .setDepth(candidate.fromY * 16 + 8);
    const shadow = scene.add.image(sprite.x, sprite.y + 6, 'fld.shadow').setDepth(1);
    scene.npcs.set(fromTile, {
      key: objectId,
      role: 'fixture',
      name: '',
      lines: [],
      home: [candidate.fromX, candidate.fromY],
      moving: false,
      nextMoveAt: Number.POSITIVE_INFINITY,
      sprite,
      shadow,
    });
    scene.blocked.add(fromTile);
    const event = content.areas.get('aomori')!.events.find((entry) => entry.id === 'aomori-ev-ringoen')!;
    event.steps = [
      {
        type: 'movement',
        objectId,
        commands: [
          { type: 'face', direction: candidate.direction },
          { type: 'walk', direction: candidate.direction },
          { type: 'emote', emote: '!' },
          { type: 'hide' },
          { type: 'show' },
          { type: 'wait', durationMs: 20 },
        ],
      },
    ];
    return {
      objectId,
      tile: candidate.y * scene.map.width + candidate.x,
      x: candidate.x * 16 + 8,
      y: candidate.y * 16 + 8,
    };
  });

  await page.evaluate(() => {
    const game = (window as unknown as { __nq: Phaser.Game }).__nq;
    const scene = game.scene.getScene('Overworld') as Phaser.Scene & {
      triggers: Map<number, { id: string; run: () => Promise<void> }>;
    };
    const trigger = [...scene.triggers.values()].find(({ id }) => id === 'aomori-ev-ringoen');
    if (!trigger) throw new Error('scripted movement fixture のevent triggerがありません');
    void trigger.run();
  });
  await expect(page.locator('.nq-cutin')).toBeVisible({ timeout: 10_000 });
  await page.locator('.nq-cutin').click();
  await expect(page.locator('.nq-dlg')).toBeVisible();
  await finishDialogue(page);

  await expect
    .poll(() =>
      page.evaluate((objectId) => {
        const game = (window as unknown as { __nq: Phaser.Game }).__nq;
        const scene = game.scene.getScene('Overworld') as Phaser.Scene & {
          npcs: Map<number, { key: string; moving: boolean; sprite: Phaser.GameObjects.Sprite }>;
          fieldFlow: { isRunning: boolean };
        };
        const entry = [...scene.npcs.entries()].find(([, npc]) => npc.key === objectId);
        return entry
          ? {
              tile: entry[0],
              x: entry[1].sprite.x,
              y: entry[1].sprite.y,
              visible: entry[1].sprite.visible,
              moving: entry[1].moving,
              flowRunning: scene.fieldFlow.isRunning,
            }
          : null;
      }, expected.objectId),
    )
    .toEqual({
      tile: expected.tile,
      x: expected.x,
      y: expected.y,
      visible: true,
      moving: false,
      flowRunning: false,
    });
});

test('scripted battle→warp は encounter lifecycle と transition pipeline を一度ずつ通る', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await startField(page);
  await teleport(page, [41, 87]);
  await suppressFadeCompletionAndCountRestarts(page);
  await page.evaluate(() => {
    const game = (window as unknown as { __nq: Phaser.Game }).__nq;
    const content = game.registry.get('content') as {
      areas: Map<string, { events: Array<Record<string, unknown>> }>;
    };
    const event = content.areas
      .get('aomori')!
      .events.find((candidate) => candidate.id === 'aomori-ev-ringoen')!;
    event.steps = [
      {
        type: 'battle',
        key: 'fight',
        enemyId: 'aomori-ringoron',
        level: 1,
        isBoss: true,
      },
      {
        type: 'branch',
        condition: { type: 'battle', key: 'fight', outcome: 'victory' },
        then: [{ type: 'warp', map: 'aomori-town', spawn: 'door_field' }],
      },
    ];
  });

  await interactByKeyAndTap(page);
  await reachEventDialogue(page);
  await finishDialogue(page);
  await expect
    .poll(() =>
      page.evaluate(() => {
        const game = (window as unknown as { __nq: Phaser.Game }).__nq;
        const scene = game.scene.getScene('Overworld') as Phaser.Scene & {
          encounters: { active: { id: string } | null };
        };
        return scene.encounters.active?.id ?? null;
      }),
    )
    .not.toBeNull();
  await page.evaluate(() => {
    const game = (window as unknown as { __nq: Phaser.Game }).__nq;
    const scene = game.scene.getScene('Overworld') as Phaser.Scene & {
      encounters: { active: { id: string } | null };
    };
    const encounterId = scene.encounters.active!.id;
    const result = { encounterId, result: { outcome: 'victory', goldLost: 0 } };
    game.events.emit('battle:end', result);
    game.events.emit('battle:end', result);
  });

  await expect
    .poll(async () => (await savedState(page)).progress.currentMap, { timeout: 15_000 })
    .toBe('aomori-town');
  expect(
    await page.evaluate(
      () => (window as unknown as { __mapTransitionRestarts?: number }).__mapTransitionRestarts,
    ),
  ).toBe(1);
});

test('開発者モードのメニューに問題一覧と問題編集を表示しない', async ({ page }) => {
  test.skip(process.env.E2E_PRODUCTION_BUILD === '1', '開発者専用画面は本番ビルドに含まれない');
  test.setTimeout(90_000);
  await startField(page);

  await page.getByRole('button', { name: 'かいはつしゃ', exact: true }).click();
  await finishDialogue(page);
  await page.getByRole('button', { name: 'メニュー', exact: true }).click();

  const menu = page.getByRole('dialog', { name: 'メニュー' });
  await expect(menu.getByRole('link', { name: /もんだいいちらん|もんだいへんしゅう/ })).toHaveCount(0);
});

for (const viewport of [
  { width: 844, height: 390 },
  { width: 851, height: 393 },
]) {
  test(`形態変化したボスの立ち絵を戦闘再開時に復元する ${viewport.width}×${viewport.height}`, async ({
    page,
  }, testInfo) => {
    test.setTimeout(90_000);
    await page.setViewportSize(viewport);
    await page.goto('/');
    const state = createNewGame({ name: 'ハル', grade: 1 });
    state.progress.counters['story.prologue'] = 1;
    state.progress.counters['story.hero-identity'] = 1;
    const settings = settingsSchema.parse(await read('balance/settings.json'));
    const elements = elementTableSchema.parse(await read('balance/elements.json'));
    const enemy = monsterSchema.parse(await read('monsters/tohoku-boss-rokufuyu.json'));
    const hero = makeHero(
      {
        name: state.player.name,
        level: 1,
        baseStats: state.player.baseStats,
        growth: settings.heroGrowth,
        skills: [],
        equipment: {},
      },
      new Map(),
      new Map(),
    );
    const battleState = createBattle(
      { ally: makeParty(hero, []), enemy: makeMonster(enemy, 8, 'enemy'), seed: 'tohoku-phase' },
      { settings, elements, skills: new Map(), items: new Map(), monsters: new Map([[enemy.id, enemy]]) },
    );
    battleState.enemy.phaseIndex = 0;
    battleState.enemy.element = 'hino';
    battleState.enemy.hp = Math.floor(battleState.enemy.hp / 2);
    const { state: saved } = beginBattleResume(state, {
      launch: {
        enemyId: enemy.id,
        level: 8,
        zone: 'field',
        encounterId: 'tohoku-phase-resume',
        encounterSource: { type: 'area-boss' },
      },
      battleState,
      questionSeed: 'question-seed',
      questionRngState: null,
      perfectBySubject: {},
    });
    await seedFirstSaveSlot(page, saved);
    await page.getByRole('menuitem', { name: 'つづきから' }).click();
    await page.getByRole('button', { name: /スロット 1/ }).click();
    await page.waitForFunction(() => window.__nq?.scene.isActive('Battle'));
    const texture = await page.evaluate(() => {
      const scene = window.__nq.scene.getScene('Battle') as unknown as {
        enemySprite: { texture: { key: string } };
      };
      return scene.enemySprite.texture.key;
    });
    expect(texture).toBe('mon.tohoku-boss-rokufuyu.p0');
    await page.screenshot({ path: testInfo.outputPath('resumed-boss.png') });
  });
}

test('撃破済みの中ボスは再開時に勝利後の会話を続け、核を重複付与しない', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  const state = createNewGame({ name: 'ハル', grade: 1 });
  state.progress.currentArea = 'iwate';
  state.progress.currentMap = 'iwate-field';
  state.progress.counters['story.prologue'] = 1;
  state.progress.counters['story.hero-identity'] = 1;
  state.progress.counters['visit:iwate-field'] = 1;
  state.progress.eventsDone = ['midboss.aomori', 'midboss.iwate'];
  state.inventory['trial-core'] = 1;
  const settings = settingsSchema.parse(await read('balance/settings.json'));
  const elements = elementTableSchema.parse(await read('balance/elements.json'));
  const enemy = monsterSchema.parse(await read('monsters/iwate-midboss-tetsubin-game.json'));
  const hero = makeHero(
    {
      name: state.player.name,
      level: 1,
      baseStats: state.player.baseStats,
      growth: settings.heroGrowth,
      skills: [],
      equipment: {},
    },
    new Map(),
    new Map(),
  );
  const battleState = createBattle(
    { ally: makeParty(hero, []), enemy: makeMonster(enemy, 8, 'enemy'), seed: 'iwate-victory' },
    { settings, elements, skills: new Map(), items: new Map(), monsters: new Map([[enemy.id, enemy]]) },
  );
  const { state: saved, snapshot } = beginBattleResume(state, {
    launch: {
      enemyId: enemy.id,
      level: 8,
      zone: 'field',
      encounterId: 'iwate-midboss-victory',
      encounterSource: { type: 'mid-boss' },
    },
    battleState: { ...battleState, outcome: 'victory' },
    questionSeed: 'question-seed',
    questionRngState: null,
    perfectBySubject: {},
  });
  saved.battle.active = {
    ...snapshot,
    phase: { kind: 'settled', result: { outcome: 'victory', goldLost: 0 } },
  };
  saved.battle.finalizedThrough = snapshot.sequence;
  await seedFirstSaveSlot(page, saved);

  const continueGame = async () => {
    await page.getByRole('menuitem', { name: 'つづきから' }).click();
    await page.getByRole('button', { name: /スロット 1/ }).click();
    await expect(page.locator('.nq-dlg-text')).toContainText(/ひとつだけ/);
  };
  await continueGame();
  await page.reload();
  await continueGame();
  await finishDialogue(page);
  await expect
    .poll(() =>
      page.evaluate(() => {
        const game = window.__nq.registry.get('game');
        return { active: game.battle.active, cores: game.inventory['trial-core'] };
      }),
    )
    .toEqual({ active: null, cores: 1 });
});

test('小1でも宿屋で小2の誤答を復習できる', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  const game = createNewGame({ name: 'ハル', grade: 1 });
  game.progress.currentMap = 'aomori-town';
  game.progress.position = { x: 6 * 16, y: 19 * 16 };
  game.progress.fieldSnapshot.facing = 'up';
  Object.assign(game.progress.counters, {
    'story.prologue': 1,
    'story.hero-identity': 1,
    'story.aomori.first-wild': 2,
    'story.town.aomori': 1,
    'visit:aomori-town': 1,
  });
  game.learning.mistakes = ['sansu.g2.kasa.legacy-0001'];
  await seedFirstSaveSlot(page, game);
  await page.getByRole('menuitem', { name: 'つづきから' }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await expect(page.locator('canvas[data-player-tile]')).toHaveAttribute('data-player-tile', '6,19');
  await page.getByRole('button', { name: 'はなす', exact: true }).click();
  await reachChoices(page);
  await page.getByRole('menuitem', { name: 'ふくしゅうして とまる' }).click();
  await finishDialogue(page);
  await expect(page.locator('.nq-bq-slot')).toContainText('1リットルは');
  expect(await page.evaluate(() => window.__nq.registry.get('bankGrade'))).toBe(1);
});

test('開発者モードでも町の人と話し、店を利用できる', async ({ page }) => {
  test.setTimeout(120_000);
  await startField(page);
  await teleport(page, [41, 87], { area: 'aomori', map: 'aomori-field', devAll: true });
  await page.evaluate(() => {
    const game = window.__nq.registry.get('game');
    window.__nq.registry.set('game', { ...game, player: { ...game.player, gold: 10000 } });
    const scene = window.__nq.scene.getScene('Overworld') as Phaser.Scene & {
      map: { width: number };
      player: Phaser.GameObjects.Sprite;
      facing: string;
      npcs: Map<number, unknown>;
      routeFieldInteraction(intent: string): void;
    };
    const x = Math.floor(scene.player.x / 16);
    const y = Math.floor(scene.player.y / 16) + 1;
    const sprite = scene.add.sprite(x * 16 + 8, y * 16 + 8, scene.player.texture.key);
    scene.npcs.set(y * scene.map.width + x, {
      key: 'e2e-shop',
      role: 'shop',
      name: 'おみせ',
      lines: [{ text: 'いらっしゃい' }],
      sprite,
      home: [x, y],
      moving: false,
      nextMoveAt: Number.POSITIVE_INFINITY,
    });
    scene.facing = 'down';
    scene.routeFieldInteraction('interact');
  });
  await expect(page.locator('.nq-dlg')).toContainText('いらっしゃい');
  await reachChoices(page);
  await expect(page.getByRole('menuitem', { name: /かう/ })).toBeVisible();
  await page.getByRole('menuitem', { name: /かう/ }).click();
  const shop = page.getByRole('dialog', { name: 'かう' });
  await expect(shop).toBeVisible();
  const before = await page.evaluate(() => {
    const game = window.__nq.registry.get('game');
    return { gold: game.player.gold as number, inventory: game.inventory as Record<string, number> };
  });
  await page.keyboard.down('z');
  await expect(shop.locator('.nq-party-msg')).toContainText('かった');
  await page.keyboard.down('z');
  await page.keyboard.down('z');
  await page.keyboard.up('z');
  const after = await page.evaluate(() => {
    const game = window.__nq.registry.get('game');
    return { gold: game.player.gold as number, inventory: game.inventory as Record<string, number> };
  });
  expect(after.gold).toBeLessThan(before.gold);
  expect(
    Object.entries(after.inventory).some(([id, count]) => count === (before.inventory[id] ?? 0) + 1),
  ).toBe(true);
  expect(Object.values(after.inventory).reduce((sum, count) => sum + count, 0)).toBe(
    Object.values(before.inventory).reduce((sum, count) => sum + count, 0) + 1,
  );

  await shop.locator('.nq-wmap-go').click();
  await expect
    .poll(() => page.evaluate(() => window.__nq.registry.get('game').player.gold as number))
    .toBeLessThan(after.gold);
});

test('フィールドでは右ボタンを長押ししても移動せず、左ボタンで移動する', async ({ page }) => {
  await startField(page);
  const canvas = page.locator('#game-root canvas');
  await expect(canvas).toHaveAttribute('data-input-ready', 'true');
  const before = await canvas.getAttribute('data-player-tile');
  const bounds = await canvas.boundingBox();
  if (!bounds || !before) throw new Error('フィールドの位置が取得できませんでした');
  await page.mouse.move(bounds.x + bounds.width * 0.68, bounds.y + bounds.height * 0.5);

  await page.mouse.down({ button: 'right' });
  try {
    // フィールドの移動は150msの長押しから始まる。
    await page.waitForFunction(() => {
      const pointer = window.__nq.scene.getScene('Overworld').input.activePointer;
      return pointer.rightButtonDown() && pointer.getDuration() > 350;
    });
    const direction = await page.evaluate(() => {
      const field = window.__nq.scene.getScene('Overworld') as unknown as {
        fieldInput: { readDirection(): string | null };
      };
      return field.fieldInput.readDirection();
    });
    expect(direction).toBeNull();
    await expect(canvas).toHaveAttribute('data-player-tile', before);
  } finally {
    await page.mouse.up({ button: 'right' });
  }

  await page.mouse.down({ button: 'left' });
  try {
    await expect(canvas).not.toHaveAttribute('data-player-tile', before);
  } finally {
    await page.mouse.up({ button: 'left' });
  }
});

test('フィールドのメニューボタンを長押ししても歩かない', async ({ page }) => {
  await startField(page);
  const canvas = page.locator('#game-root canvas');
  await expect(canvas).toHaveAttribute('data-input-ready', 'true');
  const before = await canvas.getAttribute('data-player-tile');
  await page.getByRole('button', { name: 'メニュー', exact: true }).hover();
  await page.mouse.down();
  try {
    await page.waitForFunction(
      () => {
        const pointer = window.__nq.scene.getScene('Overworld').input.activePointer;
        return pointer.leftButtonDown() && pointer.getDuration() > 350;
      },
      undefined,
      { timeout: 5_000 },
    );
    const direction = await page.evaluate(() => {
      const field = window.__nq.scene.getScene('Overworld') as unknown as {
        fieldInput: { readDirection(): string | null };
      };
      return field.fieldInput.readDirection();
    });
    expect(direction).toBeNull();
    await expect(canvas).toHaveAttribute('data-player-tile', before!);
  } finally {
    await page.mouse.up();
  }
  await expect(page.getByRole('dialog', { name: 'メニュー', exact: true })).toBeVisible();
});

test('Iキーを押し直したときだけフィールドメニューを開閉する', async ({ page }) => {
  await startField(page);
  await expect(page.locator('#game-root canvas')).toHaveAttribute('data-input-ready', 'true');
  const menu = page.getByRole('dialog', { name: 'メニュー', exact: true });

  for (const expectedOpen of [true, false]) {
    await page.keyboard.down('i');
    try {
      await expect(menu).toBeVisible({ visible: expectedOpen });
      await page.keyboard.down('i');
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve(null))));
      await expect(menu).toBeVisible({ visible: expectedOpen });
    } finally {
      await page.keyboard.up('i');
    }
  }
});

test('三内丸山の救出戦後に枝選びを再開し、試練の核を重複付与しない', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  const state = createNewGame({ name: 'ハル', grade: 1 });
  state.progress.position = { x: 46 * 16, y: 69 * 16 };
  Object.assign(state.progress.counters, {
    'story.prologue': 1,
    'story.hero-identity': 1,
    [AOMORI_FIRST_WILD_COUNTER]: 2,
    'story.aomori.kodamaru': 1,
    'story.aomori.kagurabi': 2,
  });
  state.progress.eventsDone = ['regionboss.aomori.nebuta', 'regionboss.aomori.sannai'];
  state.inventory['trial-core'] = 1;
  const settings = settingsSchema.parse(await read('balance/settings.json'));
  const elements = elementTableSchema.parse(await read('balance/elements.json'));
  const enemy = monsterSchema.parse(await read('monsters/aomori-ringoron.json'));
  const hero = makeHero(
    {
      name: state.player.name,
      level: 1,
      baseStats: state.player.baseStats,
      growth: settings.heroGrowth,
      skills: [],
      equipment: {},
    },
    new Map(),
    new Map(),
  );
  const battleState = createBattle(
    { ally: makeParty(hero, []), enemy: makeMonster(enemy, 4, 'enemy'), seed: 'sannai-victory' },
    { settings, elements, skills: new Map(), items: new Map(), monsters: new Map([[enemy.id, enemy]]) },
  );
  const { state: saved, snapshot } = beginBattleResume(state, {
    launch: {
      enemyId: enemy.id,
      level: 4,
      zone: 'field',
      encounterId: 'sannai-rescue-victory',
      encounterSource: { type: 'region-boss', regionId: 'sannai' },
    },
    battleState: { ...battleState, outcome: 'victory' },
    questionSeed: 'question-seed',
    questionRngState: null,
    perfectBySubject: {},
  });
  saved.battle.active = {
    ...snapshot,
    phase: { kind: 'settled', result: { outcome: 'victory', goldLost: 0 } },
  };
  saved.battle.finalizedThrough = snapshot.sequence;
  await seedFirstSaveSlot(page, saved);

  const continueToChoice = async () => {
    await page.getByRole('menuitem', { name: 'つづきから' }).click();
    await page.getByRole('button', { name: /スロット 1/ }).click();
    await expect(page.locator('.nq-dlg-text')).toBeVisible();
    await reachChoices(page);
  };
  await continueToChoice();
  await page.reload();
  await continueToChoice();
  const branches = page.locator('.nq-dlg-choices').getByRole('menuitem');
  await expect(branches.first()).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(branches.last()).toBeFocused();
  await page.keyboard.press('z');
  await expect(page.locator('.nq-dlg-text')).toContainText('させそうだね');
  await reachChoices(page);
  await expect(branches.first()).toBeFocused();
  for (const key of ['z', 'Enter']) {
    await branches.first().evaluate((button, confirm) => {
      button.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }),
      );
      const event = new KeyboardEvent('keydown', { key: confirm, bubbles: true, cancelable: true });
      const focused = document.activeElement;
      if (focused instanceof HTMLButtonElement && focused.dispatchEvent(event) && confirm === 'Enter') {
        focused.click();
      }
    }, key);
    await expect(page.locator('.nq-dlg-text')).toContainText('させそうだね');
    await reachChoices(page);
    await expect(branches.first()).toBeFocused();
  }
  await page.keyboard.press('ArrowDown');
  await expect(branches.last()).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(branches.first()).toBeFocused();
  await page.keyboard.press('z');
  await finishDialogue(page);
  await expect
    .poll(() =>
      page.evaluate(() => {
        const game = window.__nq.registry.get('game');
        return { active: game.battle.active, cores: game.inventory['trial-core'] };
      }),
    )
    .toEqual({ active: null, cores: 1 });
});
