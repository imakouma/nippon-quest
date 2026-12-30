import { expect, test } from '@playwright/test';
import { createNewGame } from '../../src/core/state/newGame';

test('タイトルでセーブ確認に失敗しても案内を一度だけ表示し、操作欄とクレジットを隠さない', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => {
    Object.defineProperty(IDBObjectStore.prototype, 'get', {
      value() {
        throw new DOMException('Storage unavailable', 'UnknownError');
      },
    });
  });
  await page.goto('/');
  const note = page.locator('.nq-title-disabled-note');
  await expect(note).toContainText('かくにんできない', { timeout: 45_000 });
  await expect(page.locator('.nq-title-menu')).toHaveCSS('opacity', '1');
  await page.keyboard.press('Enter');
  await expect(page.getByText(/かくにんできないよ/)).toHaveCount(1);
  const panel = await page.locator('.nq-title-menu').boundingBox();
  const message = await note.boundingBox();
  const credits = await page.locator('.nq-title-credit').boundingBox();
  expect(panel!.y + panel!.height).toBeLessThanOrEqual(message!.y);
  expect(message!.y + message!.height).toBeLessThanOrEqual(credits!.y);
});

test('復旧・破損したセーブでも上書きの案内が次の枠や戻るボタンにはみ出さない', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  const start = page.getByRole('menuitem', { name: 'はじめから' });
  await expect(start).toBeEnabled({ timeout: 30_000 });
  await page.evaluate(
    async (serializedSave) => {
      const save = JSON.parse(serializedSave);
      const database = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('nihonquest');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      await new Promise<void>((resolve, reject) => {
        const tx = database.transaction('saves', 'readwrite');
        const store = tx.objectStore('saves');
        store.put(save, 'save:1');
        store.put(save, 'backup:2');
        store.put({ old: true }, 'save:2');
        store.put({ old: true }, 'save:3');
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error);
      });
      database.close();
    },
    JSON.stringify(createNewGame({ name: 'あいうえおか', grade: 1 })),
  );
  await page.reload();
  await start.click({ timeout: 30_000 });
  const slots = page.locator('.nq-save-slots > div > button');
  await expect(slots.nth(1)).toContainText('ふっきゅう');
  await expect(slots.nth(2)).toContainText('こわれた');
  await expect(slots.locator('small')).toHaveCount(4);
  for (const slot of await slots.all()) {
    expect(await slot.evaluate((node) => node.scrollHeight <= node.clientHeight + 1)).toBe(true);
  }
});

test('たびのじゅんびの色選択は全段階で48px以上の操作幅と高さを保つ', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await page.getByRole('menuitem', { name: 'はじめから' }).click({ timeout: 30_000 });
  await page.getByRole('button', { name: /スロット 1/ }).click();
  const setup = page.locator('.nq-new-game');
  for (const count of [8, 8, 7, 10]) {
    await setup.getByRole('button', { name: 'つぎへ' }).click();
    const colors = setup.locator('.nq-step-colors button');
    await expect(colors).toHaveCount(count);
    expect(
      await colors.evaluateAll((buttons) =>
        buttons.every((b) => b instanceof HTMLButtonElement && b.offsetWidth >= 48 && b.offsetHeight >= 48),
      ),
    ).toBe(true);
    await colors.last().click();
    await expect(colors.last()).toHaveAttribute('aria-pressed', 'true');
    expect(await setup.evaluate((form) => form.scrollHeight <= form.clientHeight + 1)).toBe(true);
  }
});
