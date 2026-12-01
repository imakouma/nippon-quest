import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

test('画面外の目的地には矢印を出し、画面内ではミチルが近くで待つ', async ({ page }) => {
  test.setTimeout(120_000);
  const viewport = page.viewportSize();
  if (viewport && viewport.width < viewport.height)
    await page.setViewportSize({ width: viewport.height, height: viewport.width });
  const fixture = JSON.parse(
    readFileSync(fileURLToPath(new URL('../fixtures/michiru-tohoku-cleared.json', import.meta.url)), 'utf8'),
  );
  await page.goto('/');
  await expect(page.getByRole('menuitem', { name: 'はじめから' })).toBeEnabled({ timeout: 60_000 });
  await page.evaluate(async (state) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('nihonquest');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('saves', 'readwrite');
      tx.objectStore('saves').put(state, 'save:1');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }, fixture);
  await page.reload();
  await page.getByRole('menuitem', { name: 'つづきから' }).click();
  await page.getByRole('button', { name: /スロット 1.*テスト/ }).click();
  await expect(page.locator('.nq-quest-objective')).toContainText('つぎの', { timeout: 30_000 });
  await page.evaluate(async () => {
    const scene = window.__nq.scene.getScene('Overworld') as unknown as {
      fieldCamera: { focusAt(point: { x: number; y: number }, duration: number): Promise<void> };
    };
    await scene.fieldCamera.focusAt({ x: 200, y: 200 }, 0);
  });
  await expect(page.locator('.nq-quest-direction')).toBeVisible();
  await expect(page.locator('.nq-quest-face')).toBeVisible();
  await expect(page.locator('.nq-quest-arrow path')).toBeAttached();
  const before = await page.evaluate(() => {
    const scene = window.__nq.scene.getScene('Overworld') as unknown as {
      michiruGuide: { goal: string | null };
    };
    return scene.michiruGuide.goal;
  });
  expect(before).toBeNull();
  await page.evaluate(async () => {
    const scene = window.__nq.scene.getScene('Overworld') as unknown as {
      fieldCamera: { focusAt(point: { x: number; y: number }, duration: number): Promise<void> };
    };
    await scene.fieldCamera.focusAt({ x: 55 * 16 + 8, y: 66 * 16 + 8 }, 0);
  });
  await page.waitForTimeout(100);
  await page.evaluate(() => {
    const scene = window.__nq.scene.getScene('Overworld') as unknown as { renderHud(): void };
    scene.renderHud();
  });
  await expect(page.locator('.nq-quest-direction')).toHaveCount(0);
  await expect
    .poll(
      async () =>
        page.evaluate(() => {
          const game = (window as unknown as { __nq: Phaser.Game }).__nq;
          const scene = game.scene.getScene('Overworld') as unknown as {
            michiruGuide: {
              goal: string | null;
              route: Array<[number, number]> | null;
              tile: [number, number] | null;
            };
          };
          const { goal, route, tile } = scene.michiruGuide;
          return { goal, remaining: route?.length, tile };
        }),
      { timeout: 20_000 },
    )
    .toMatchObject({ goal: '55,66', remaining: 0 });
  const tile = await page.evaluate(() => {
    const game = (window as unknown as { __nq: Phaser.Game }).__nq;
    const scene = game.scene.getScene('Overworld') as unknown as { michiruGuide: { tile: [number, number] } };
    return scene.michiruGuide.tile;
  });
  expect(Math.abs(tile[0] - 55) + Math.abs(tile[1] - 66)).toBeLessThanOrEqual(1);
});
