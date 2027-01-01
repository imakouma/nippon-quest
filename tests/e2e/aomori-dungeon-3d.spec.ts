import { readFileSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';
import dungeons from '../../experiments/aomori-3d/content/dungeons.json' with { type: 'json' };
import world from '../../content/world/japan.json' with { type: 'json' };
import { ENCLAVES } from '../../src/core/content/enclaves';
import type { Area } from '../../src/core/content/schemas';
import { interPrefectureArrivalKey } from '../../src/core/progression/interPrefecture';
import { areaBossFlag, motifStamp, regionBossFlag } from '../../src/core/progression/route';
import { chooseStoryCompanion } from '../../src/core/progression/storyCompanion';
import { createNewGame } from '../../src/core/state/newGame';
import type { TiledMapSource } from '../../src/scenes/overworld/mapModels';
import { walkOneTile } from './fieldMovement';
import { seedFirstSaveSlot } from './newGame';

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

type Stage = 'field' | 'dungeon' | 'secret' | 'enclave';

function prepareGame(
  area: Area,
  stage: Stage | 'town',
  mapKey: string,
  position: { x: number; y: number },
  facing: 'up' | 'down' | 'left' | 'right',
) {
  const id = area.id;
  const game = createNewGame({ name: 'ハル', grade: 1 });
  game.settings.movementControl = 'stick';
  const progress = game.progress;
  const island = world.islands.find((group) => group.areas.includes(id))!;
  progress.currentIsland = island.id;
  if (stage === 'field' || stage === 'town') {
    progress.counters['story.chapter.' + island.id] = 1;
    progress.eventsDone.push('arrive.' + island.id);
  }
  for (const earlier of world.islands) {
    if (earlier.status !== 'playable' || earlier.order >= island.order) continue;
    progress.islandsCleared.push(earlier.id);
    progress.areaSigns.push(...earlier.areas);
  }
  progress.areaSigns.push(...island.areas.slice(0, island.areas.indexOf(id)));
  if (id !== 'aomori') progress.counters[interPrefectureArrivalKey(id)] = 1;
  progress.currentArea = id;
  progress.currentMap = mapKey;
  progress.position = position;
  progress.fieldSnapshot.facing = facing;
  if (stage === 'secret') {
    progress.areaSigns.push(id);
    progress.eventsDone.push(areaBossFlag(id));
  }
  progress.eventsDone.push(
    'tutorial.battle-basics',
    ...area.regions.filter((r) => r.boss).map((r) => regionBossFlag(id, r.id)),
  );
  Object.assign(progress.counters, {
    'story.prologue': 1,
    'story.hero-identity': 1,
    'story.aomori.first-wild': 2,
    'story.iwate-arrival': 1,
    'story.musubi-dama.guide': 1,
    'story.musubi-dama.complete': 1,
    ['visit:' + mapKey]: 1,
  });
  return game;
}

async function resume(
  page: Page,
  game: ReturnType<typeof createNewGame>,
  hasTouch: boolean,
  isMobile: boolean,
) {
  const size = page.viewportSize();
  if (isMobile && size) await page.setViewportSize({ width: size.height, height: size.width });
  const press = (target: Locator) => (hasTouch ? target.tap() : target.click());
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  await seedFirstSaveSlot(page, game);
  await press(page.getByRole('menuitem', { name: /つづきから/ }));
  await press(page.getByRole('button', { name: /スロット 1/ }));
  return press;
}

const aomori: Area = JSON.parse(
  readFileSync(new URL('../../content/prefectures/aomori.json', import.meta.url), 'utf8'),
);

test.describe('ダンジョンのタッチ操作', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test('入口と出口で3D画面を引き継ぎ、到着の直後から歩ける', async ({ page, hasTouch, isMobile }) => {
    test.setTimeout(90_000);
    const game = prepareGame(aomori, 'field', 'aomori-field', { x: 84 * 16, y: 26 * 16 }, 'up');
    game.settings.movementControl = 'dpad';
    const press = await resume(page, game, hasTouch, isMobile);
    const field = page.locator('#aomori-field-3d');
    const cave = page.locator('#aomori-dungeon-3d');
    const at = async (view: Locator, tile: string) => {
      await expect(view).toHaveAttribute('data-field-tile', tile, { timeout: 30_000 });
      await expect(page.locator('#game-root canvas')).toHaveAttribute('data-input-ready', 'true');
    };
    const step = async (dir: string, view: Locator, tile: string) => {
      await press(page.locator('.nq-direction-pad-' + dir));
      await at(view, tile);
    };
    await at(field, '84,26');
    const canvas = await field.evaluateHandle((node) => node);
    await step('up', field, '84,25');
    await step('up', field, '84,24');
    await step('up', cave, '25,35');
    await step('down', cave, '25,36');
    expect(await cave.evaluate((node, first) => node === first, canvas)).toBe(true);
    await step('down', cave, '25,37');
    await step('down', field, '84,24');
    expect(await field.evaluate((node, first) => node === first, canvas)).toBe(true);
    await step('up', cave, '25,35');
    await step('down', cave, '25,36');
  });
});

