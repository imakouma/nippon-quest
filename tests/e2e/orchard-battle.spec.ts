import { expect, test } from '@playwright/test';
import { STAGE_H, STAGE_W } from '../../src/ui/overlay';
import ja from '../../content/i18n/ja.json' with { type: 'json' };

test.skip(process.env.E2E_USE_DEV_SERVER !== '1', '開発サーバー専用の試作画面');

// On macOS use Chromium's GPU-backed headless mode for this WebGL scene.
if (process.platform === 'darwin') {
  test.use({ launchOptions: { channel: 'chromium', args: ['--enable-gpu', '--use-angle=metal'] } });
}

test.describe('タッチ端末', () => {
  test.use({ hasTouch: true });
  test('りんご園も本編と同じ比率で中央に収まり、縦持ちでは回転を案内する', async ({ page }) => {
    await page.goto('/orchard-battle.html');
    await expect(page).toHaveTitle('日本クエスト　りんごえんのバトル');
    const field = page.locator('#field');
    const hud = page.locator('#hud');
    const notice = page.getByRole('status').filter({ hasText: ja.ui.turnScreen });
    for (const [width, height] of [
      [844, 390],
      [960, 540],
      [740, 660],
      [568, 320],
    ] as const) {
      await page.setViewportSize({ width, height });
      const scale = Math.min(width / STAGE_W, height / STAGE_H);
      await expect(field).toBeVisible();
      await expect(hud.getByRole('button', { name: ja.cmd.skill, exact: true })).toBeVisible();
      const rect = (await field.boundingBox())!;
      expect(rect.width).toBeCloseTo(STAGE_W * scale, 0);
      expect(rect.height).toBeCloseTo(STAGE_H * scale, 0);
      expect(rect.x * 2 + rect.width).toBeCloseTo(width, 0);
      expect(rect.y * 2 + rect.height).toBeCloseTo(height, 0);
      expect(await hud.boundingBox()).toEqual(rect);
      await expect(notice).toBeHidden();
      await page.setViewportSize({ width: height, height: width });
      await expect(notice).toBeVisible();
      await expect(field).toBeHidden();
    }
  });
});

test('PCの縦長画面ではりんご園でも操作できる', async ({ page }) => {
  await page.setViewportSize({ width: 682, height: 899 });
  await page.goto('/orchard-battle.html');
  await expect(page.locator('#nq-orientation-notice')).toBeHidden();
  await expect(page.locator('#field')).toBeVisible();
  expect(await page.locator('#field').boundingBox()).toEqual({ x: 0, y: 0, width: 682, height: 899 });
  await page.locator('.commands.actions > button').first().click();
  await expect(page.locator('.actions.skill > button').first()).toBeVisible();
});

test('カメラボタンを使わず、下中央の帯で技と結果を読める', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/orchard-battle.html');
  await page.locator('.commands.actions > button').first().click();
  await expect(page.locator('.camera')).toHaveCount(0);
  await page.locator('.actions.skill > button').first().click();
  await page.locator('.answers button').first().click();
  const caption = page.locator('.caption');
  await expect(caption).toHaveText(/ダメージ|はずれた/, { timeout: 15000 });
  const rect = (await caption.boundingBox())!;
  const field = (await page.locator('#field').boundingBox())!;
  expect(rect.y).toBeGreaterThan(field.y + field.height * 0.77);
  expect(rect.y + rect.height).toBeLessThanOrEqual(field.y + field.height);
  expect(rect.x + rect.width / 2).toBeCloseTo(field.x + field.width / 2, 0);
  expect(rect.x + rect.width).toBeLessThan((await page.locator('.gauge').boundingBox())!.x);
});

test('本編の青森戦で回転と仲間交代を行い、描画を失うと再読み込みを案内する', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto('/?debug=battle&battleView=3d&party=aomori&enemy=aomori-sakurapon&ground=mountain&lv=4');
  const field = page.locator('.nq-orchard-field');
  await expect(field).toBeAttached({ timeout: 60_000 });
  await expect(field).toHaveAttribute('data-ground', 'mountain');
  for (const [width, height] of [
    [844, 390],
    [390, 664],
    [844, 390],
  ] as const) {
    await page.setViewportSize({ width, height });
    const fit = Math.min(width, (height * STAGE_W) / STAGE_H);
    await expect.poll(async () => Math.abs((await field.boundingBox())!.width - fit)).toBeLessThan(1);
  }
  await expect(page.locator('.nq-box-next')).toBeVisible();
  await page.locator('.nq-box').click();
  // 出場中の3人は頭上に、控えのHPは交代時に表示する。
  await expect(field.getByRole('meter')).toHaveCount(3);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const enemy = field.locator('.status.enemy');
  const before = (await enemy.boundingBox())!;
  // 横回転で高さの差が打ち消されないよう、縦方向にだけドラッグする。
  await field.locator('canvas').hover({ position: { x: 360, y: 160 } });
  await page.mouse.down();
  const bounds = (await field.boundingBox())!;
  await page.mouse.move(bounds.x + 360, bounds.y + 300, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => Math.abs((await enemy.boundingBox())!.y - before.y)).toBeGreaterThan(5);
  const offset = await enemy.evaluate((el) => {
    const plates = el.parentElement!;
    const frame = plates.getBoundingClientRect();
    const y = parseFloat(getComputedStyle(plates).getPropertyValue('--enemy-y'));
    return Math.abs(el.getBoundingClientRect().bottom - frame.top - y * (frame.height / plates.clientHeight));
  });
  expect(offset).toBeLessThan(1);
  const swap = page.locator('.nq-cmd[data-cmd="swap"]');
  await swap.click();
  const choice = page.locator('.nq-menu .nq-opt:not(.nq-opt-off)').filter({ hasText: 'ブナッコ' }).first();
  await expect(choice.getByRole('meter')).toBeVisible();
  await choice.click();
  await expect(swap).toBeVisible({ timeout: 50_000 });
  await expect(field.locator('.ally')).toContainText('ブナッコ');
  await field
    .locator('canvas')
    .evaluate((canvas: HTMLCanvasElement) =>
      canvas.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext(),
    );
  await expect(field).not.toBeAttached();
  await expect(page.getByRole('alertdialog')).toContainText('WebGL 2');
  await expect(page.getByRole('button', { name: 'よみなおす' })).toBeVisible();
});

