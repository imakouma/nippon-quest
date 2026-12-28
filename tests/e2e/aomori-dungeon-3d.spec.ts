import { expect, test, type Locator } from '@playwright/test';
import aomori from '../../content/prefectures/aomori.json' with { type: 'json' };
import { regionBossFlag } from '../../src/core/progression/route';
import { createNewGame } from '../../src/core/state/newGame';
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

test('青森の洞窟で原図の宝箱を開けると、りんごが2個増えて開封状態が残る', async ({
  page,
  hasTouch,
  isMobile,
}, info) => {
  test.setTimeout(90_000);
  if (isMobile) await page.setViewportSize({ width: 844, height: 390 });
  const press = (target: Locator) => (hasTouch ? target.tap() : target.click());
  const game = createNewGame({ name: 'ハル', grade: 1 });
  game.settings.movementControl = 'stick';
  game.progress.currentMap = 'aomori-dungeon';
  game.progress.position = { x: 41 * 16, y: 6 * 16 };
  game.progress.fieldSnapshot.facing = 'up';
  game.progress.eventsDone.push(
    'tutorial.battle-basics',
    ...aomori.regions.filter((r) => r.boss).map((r) => regionBossFlag('aomori', r.id)),
  );
  Object.assign(game.progress.counters, {
    'story.prologue': 1,
    'story.hero-identity': 1,
    'story.aomori.first-wild': 2,
    'visit:aomori-dungeon': 1,
  });
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  await seedFirstSaveSlot(page, game);
  await press(page.getByRole('menuitem', { name: /つづきから/ }));
  await press(page.getByRole('button', { name: /スロット 1/ }));
  const field = page.locator('#game-root canvas');
  await expect(field).toHaveAttribute('data-player-tile', '41,6', { timeout: 45_000 });
  // The optional accelerated layer is deliberately disabled on software-only CI runners.
  const view = page.locator('#aomori-dungeon-3d');
  if (process.platform === 'darwin') {
    await expect(view).toHaveAttribute('data-field-tile', '41,6', { timeout: 30_000 });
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
  await expect(field).toHaveAttribute('data-player-tile', '41,6');
  const result = await page.evaluate(() => {
    const state = window.__nq.registry.get('game');
    return { apples: state.inventory['aomori-ringo'], chests: state.progress.chestsOpened };
  });
  expect(result).toEqual({
    apples: (game.inventory['aomori-ringo'] ?? 0) + 2,
    chests: ['aomori-dungeon:chest_aomori_dungeon'],
  });
  await page.screenshot({ path: info.outputPath('cave-opened.png'), scale: 'css' });
});
