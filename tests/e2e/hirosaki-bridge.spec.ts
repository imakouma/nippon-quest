import { expect, test } from '@playwright/test';
import { createNewGame } from '../../src/core/state/newGame';
import { seedFirstSaveSlot } from './newGame';

test('弘前の橋は短い板と長い板を正しい位置に置いたときだけ渡れる', async ({ page, hasTouch }, info) => {
  test.setTimeout(150_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (/Shader Error|GL_INVALID|CONTEXT_LOST_WEBGL/.test(message.text())) errors.push(message.text());
  });
  if (hasTouch) await page.setViewportSize({ width: 844, height: 390 });
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  const game = createNewGame({ name: 'ハル', grade: 1 });
  Object.assign(game.progress.counters, {
    'story.prologue': 1,
    'story.hero-identity': 1,
    'story.aomori.first-wild': 2,
  });
  await seedFirstSaveSlot(page, game);
  await page.getByRole('menuitem', { name: /つづきから/ }).click({ timeout: 60_000 });
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await expect(page.locator('canvas[data-player-tile]')).toHaveAttribute('data-input-ready', 'true', {
    timeout: 60_000,
  });
  await page.evaluate(() => {
    const scene = window.__nq.scene.getScene('Overworld') as unknown as {
      plazaField(): { repairHirosakiBridge(): Promise<boolean> };
    };
    void scene
      .plazaField()
      .repairHirosakiBridge()
      .then((ok) => (document.body.dataset.repaired = String(ok)));
  });
  const bridge = page.locator('.nq-bridge-deck canvas');
  const repair = page.locator('.nq-bridge-actions button').first();
  const press = async (selector: string) => {
    const target = page.locator(selector);
    if (hasTouch) await target.tap();
    else await target.press('Enter');
  };
  await expect(bridge).toHaveAttribute('data-rendered', '0');
  await press('[data-board="long"]');
  await press('[data-gap="1"]');
  await expect(repair).toBeDisabled();
  await expect(bridge).toHaveAttribute('data-rendered', '0');
  await press('[data-gap="3"]');
  await expect(bridge).toHaveAttribute('data-rendered', '1');
  await page.screenshot({ path: info.outputPath('bridge.png') });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const number of [2, 1]) {
    await press('[data-board="short"]');
    await press(`[data-gap="${number}"]`);
  }
  await expect(bridge).toHaveAttribute('data-rendered', '3');
  await expect(repair).toBeEnabled();
  await repair.click();
  await expect(page.locator('body')).toHaveAttribute('data-repaired', 'true');
  await expect(bridge).toHaveCount(0);
  expect(errors).toEqual([]);
});