test('青森で一時同行中のカグラビが再開直後と移動後に3Dで見える', async ({
  page,
  hasTouch,
  isMobile,
}, info) => {
  test.setTimeout(90_000);
  const game = prepareGame(aomori, 'field', 'aomori-field', { x: 64 * 16, y: 69 * 16 }, 'left');
  game.progress.counters['story.aomori.kagurabi'] = 1;
  await resume(page, game, hasTouch, isMobile);
  const view = page.locator('#aomori-field-3d');
  await expect(view).toHaveAttribute('data-field-partner', 'iwate-kagurabi', { timeout: 45_000 });
  await expect(view).toBeVisible();
  await expect(view).toHaveAttribute('data-field-tile', '64,69');
  await expect(page.locator('#game-root canvas')).toHaveAttribute('data-input-ready', 'true');
  if (hasTouch) {
    const stick = page.locator('.nq-virtual-stick');
    const box = await stick.boundingBox();
    if (!box) throw new Error('移動スティックが表示されていません');
    await stick.tap({ position: { x: box.width / 2, y: box.height * 0.84 } });
  } else {
    await walkOneTile(page, 'ArrowDown', [64, 70]);
  }
  await expect(view).toHaveAttribute('data-field-tile', '64,70');
  await expect(view).toHaveAttribute('data-field-partner', 'iwate-kagurabi');
  await page.screenshot({ path: info.outputPath('guest-follow.png'), scale: 'css' });
});

test('一時同行の相棒がねぶた広場の看板と同じマスに現れない', async ({ page, hasTouch, isMobile }) => {
  test.setTimeout(90_000);
  const game = chooseStoryCompanion(
    prepareGame(aomori, 'town', 'aomori-town', { x: 25 * 16, y: 34 * 16 }, 'left'),
    'iwate-kagurabi',
  );
  game.progress.counters['story.aomori.izumiko'] = 1;
  game.progress.counters['story.town.aomori'] = 1;
  await resume(page, game, hasTouch, isMobile);
  await expect(page.locator('#aomori-town-3d')).toHaveAttribute('data-field-partner', 'iwate-kagurabi', {
    timeout: 45_000,
  });
  const position = await page.evaluate(() => {
    const actors = window.__nq.scene.getScene('Overworld').children.list;
    return actors.find((o) => o.active && o.data?.has('fieldPartner'))?.getData('fieldPartner');
  });
  // Both adjacent side tiles (24,34) and (26,34) are active story boards.
  expect(position).toMatchObject({ x: 25, z: 35 });
});

function prepareChest(area: Area, stage: Stage, specialty?: string) {
  const id = area.id;
  const mapKey = stage === 'dungeon' ? area.mapKeys!.dungeon : id + '-' + stage;
  const map: TiledMapSource & { tilewidth: number; tileheight: number } = JSON.parse(
    readFileSync(new URL('../../maps/' + mapKey + '.json', import.meta.url), 'utf8'),
  );
  const objects = map.layers.find((layer) => layer.name === 'objects')!.objects!;
  const chestName = specialty ?? 'chest_' + (stage === 'enclave' ? mapKey : id + '_' + stage);
  const chest = objects.find((o) => o.name === chestName);
  if (chest?.type !== (specialty ? 'specialty' : 'chest') || chest.x == null || chest.y == null)
    throw new Error(mapKey + ': missing chest');
  const motif = chest.properties?.find((prop) => prop.name === 'motifId')?.value;
  const stamp = typeof motif === 'string' ? motifStamp(id, motif) : undefined;
  const itemId =
    typeof motif === 'string'
      ? id + '-' + motif
      : chest.properties?.find((prop) => prop.name === 'itemId')?.value;
  const count = specialty ? 1 : chest.properties?.find((prop) => prop.name === 'count')?.value;
  if (typeof itemId !== 'string' || typeof count !== 'number' || count < 1)
    throw new Error(mapKey + ': missing loot');

  // The tile below the chest can be water or a ferry. On Ishigaki the lighthouse also
  // blocks the west tile, so use the game's nearby interaction from the southwest.
  const collision = map.layers.find((layer) => layer.name === 'collision')!.data!;
  const cx = chest.x / map.tilewidth;
  const cy = chest.y / map.tileheight;
  const approaches = [
    [0, 1, 'up'],
    [1, 0, 'left'],
    [0, -1, 'down'],
    [-1, 1, 'right'],
    [-1, 0, 'right'],
  ] as const;
  const approach = approaches.find(([dx, dy]) => {
    const x = cx + dx;
    const y = cy + dy;
    return (
      collision[y * map.width + x] === 0 &&
      !objects.some((o) => o.x === x * map.tilewidth && o.y === y * map.tileheight)
    );
  });
  if (!approach) throw new Error(mapKey + ': no safe position by chest');
  const [dx, dy, facing] = approach;
  const game = prepareGame(
    area,
    stage,
    mapKey,
    { x: chest.x + dx * map.tilewidth, y: chest.y + dy * map.tileheight },
    facing,
  );
  const { progress } = game;
  const tile = [progress.position.x / map.tilewidth, progress.position.y / map.tileheight].join(',');
  return { game, tile, itemId, count, stamp, key: mapKey + ':' + chest.name };
}

