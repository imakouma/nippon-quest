import { expect, test } from '@playwright/test';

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
  // Software-only Chromium keeps the static portrait and the regular battle UI.
  const field = page.locator('.nq-orchard-field');
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 30_000 });
  const accelerated = await field.isVisible();
  if (accelerated) {
    const model = dialog.locator('.picker-model');
    const spin = dialog.getByRole('button', { name: 'まわす' });
    await expect(spin).toBeVisible({ timeout: 30_000 });
    const front = await model.screenshot();
    await spin.click();
    await expect.poll(async () => !(await model.screenshot()).equals(front)).toBe(true);
  }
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
  await expect(page).toHaveURL(/enemy=okinawa-painapon&arena=forest/);
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 60_000 });
  if (accelerated) {
    await expect(field).toHaveAttribute('data-enemy', 'okinawa-painapon');
    await expect(field).toHaveAttribute('data-ground', 'forest');
  }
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
