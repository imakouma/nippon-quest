import { expect, test } from '@playwright/test';
import { completeNewGameSetup } from './newGame';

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