function checkChest(area: Area, stage: Stage, name: string, specialty?: string) {
  const place = name.replace(/\[[^\]]+\]/g, '');
  test(
    place + 'で原図の宝箱を開けると、ご当地の品が増えて開封状態が残る',
    async ({ page, hasTouch, isMobile }, info) => {
      test.setTimeout(90_000);
      const { game, tile, itemId, count, stamp, key } = prepareChest(area, stage, specialty);
      const press = await resume(page, game, hasTouch, isMobile);
      const field = page.locator('#game-root canvas');
      await expect(field).toHaveAttribute('data-player-tile', tile, { timeout: 45_000 });
      const view = page.locator('#' + game.progress.currentMap + '-3d');
      await expect(view).toHaveAttribute('data-field-tile', tile, { timeout: 30_000 });
      await expect(view).toHaveAttribute(
        'data-region',
        stage === 'enclave' ? game.progress.currentMap : area.id,
      );
      await expect(view).toBeVisible();
      const open = page.locator('.nq-context-action').filter({ hasText: /開|あける/ });
      await expect(open).toBeVisible();
      await expect(page.locator('.nq-atitle')).toBeHidden();
      await page.screenshot({ path: info.outputPath('cave-chest.png'), scale: 'css' });
      await press(open);
      await press(page.locator('.nq-cutin'));
      const dialogue = page.locator('.nq-dlg');
      await expect(dialogue).toBeVisible();
      for (let i = 0; i < 24 && (await dialogue.isVisible()); i++) await press(dialogue);
      await expect(dialogue).toBeHidden();
      await expect(open).toBeHidden();
      await expect(field).toHaveAttribute('data-player-tile', tile);
      await expect(view).toBeVisible();
      const result = await page.evaluate((item) => {
        const state = window.__nq.registry.get('game');
        return { quantity: state.inventory[item], chests: state.progress.chestsOpened };
      }, itemId);
      expect(result).toEqual({ quantity: (game.inventory[itemId] ?? 0) + count, chests: [key] });
      if (specialty) {
        expect(stamp).toBeDefined();
        expect(await page.evaluate(() => window.__nq.registry.get('game').dex.motifs)).toContain(stamp);
      }
      await page.screenshot({ path: info.outputPath('cave-opened.png'), scale: 'css' });
    },
  );
}

// Run all 55 additional maps on demand. Keep all regular dungeons and a sample of
// every secret terrain, plus coastal, ferry and narrow island approaches in CI.
const allExtras = process.env.E2E_ALL_SECRET_ISLANDS === '1';
for (const [id, dungeon] of Object.entries(dungeons)) {
  const area: Area = JSON.parse(
    readFileSync(new URL('../../content/prefectures/' + id + '.json', import.meta.url), 'utf8'),
  );
  checkChest(area, 'dungeon', dungeon.name);
  if (process.env.E2E_ALL_FIELDS === '1' || ['hokkaido', 'tokyo', 'okinawa'].includes(id))
    checkChest(area, 'field', '屋外・' + area.name);
  if (allExtras || ['aomori', 'hokkaido', 'nara', 'nagasaki'].includes(id))
    checkChest(area, 'secret', '裏ステージ・' + area.secret!.name);
  const enclave = ENCLAVES.find((entry) => entry.prefId === id);
  if (enclave && (allExtras || ['niigata', 'kumamoto', 'okinawa'].includes(id)))
    checkChest(area, 'enclave', '離島・' + enclave.name);
  if (enclave && id === 'hyogo')
    checkChest(area, 'enclave', '離島の特産品・' + enclave.name, 'sp_awaji-tamanegi');
}
