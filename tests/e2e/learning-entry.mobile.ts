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
  await expect(entry.locator('.nq-learning-stacked-spine')).toHaveCount(20);
  const covers = entry.locator('.nq-learning-cover-art');
  await expect(covers).toHaveCount(6);
  await expect
    .poll(() =>
      covers.evaluateAll((images) => images.every((img) => (img as HTMLImageElement).naturalWidth > 0)),
    )
    .toBe(true);
  await expect(entry.locator('.nq-learning-meter')).toHaveCount(6);
  await expect(entry.locator('.nq-learning-book-sansu .nq-learning-spine')).toContainText('算数');
  await expect(entry.locator('.nq-learning-book-sansu')).toBeEnabled();
  await expect(entry.locator('.nq-learning-book-rika')).toBeDisabled();
  await expect(entry.locator('.nq-learning-continue')).toHaveCount(0);
  // WebKitでは撮影時の再レイアウトで背表紙のずれが消えるため、撮影前に実際のタップ先を確認する。
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await expect
    .poll(() =>
      entry.locator('button').evaluateAll((books) =>
        books
          .filter((book) => {
            const { x, y, width, height } = book.getBoundingClientRect();
            return !book.contains(document.elementFromPoint(x + width / 2, y + height / 2));
          })
          .map((book) => book.getAttribute('aria-label') ?? book.textContent),
      ),
    )
    .toEqual([]);
  const kokugo = entry.locator('.nq-learning-stack-kokugo');
  await kokugo.locator('.nq-learning-stacked-spine').first().tap();
  await expect(kokugo.locator('.nq-learning-cover-art')).toHaveAttribute('alt', /^(国語|こくご) 2年生$/);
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

test('学年の背表紙をEnterで選んで表紙から地図を開ける', async ({ page }) => {
  const { width, height } = page.viewportSize()!;
  await page.setViewportSize({ width: height, height: width });
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  const state = createNewGame({ name: 'ハル', grade: 2 });
  state.progress.counters['story.prologue'] = 1;
  await seedFirstSaveSlot(page, state);
  await page.getByRole('menuitem', { name: /つづきから/ }).tap();
  await page.getByRole('button', { name: /スロット 1/ }).tap();
  await page.getByRole('button', { name: 'メニュー', exact: true }).tap();
  await page
    .locator('.nq-menu-home')
    .getByRole('button', { name: /がくしゅう/ })
    .tap();
  const stack = page.locator('.nq-learning-stack-sansu');
  const cover = stack.locator('.nq-learning-cover-art');
  await expect(cover).toHaveAttribute('alt', '算数 2年生');
  await expect(cover).toHaveJSProperty('naturalWidth', 342);
  const lockedSpine = stack.getByRole('button', { name: /算数 6年生/ });
  await lockedSpine.tap();
  await expect(cover).toHaveAttribute('alt', '算数 6年生');
  await expect(cover).toHaveJSProperty('naturalWidth', 342);
  await expect(stack.locator('.nq-learning-book')).toBeDisabled();
  await expect(page.locator('.nq-roadmap-atlas')).toHaveCount(0);
  const spine = stack.getByRole('button', { name: '算数 1年生', exact: true });
  await expect(spine).toBeVisible();
  await spine.press('Enter');
  await expect(stack.locator('.nq-learning-book')).toBeFocused();
  await expect(cover).toHaveAttribute('alt', '算数 1年生');
  await expect(cover).toHaveJSProperty('naturalWidth', 342);
  await expect(page.locator('.nq-roadmap-atlas')).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(
    page.frameLocator('.nq-roadmap-atlas').getByRole('combobox', { name: '技の学年' }),
  ).toHaveValue('1');
});
