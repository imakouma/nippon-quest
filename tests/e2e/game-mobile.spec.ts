import { expect, test } from '@playwright/test';
import { completeNewGameSetup, seedFirstSaveSlot } from './newGame';
import { createNewGame } from '../../src/core/state/newGame';
import questions from '../../content/subject-roadmap-questions.json' with { type: 'json' };

test('横画面の国語の技マップが自分の進捗を表示し、必要な単元に戻れる', async ({ page }, info) => {
  test.setTimeout(150_000);
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: size.height, height: size.width });
  await page.goto('/');
  await page.getByRole('menuitem', { name: /はじめから/ }).waitFor();
  const unit = 'kokugo.g1.hiragana';
  const ids = questions[unit];
  const state = createNewGame({ name: 'ハル', grade: 1 });
  state.progress.counters['story.prologue'] = 1;
  const prerequisite = 'kokugo.g1.kotoba-asobi';
  for (const id of questions[prerequisite]) state.progress.counters['kokugo-perfect:' + id] = 1;
  state.learning.mastery[prerequisite] = {
    value: 1,
    n: questions[prerequisite].length,
    lastAt: state.updatedAt,
  };
  state.progress.counters['kokugo-perfect:' + ids[0]!] = 1;
  await seedFirstSaveSlot(page, state);
  await page.getByRole('menuitem', { name: /つづきから/ }).tap();
  await page.getByRole('button', { name: /スロット 1/ }).tap();
  await page.getByRole('button', { name: 'メニュー', exact: true }).tap();
  await page
    .locator('.nq-menu-home')
    .getByRole('button', { name: /がくしゅう/ })
    .tap();
  await page.locator('.nq-roadmap-subject[data-subject="kokugo"]').tap();
  await page.locator('.nq-roadmap-atlas-open').tap();
  const atlas = page.frameLocator('.nq-roadmap-atlas');
  await atlas.locator('#units').tap();
  const hiragana = atlas.locator(`.ua-unit[data-unit="${unit}"]`);
  await expect(hiragana).toContainText(`1 / ${ids.length}`);
  await hiragana.tap();
  await expect(atlas.getByRole('button', { name: /満点にした例/ })).toHaveCount(0);
  await page.screenshot({ path: info.outputPath('kokugo-roadmap-landscape.png') });
  await atlas.getByRole('button', { name: 'この単元へ' }).tap();
  await expect(page.locator('.nq-roadmap-selection-name')).toContainText('ひらがな');
});

test('スマホのタイトルでセーブ枠をタップして戻れる', async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await page.goto('/');
  const start = page.locator('.nq-title-opt').first();
  await expect(start).toBeEnabled({ timeout: 60_000 });
  await expect(page.locator('#nq-orientation-notice')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('title-portrait.png') });
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: size.height, height: size.width });
  await expect(page.locator('#nq-orientation-notice')).toBeHidden();
  await start.tap();
  const slots = page.locator('.nq-save-slots');
  await expect(slots).toBeVisible();
  await expect(slots.locator('button')).toHaveCount(4);
  await page.screenshot({ path: testInfo.outputPath('title-landscape.png') });
  await slots.getByRole('button', { name: 'もどる' }).tap();
  await expect(start).toBeVisible();
});

test('スマホの戦闘画面でメッセージと技をタップできる', async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: size.height, height: size.width });
  await page.goto('/?debug=battle&enemy=aomori-ringoron&lv=8');
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 60_000 });
  await page.locator('.nq-box').tap();
  const skill = page.locator('.nq-cmd[data-cmd="skill"]');
  await expect(skill).toBeVisible({ timeout: 20_000 });
  await page.screenshot({ path: testInfo.outputPath('battle-landscape.png') });
  await skill.tap();
  await expect(page.locator('[data-skill]:not(.nq-opt-off)').first()).toBeVisible();
});

test('スマホのフィールドでメニューをタップして開ける', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: size.height, height: size.width });
  await page.goto('/');
  const start = page.locator('.nq-title-opt').first();
  await expect(start).toBeEnabled({ timeout: 60_000 });
  await start.tap();
  await page.locator('.nq-save-slots > div > button').first().tap();
  await completeNewGameSetup(page);
  const menu = page.getByRole('button', { name: 'メニュー', exact: true });
  await expect(menu).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('field-landscape.png') });
  await menu.tap();
  const dialog = page.getByRole('dialog', { name: 'メニュー' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'ずかん', exact: true }).tap();
  const regions = dialog.getByRole('combobox', { name: /ずかん/ });
  const category = dialog.getByRole('button', { name: 'マナビモノ' });
  const [regionBox, categoryBox] = await Promise.all([regions.boundingBox(), category.boundingBox()]);
  expect(regionBox!.x).toBeGreaterThan(categoryBox!.x);
  expect(regionBox!.y).toBeCloseTo(categoryBox!.y, 0);
  expect(regionBox!.height).toBeCloseTo(categoryBox!.height, 0);
  await regions.tap();
  await regions.selectOption('');
  await expect(dialog.locator('.nq-dex-card-number').nth(9)).toHaveText('No.010');
  await page.screenshot({ path: testInfo.outputPath('dex-all-regions-landscape.png') });
});
