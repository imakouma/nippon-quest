import { expect, test } from '@playwright/test';
import { createNewGame } from '../../src/core/state/newGame';
import { seedFirstSaveSlot } from './newGame';
import { advanceQuestionFeedback } from './helpers/questionReview';

test('保護者設定で練習を時間制限なしにしてロードマップから解く', async ({ page }) => {
  test.setTimeout(90_000);
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  const state = createNewGame({ name: 'ハル', grade: 1 });
  state.progress.counters['story.prologue'] = 1;
  await seedFirstSaveSlot(page, state);
  await page.getByRole('menuitem', { name: /つづきから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await page.getByRole('button', { name: 'メニュー', exact: true }).click();
  const menu = page.getByRole('dialog', { name: 'メニュー', exact: true });
  await page.getByRole('button', { name: 'せってい', exact: true }).click();
  const settings = page.getByRole('dialog', { name: 'せってい' });
  await settings.getByRole('button', { name: /ほごしゃ/ }).click();
  await page.getByLabel('あんしょうばんごう').fill('123456');
  await page.getByRole('button', { name: 'ひらく', exact: true }).click();
  const setting = page.getByRole('combobox', { name: /(?:練習|れんしゅう).*(?:制限時間|せいげんじかん)/ });
  await expect(setting).toHaveValue('limited');
  await setting.selectOption('unlimited');
  await expect(setting).toHaveValue('unlimited');
  await page.getByRole('checkbox', { name: /上|うえ/ }).check();
  await page.screenshot({ path: 'test-results/sansu-untimed-setting.png' });
  await page.keyboard.press('Escape');
  await expect(settings).toBeVisible();
  await expect(settings.locator('[data-settings-page="controls"]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(settings).toHaveCount(0);
  await expect(menu).toBeVisible();
  await menu.getByRole('button', { name: 'がくしゅう', exact: true }).click();
  await page.locator('.nq-learning-book-sansu').click();
  const atlas = page.frameLocator('.nq-roadmap-atlas');
  await expect(atlas.locator('main')).toHaveAttribute('data-subject', 'sansu');
  await atlas.getByRole('button', { name: '単元の全体図' }).click();
  await atlas.locator('[data-unit="sansu.g1.legacy-math-1-1"]').click();
  const advancedBundle = page.waitForResponse('**/content/questions-g6-bundle.json');
  await atlas.getByRole('button', { name: 'この単元へ' }).click();
  expect((await advancedBundle).ok()).toBe(true);
  await expect(page.locator('.nq-bq-slot .nq-q')).toBeVisible();
  expect(await page.evaluate(() => window.__nq.registry.get('bankGrade'))).toBe(1);
  await expect(page.locator('.nq-bq-slot .nq-timer')).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('#nq-orientation-notice')).toBeVisible();
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(page.locator('#nq-orientation-notice')).toBeHidden();
  await expect(page.locator('.nq-question-canvas')).toHaveAttribute('data-layout', 'landscape');
  await expect(page.locator('.nq-bq-slot .nq-timer')).toHaveCount(0);
  await page.screenshot({ path: 'test-results/sansu-untimed-practice.png' });
  const frame = page.locator('.nq-bq');
  if (await frame.locator('.nq-choice').count()) {
    await frame.locator('.nq-choice').first().click();
  } else {
    for (const input of await frame.locator('.nq-q-input input').all()) await input.fill('0');
    await frame.locator('.nq-input-submit').click();
  }
  await advanceQuestionFeedback(page);
  await expect(frame).toHaveCount(0);
  await expect(atlas.locator('main')).toHaveAttribute('data-subject', 'sansu');
  await expect(atlas.getByRole('button', { name: 'この単元へ' })).toBeVisible();
  await atlas.getByRole('button', { name: 'もどる', exact: true }).click();
  await expect(page.locator('.nq-learning-book')).toHaveCount(6);
  await page.locator('.nq-menu-back').click();
  await page.getByRole('button', { name: 'がくしゅう', exact: true }).click();
  await expect(page.locator('.nq-learning-book-sansu')).toBeVisible();
});
