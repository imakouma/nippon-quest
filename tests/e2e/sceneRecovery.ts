import { expect, type Locator, type Page } from '@playwright/test';
import { createNewGame } from '../../src/core/state/newGame';
import { seedSaveSlot } from './newGame';

export async function verifySceneRecovery(page: Page, touch = false): Promise<void> {
  // 新規開始と序章を経由せず、復帰対象のスロットを直接用意する。
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  const state = createNewGame({ name: 'リトライ', grade: 1 });
  Object.assign(state.progress.counters, {
    'story.prologue': 1,
    'story.hero-identity': 1,
    'story.aomori.first-wild': 2,
  });
  await seedSaveSlot(page, state, 2);
  const resume = page.getByRole('menuitem', { name: /つづきから/ });
  await expect(resume).toBeEnabled();
  let failedOnce = false;
  await page.route(
    (url) => /\/(?:assets\/overworld-[\w-]+\.js|src\/scenes\/entries\/overworld\.ts)$/.test(url.pathname),
    async (route) => {
      failedOnce = true;
      if (!touch) return route.abort('failed');
      await route.fulfill({
        status: 404,
        contentType: 'text/plain',
        body: 'not found',
        headers: { 'cache-control': 'no-store' },
      });
    },
    { times: 1 },
  );
  const select = (item: Locator) => (touch ? item.tap() : item.click());
  await select(resume);
  await select(page.getByRole('button', { name: /スロット 2.*リトライ/ }));

  const retry = page.getByRole('button', { name: 'もういちど' });
  await expect(page.getByRole('button', { name: /の ちずを ひらく/ })).toBeVisible({ timeout: 30_000 });
  expect(failedOnce).toBe(true);
  await expect(page.locator('canvas[data-player-tile]')).toHaveAttribute('data-input-ready', 'true');
  expect(await page.evaluate(() => window.__nq.registry.get('game').player.name)).toBe('リトライ');
  await expect(retry).toHaveCount(0);
}