test('青森の相手と背景を選び直し、海辺のボス戦で技を出せる', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/?debug=battle&battleView=3d&party=aomori&enemy=aomori-nebutan&ground=farm&lv=5');
  const open = page.getByRole('button', { name: 'あいて・ばしょ' });
  await open.click({ timeout: 60_000 });
  const dialog = page.getByRole('dialog');
  await expect(dialog.locator('[data-opponent]')).toHaveCount(30);
  await expect(dialog.locator('[data-arena]')).toHaveCount(8);
  await dialog.locator('[data-opponent="aomori-ringoron"]').click();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.locator('.nq-orchard-field')).toHaveAttribute('data-enemy', 'aomori-nebutan');
  await open.click();
  await expect(dialog.locator('[data-opponent="aomori-nebutan"]')).toHaveAttribute('aria-pressed', 'true');
  await dialog.locator('[data-opponent="aomori-boss-tsugaru-no-nushi"]').click();
  await dialog.locator('[data-arena="beach"]').click();
  await dialog.getByRole('button', { name: 'バトルする' }).click();
  const battle = page.locator(
    '.nq-orchard-field[data-enemy="aomori-boss-tsugaru-no-nushi"][data-ground="beach"]',
  );
  await expect(battle).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 20_000 });
  await page.locator('.nq-box').click();
  await page.locator('.nq-cmd[data-cmd="skill"]').click();
  await page.locator('[data-skill]:not(.nq-opt-off)').first().click();
  await expect(page.locator('.nq-bq')).toBeVisible({ timeout: 15_000 });
  await expect(open).toBeHidden();
});

test('西日本の府県と地方ボスを切り替え、変身を見比べて戦える', async ({ page }) => {
  test.setTimeout(180000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto(
    '/?debug=battle&battleView=3d&party=aomori&enemy=osaka-hafuhafu-yaki&ground=farm&lv=5&pick=1',
  );
  const dialog = page.getByRole('dialog');
  const areas = dialog.getByRole('combobox');
  await expect(areas).toHaveValue('osaka', { timeout: 90000 });
  await expect(dialog.locator('[data-opponent]')).toHaveCount(11);
  const model = dialog.locator('.picker-model');
  const spin = dialog.getByRole('button', { name: 'まわす' });
  await expect(spin).toBeVisible({ timeout: 30000 });
  const front = await model.screenshot();
  await spin.click();
  await expect.poll(async () => !(await model.screenshot()).equals(front)).toBe(true);
  await areas.selectOption('guardians');
  await expect(dialog.locator('[data-opponent]')).toHaveCount(6);
  await expect(dialog.locator('[data-opponent="kyushu-okinawa-islandboss-chishikigui"]')).toBeVisible();
  await areas.selectOption('nara');
  await dialog.locator('[data-opponent^="nara-boss-"]').click();
  const preview = dialog.locator('.picker-picture .picker-portrait');
  const image = await preview.getAttribute('style');
  await dialog.locator('.picker-form').click();
  await expect(preview).not.toHaveAttribute('style', image!);
  await dialog.locator('[data-arena="forest"]').click();
  await areas.selectOption('okinawa');
  await dialog.locator('[data-opponent="okinawa-painapon"]').click();
  await expect(dialog.locator('.picker-form')).toHaveCount(0);
  await expect(dialog.locator('[data-arena="forest"]')).toHaveAttribute('aria-pressed', 'true');
  await dialog.locator('.picker-start').click();
  await expect(
    page.locator('.nq-orchard-field[data-enemy="okinawa-painapon"][data-ground="forest"]'),
  ).toBeVisible({ timeout: 90000 });
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 30000 });
  await page.locator('.nq-box').click();
  await page.locator('.nq-cmd[data-cmd="skill"]').click();
  await page.locator('[data-skill]:not(.nq-opt-off)').first().click();
  await expect(page.locator('.nq-bq')).toBeVisible({ timeout: 15000 });
});
