import { expect, test } from '@playwright/test';
import { STAGE_H, STAGE_W } from '../../src/ui/overlay';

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
  await expect(dialog.locator('[data-arena]')).toHaveCount(8);
  const field = page.locator('.nq-orchard-field');
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 30_000 });
  await expect(field).toBeVisible();
  const model = dialog.locator('.picker-model');
  const spin = dialog.getByRole('button', { name: 'まわす' });
  await expect(spin).toBeVisible({ timeout: 30_000 });
  const front = await model.screenshot();
  await spin.click();
  await expect.poll(async () => !(await model.screenshot()).equals(front)).toBe(true);
  await areas.selectOption('guardians');
  await expect(dialog.locator('[data-opponent]')).toHaveCount(6);
  await expect(dialog.locator('[data-opponent="kyushu-okinawa-islandboss-chishikigui"]')).toBeVisible();
  const guardian = 'kyushu-okinawa-islandboss-chishikigui';
  await dialog.locator('[data-opponent="' + guardian + '"]').click();
  await expect(model).toHaveAttribute('data-model-id', guardian);
  for (const id of [guardian + '.p0', guardian + '.p1', guardian]) {
    await dialog.locator('.picker-form').click();
    await expect(model).toHaveAttribute('data-model-id', id);
  }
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
  await expect(page).toHaveURL(/enemy=okinawa-painapon&arena=forest/);
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 60_000 });
  await expect(field).toHaveAttribute('data-enemy', 'okinawa-painapon');
  await expect(field).toHaveAttribute('data-ground', 'forest');
  await page.locator('.nq-box').click();
  await page.locator('.nq-cmd[data-cmd="skill"]').click();
  await page.locator('[data-skill]:not(.nq-opt-off)').first().click();
  await expect(page.locator('.nq-bq')).toBeVisible({ timeout: 15000 });
  const saveCount = await page.evaluate(async () => {
    // Opening an absent database would create it during the check.
    if (!(await indexedDB.databases()).some((db) => db.name === 'nihonquest')) return 0;
    function read<T>(request: IDBRequest<T>) {
      return new Promise<T>((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    }
    const db = await read(indexedDB.open('nihonquest'));
    try {
      if (!db.objectStoreNames.contains('saves')) return 0;
      return await read(db.transaction('saves', 'readonly').objectStore('saves').count());
    } finally {
      db.close();
    }
  });
  expect(saveCount).toBe(0);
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
  // ドラッグ後に静止してから測ると、投影座標に遅れて追いつくフレームを見逃す。
  const measure = await enemy.evaluateHandle((el) => {
    const plates = el.parentElement!;
    let maxOffset = 0;
    const sample = () => {
      const frame = plates.getBoundingClientRect();
      const y = parseFloat(getComputedStyle(plates).getPropertyValue('--enemy-y'));
      const projected = frame.top + y * (frame.height / plates.clientHeight);
      maxOffset = Math.max(maxOffset, Math.abs(el.getBoundingClientRect().bottom - projected));
    };
    const observer = new MutationObserver(sample);
    observer.observe(plates, { attributeFilter: ['style'] });
    return () => {
      observer.disconnect();
      sample();
      return maxOffset;
    };
  });
  // 横回転で高さの差が打ち消されないよう、縦方向にだけドラッグする。
  await field.locator('canvas').hover({ position: { x: 360, y: 160 } });
  await page.mouse.down();
  const bounds = (await field.boundingBox())!;
  await page.mouse.move(bounds.x + 360, bounds.y + 300, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => Math.abs((await enemy.boundingBox())!.y - before.y)).toBeGreaterThan(5);
  expect(await measure.evaluate((finish) => finish())).toBeLessThan(1);
  await measure.dispose();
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
