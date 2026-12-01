import { expect, test } from '@playwright/test';
import { createNewGame } from '../../src/core/state/newGame';
import { seedFirstSaveSlot } from './newGame';

test('学習メニューの本棚と学年別一覧から地図を開ける', async ({ page }, info) => {
  test.setTimeout(150_000);
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: size.height, height: size.width });
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  const state = createNewGame({ name: 'ハル', grade: 1 });
  state.progress.counters['story.prologue'] = 1;
  await seedFirstSaveSlot(page, state);
  await page.getByRole('menuitem', { name: /つづきから/ }).tap();
  await page.getByRole('button', { name: /スロット 1/ }).tap();
  await page.getByRole('button', { name: 'メニュー', exact: true }).tap();
  await page
    .locator('.nq-menu-home')
    .getByRole('button', { name: /がくしゅう/ })
    .tap();
  const entry = page.locator('.nq-learning-entry');
  await expect(entry.locator('.nq-learning-book')).toHaveCount(6);
  await expect(entry.locator('.nq-learning-book-sansu')).toBeEnabled();
  await expect(entry.locator('.nq-learning-book-rika')).toBeDisabled();
  await expect(entry.locator('.nq-learning-continue')).toHaveCount(0);
  await page.screenshot({ path: info.outputPath('learning-bookshelf.png') });
  await entry.getByRole('button', { name: /くわしく/ }).tap();
  await expect(entry.locator('table tbody tr')).toHaveCount(6);
  await entry.getByRole('button', { name: /もどる/ }).tap();
  await entry.locator('.nq-learning-book-sansu').tap();
  const atlas = page.frameLocator('.nq-roadmap-atlas');
  await expect(atlas.getByRole('combobox', { name: '教科' })).toHaveValue('sansu');
  await atlas.getByRole('button', { name: 'もどる', exact: true }).tap();
  await expect(entry.locator('.nq-learning-book-sansu')).toBeVisible();
});
