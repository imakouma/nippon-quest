import { expect, test, type Page } from '@playwright/test';
import { createNewGame } from '../../src/core/state/newGame';
import { seedFirstSaveSlot } from './newGame';

// 開発版と配信ビルドの両方で、実際の IndexedDB の応答だけを保留する。
async function delaySaveReads(page: Page) {
  await page.addInitScript(() => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const get = IDBObjectStore.prototype.get;
    IDBObjectStore.prototype.get = function (key) {
      const request = get.call(this, key);
      if (this.name === 'saves') {
        request.addEventListener(
          'success',
          (event) => {
            event.stopImmediatePropagation();
            Reflect.set(window, '__releaseSaveCheck', release);
            void gate.then(() => request.dispatchEvent(new Event('success')));
          },
          { once: true },
        );
      }
      return request;
    };
  });
}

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
  await delaySaveReads(page);
  await page.addInitScript(() => {
    const tracks: string[] = [];
    Reflect.set(window, '__tracks', tracks);
    window.Audio = new Proxy(window.Audio, {
      construct(target, args: [string?]) {
        if (args[0]?.includes('/audio/bgm/')) tracks.push(args[0]);
        return new target(...args);
      },
    });
  });
  const tracks = () => page.evaluate(() => Reflect.get(window, '__tracks') as string[]);
  await page.reload();
  await expect
    .poll(() =>
      page.evaluate(
        () => typeof (window as unknown as { __releaseSaveCheck: () => void }).__releaseSaveCheck,
      ),
    )
    .toBe('function');
  await page.mouse.click(5, 5);
  await expect(page.locator('.nq-title-disabled-note')).toContainText('かくにんできない');
  const newGame = page.locator('.nq-title-opt').first();
  await expect(newGame).toBeDisabled();
  expect(await tracks()).toEqual([]);
  await page.evaluate(() => (window as unknown as { __releaseSaveCheck: () => void }).__releaseSaveCheck());
  await expect(newGame).toBeEnabled();
  expect(await tracks()).toEqual([expect.stringMatching(/\/title-theme\.mp3$/)]);
  await newGame.click();
  await expect(page.locator('.nq-save-slots > div > button').first()).toContainText(/こわれ|うわがき/);
});

test('セーブ確認に失敗した場合も新規開始できない', async ({ page }) => {
  test.setTimeout(60_000);
  await page.addInitScript(() => {
    const get = IDBObjectStore.prototype.get;
    IDBObjectStore.prototype.get = function (key) {
      if (this.name === 'saves') throw new DOMException('test save read failure', 'UnknownError');
      return get.call(this, key);
    };
  });
  await page.goto('/');
  await expect(page.locator('.nq-title-disabled-note')).toContainText('かくにんできない', {
    timeout: 45_000,
  });
  await expect(page.locator('.nq-title-opt').first()).toBeDisabled();
  await expect(page.locator('.nq-title-opt').nth(1)).toBeDisabled();
});

test('セーブ確認で有効になった「つづきから」を矢印キーで選べる', async ({ page }) => {
  test.setTimeout(90_000);
  // 初期ナビゲーションから待機を仕込み、起動中の先読みも必ず止める。
  await delaySaveReads(page);
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  await seedFirstSaveSlot(page, createNewGame({ name: 'ハル', grade: 1 }));
  await page.waitForFunction(() => typeof Reflect.get(window, '__releaseSaveCheck') === 'function');

  const newGame = page.getByRole('menuitem', { name: 'はじめから' });
  const resume = page.getByRole('menuitem', { name: 'つづきから' });
  await expect(newGame).toBeDisabled();
  await expect(resume).toBeDisabled();
  await page.evaluate(() => Reflect.get(window, '__releaseSaveCheck')());
  await expect(newGame).toBeEnabled();
  await expect(resume).toBeEnabled();
  await newGame.focus();
  await page.keyboard.press('ArrowDown');
  await expect(resume).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(newGame).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(resume).toBeFocused();
  await expect(resume).toHaveClass(/nq-focus/);
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'つづきから' })).toBeVisible();
  await expect(dialog.getByRole('button', { name: /スロット 1.*ハル/ })).toBeEnabled();
});
