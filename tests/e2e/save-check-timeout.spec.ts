import { expect, test } from '@playwright/test';

test('確認が遅れても保存済みスロットを空として開始できない', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await expect(page.locator('.nq-title-opt').first()).toBeEnabled({ timeout: 30_000 });
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('nihonquest');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('saves', 'readwrite');
      tx.objectStore('saves').put({ old: true }, 'save:1');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  });
  await page.addInitScript(() => {
    const original = window.setTimeout;
    window.setTimeout = ((handler: TimerHandler, timeout?: number, ...args: unknown[]) =>
      original(handler, timeout === 15_000 ? 100 : timeout, ...args)) as typeof window.setTimeout;
  });
  await page.route('**/src/core/state/save.ts*', async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    const marker = 'export async function summaries() {';
    if (!body.includes(marker)) throw new Error('summaries injection point missing');
    await route.fulfill({
      response,
      body: body.replace(
        marker,
        `${marker}\n  await new Promise(resolve => { window.__releaseSaveCheck = resolve; });`,
      ),
    });
  });
  await page.reload();
  await expect
    .poll(() =>
      page.evaluate(
        () => typeof (window as unknown as { __releaseSaveCheck: () => void }).__releaseSaveCheck,
      ),
    )
    .toBe('function');
  await page.waitForTimeout(300);
  const newGame = page.locator('.nq-title-opt').first();
  await expect(newGame).toBeDisabled();
  await page.evaluate(() => (window as unknown as { __releaseSaveCheck: () => void }).__releaseSaveCheck());
  await expect(newGame).toBeEnabled();
  await newGame.click();
  await expect(page.locator('.nq-save-slots > div > button').first()).toContainText(/こわれ|うわがき/);
});

test('セーブ確認に失敗した場合も新規開始できない', async ({ page }) => {
  test.setTimeout(60_000);
  await page.route('**/src/core/state/save.ts*', async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    const marker = 'export async function summaries() {';
    if (!body.includes(marker)) throw new Error('summaries injection point missing');
    await route.fulfill({
      response,
      body: body.replace(marker, `${marker}\n  throw new Error('test save read failure');`),
    });
  });
  await page.goto('/');
  await expect(page.locator('.nq-title-disabled-note')).toContainText('かくにんできない', {
    timeout: 45_000,
  });
  await expect(page.locator('.nq-title-opt').first()).toBeDisabled();
  await expect(page.locator('.nq-title-opt').nth(1)).toBeDisabled();
});
