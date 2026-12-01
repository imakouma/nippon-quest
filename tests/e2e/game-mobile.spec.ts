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
  await slots.getByRole('button', { name: /スロット 1/ }).tap();
  const setup = page.getByRole('dialog', { name: 'たびの じゅんび' });
  await expect(setup.getByRole('combobox', { name: /がくねん/ })).toBeVisible();
  const avatar = setup.getByRole('img', { name: 'しゅじんこうの みため' });
  await expect(avatar).toHaveCSS('height', '192px');
  for (const label of ['かみ 2', 'かみがた 2', 'め 2']) {
    const option = setup.getByRole('button', { name: label, exact: true });
    await option.tap();
    await expect(option).toHaveAttribute('aria-pressed', 'true');
  }
  const colors = setup.locator('.nq-eye-colors button');
  await expect(colors).toHaveCount(8);
  await colors.last().tap();
  await expect(colors.last()).toHaveAttribute('aria-pressed', 'true');
  const fits = await setup.evaluate((element) => element.scrollHeight <= element.clientHeight + 1);
  expect(fits).toBe(true);
  await expect(setup.getByRole('button', { name: 'はじめる' })).toBeInViewport();
  await page.screenshot({ path: testInfo.outputPath('appearance-landscape.png') });
  await setup.getByRole('button', { name: 'もどる' }).tap();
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

test('新規青森の紙芝居をタップで送り、リンゴロン戦で技を選べる', async ({ page }, info) => {
  test.setTimeout(120_000);
  const screen = page.viewportSize()!;
  await page.setViewportSize({ width: screen.height, height: screen.width });
  await page.goto('/');
  await page.getByRole('menuitem', { name: /はじめから/ }).tap();
  await page.getByRole('button', { name: /スロット 1/ }).tap();
  await page.getByRole('combobox', { name: /がくねん/ }).selectOption('1');

  const start = page.getByRole('button', { name: 'はじめる' });
  await start.tap();
  const opening = page.getByRole('dialog', { name: 'ものがたりの シーン' });
  const art = opening.locator('.nq-cutscene-illustration');
  await expect(art).toBeVisible({ timeout: 30_000 });
  await expect.poll(() => art.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await opening.getByRole('button', { name: 'オート ON' }).tap();
  await opening.getByRole('button', { name: 'つぎの せりふへ' }).tap();
  await page.screenshot({ path: info.outputPath('aomori-opening-landscape.png') });
  await opening.getByRole('button', { name: 'スキップ' }).tap();
  await page.getByRole('textbox', { name: 'なまえ' }).fill('ハル');
  await page.getByRole('button', { name: 'これで けってい' }).tap();
  await opening.getByRole('button', { name: 'スキップ' }).tap();
  const guidance = page.getByRole('dialog', { name: 'かいわ' });
  await expect(guidance).toBeVisible();
  for (let step = 0; step < 8 && (await guidance.isVisible()); step += 1) await guidance.tap();
  await expect(page.locator('#game-root canvas')).toHaveAttribute('data-input-ready', 'true');
  await page.keyboard.down('ArrowRight');
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 20_000 });
  await page.keyboard.up('ArrowRight');
  await expect(page.locator('.nq-box-text')).toContainText('リンゴロン');
  await page.locator('.nq-box').tap();
  await page.locator('.nq-cmd[data-cmd="skill"]').tap();
  await expect(page.locator('[data-skill]:not(.nq-opt-off)').first()).toBeVisible();
  await page.screenshot({ path: info.outputPath('aomori-first-battle-landscape.png') });
});
