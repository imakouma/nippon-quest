import { readFileSync } from 'node:fs';
import { expect, test, type Locator } from '@playwright/test';
import world from '../../content/world/japan.json' with { type: 'json' };
import type { Area } from '../../src/core/content/schemas';
import { interPrefectureArrivalKey } from '../../src/core/progression/interPrefecture';
import { regionBossFlag } from '../../src/core/progression/route';
import { createNewGame } from '../../src/core/state/newGame';
import type { TiledMapSource } from '../../src/scenes/overworld/mapModels';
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

function prepareChest(id: string) {
  const area: Area = JSON.parse(
    readFileSync(new URL('../../content/prefectures/' + id + '.json', import.meta.url), 'utf8'),
  );
  const mapKey = area.mapKeys!.dungeon;
  const map: TiledMapSource & { tilewidth: number; tileheight: number } = JSON.parse(
    readFileSync(new URL('../../maps/' + mapKey + '.json', import.meta.url), 'utf8'),
  );
  const chest = map.layers
    .flatMap((layer) => layer.objects ?? [])
    .find((o) => o.name === 'chest_' + id + '_dungeon');
  if (chest?.type !== 'chest' || chest.x == null || chest.y == null)
    throw new Error(mapKey + ': missing chest');
  const itemId = chest.properties?.find((prop) => prop.name === 'itemId')?.value;
  const count = chest.properties?.find((prop) => prop.name === 'count')?.value;
  if (typeof itemId !== 'string' || typeof count !== 'number' || count < 1)
    throw new Error(mapKey + ': missing loot');

  // Resume a valid journey immediately south of this map's local specialty chest.
  const game = createNewGame({ name: 'ハル', grade: 1 });
  game.settings.movementControl = 'stick';
  const progress = game.progress;
  const island = world.islands.find((group) => group.areas.includes(id))!;
  progress.currentIsland = island.id;
  for (const earlier of world.islands) {
    if (earlier.status !== 'playable' || earlier.order >= island.order) continue;
    progress.islandsCleared.push(earlier.id);
    progress.areaSigns.push(...earlier.areas);
  }
  progress.areaSigns.push(...island.areas.slice(0, island.areas.indexOf(id)));
  if (id !== 'aomori') progress.counters[interPrefectureArrivalKey(id)] = 1;
  progress.currentArea = id;
  progress.currentMap = mapKey;
  progress.position = { x: chest.x, y: chest.y + map.tileheight };
  progress.fieldSnapshot.facing = 'up';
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
  const tile = [progress.position.x / map.tilewidth, progress.position.y / map.tileheight].join(',');
  return { game, tile, itemId, count, key: mapKey + ':' + chest.name };
}

for (const [id, place] of Object.entries({
  aomori: '青森の洞窟',
  hokkaido: '北海道の火口',
  iwate: '岩手の金色堂',
  miyagi: '宮城の海の洞窟',
  akita: '秋田の地底湖',
  yamagata: '山形の氷の洞窟',
  fukushima: '福島の鶴ヶ城',
  ibaraki: '茨城の竜神峡',
  tochigi: '栃木の大谷石の地下採掘場あと',
  gunma: '群馬の不二洞',
  saitama: '埼玉の橋立鍾乳洞',
  chiba: '千葉の鋸山の石切場あと',
  tokyo: '東京の日原鍾乳洞',
  kanagawa: '神奈川の大涌谷',
})) {
  test(
    place + 'で原図の宝箱を開けると、ご当地の品が増えて開封状態が残る',
    async ({ page, hasTouch, isMobile }, info) => {
      test.setTimeout(90_000);
      const size = page.viewportSize();
      if (isMobile && size) await page.setViewportSize({ width: size.height, height: size.width });
      const press = (target: Locator) => (hasTouch ? target.tap() : target.click());
      const { game, tile, itemId, count, key } = prepareChest(id);
      await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
        times: 1,
      });
      await page.goto('/');
      await seedFirstSaveSlot(page, game);
      await press(page.getByRole('menuitem', { name: /つづきから/ }));
      await press(page.getByRole('button', { name: /スロット 1/ }));
      const field = page.locator('#game-root canvas');
      await expect(field).toHaveAttribute('data-player-tile', tile, { timeout: 45_000 });
      // The optional accelerated layer is deliberately disabled on software-only CI runners.
      const view = page.locator('#' + id + '-dungeon-3d');
      if (process.platform === 'darwin') {
        await expect(view).toHaveAttribute('data-field-tile', tile, { timeout: 30_000 });
        await expect(view).toBeVisible();
      }
      const open = page.locator('.nq-context-action').filter({ hasText: /開|あける/ });
      await expect(open).toBeVisible();
      await expect(page.locator('.nq-atitle')).toBeHidden();
      await page.screenshot({ path: info.outputPath('cave-chest.png'), scale: 'css' });
      await press(open);
      await press(page.locator('.nq-cutin'));
      const dialogue = page.locator('.nq-dlg');
      await expect(dialogue).toBeVisible();
      for (let i = 0; i < 12 && (await dialogue.isVisible()); i++) await press(dialogue);
      await expect(dialogue).toBeHidden();
      await expect(open).toBeHidden();
      await expect(field).toHaveAttribute('data-player-tile', tile);
      if (process.platform === 'darwin') await expect(view).toBeVisible();
      const result = await page.evaluate((item) => {
        const state = window.__nq.registry.get('game');
        return { quantity: state.inventory[item], chests: state.progress.chestsOpened };
      }, itemId);
      expect(result).toEqual({ quantity: (game.inventory[itemId] ?? 0) + count, chests: [key] });
      await page.screenshot({ path: info.outputPath('cave-opened.png'), scale: 'css' });
    },
  );
}
