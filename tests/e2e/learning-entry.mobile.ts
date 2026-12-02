import { expect, test } from '@playwright/test';
import { createNewGame } from '../../src/core/state/newGame';
import { seedFirstSaveSlot } from './newGame';

test('学習メニューの本棚から学年の地図を開ける', async ({ page }, info) => {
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
  const bookshelf = page.getByRole('dialog').filter({ has: entry });
  await expect(bookshelf).toHaveCSS('background-image', /roadmap-wood/);
  await expect(bookshelf).toHaveCSS('border-top-color', 'rgb(129, 87, 56)');
  await expect(bookshelf.locator('.nq-menu-head')).toHaveCSS('background-color', 'rgb(255, 241, 207)');
  await expect(bookshelf.locator('.nq-menu-back')).toHaveCSS('font-size', '16px');
  await expect(entry.locator('.nq-learning-book')).toHaveCount(6);
  const kokugo = entry.locator('.nq-learning-book-kokugo');
  const cover = kokugo.locator('.nq-learning-cover-art');
  await expect(cover).toBeVisible();
  await expect.poll(() => cover.evaluate((img) => (img as HTMLImageElement).naturalWidth)).toBe(342);
  await expect(kokugo.locator('.nq-learning-meter')).toBeVisible();
  await expect(entry.locator('.nq-learning-book-sansu .nq-learning-cover-art')).toHaveCount(0);
  await expect(entry.locator('.nq-learning-book-sansu .nq-learning-spine')).toContainText('算数');
  await expect(entry.locator('.nq-learning-book-sansu')).toBeEnabled();
  await expect(entry.locator('.nq-learning-book-rika')).toBeDisabled();
  await expect(entry.locator('.nq-learning-continue')).toHaveCount(0);
  await page.screenshot({ path: info.outputPath('learning-bookshelf.png') });
  await expect(entry.getByRole('button', { name: /くわしく/ })).toHaveCount(0);
  await entry.locator('.nq-learning-book-sansu').tap();
  const atlas = page.frameLocator('.nq-roadmap-atlas');
  await expect(atlas.locator('main')).toHaveAttribute('data-subject', 'sansu');
  await expect(atlas.getByRole('combobox', { name: '教科' })).toHaveCount(0);
  await expect(atlas.getByRole('combobox', { name: '技の学年' })).toHaveValue('1');
  await atlas.getByRole('button', { name: 'もどる', exact: true }).tap();
  await expect(entry.locator('.nq-learning-book-sansu')).toBeVisible();
});
