import { expect, test } from '@playwright/test';
import { createNewGame } from '../../src/core/state/newGame';
import { completeNewGameSetup, seedFirstSaveSlot, seedSaveSlot } from './newGame';

test('タイトル画面で問題バンクを先読みしない', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (request) => requests.push(new URL(request.url()).pathname));
  await page.goto('/?resetSaves=1');
  await expect(page.getByRole('menuitem', { name: /はじめから/ })).toBeVisible({ timeout: 20_000 });
  expect(requests.filter((path) => /questions-(?:g\d-)?bundle\.json$/.test(path))).toEqual([]);
});

test('開始確定後の暗転中に選んだ学年の問題を一度だけ取得する', async ({ page }) => {
  await page.goto('/?resetSaves=1');
  await page.getByRole('menuitem', { name: /はじめから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await page.evaluate(() => {
    const game = (window as unknown as { __nq: Phaser.Game }).__nq;
    game.events.once('title:start', () => performance.mark('test:title-start'));
  });

  await page.getByRole('button', { name: 'はじめる' }).click();
  await expect(page.getByRole('dialog', { name: 'ものがたりの シーン' })).toBeVisible({
    timeout: 30_000,
  });
  const timing = await page.evaluate(() => ({
    starts: performance
      .getEntriesByType('resource')
      .filter((entry) => entry.name.endsWith('/questions-g1-bundle.json'))
      .map((entry) => entry.startTime),
    transitionEnd: performance.getEntriesByName('test:title-start')[0]?.startTime ?? 0,
  }));
  expect(timing.starts).toHaveLength(1);
  expect(timing.starts[0]).toBeLessThan(timing.transitionEnd);
});

for (const failPrefetch of [false, true]) {
  test(`新規開始は青森マップの先読みを${failPrefetch ? '失敗時に再取得する' : '再利用する'}`, async ({
    page,
  }) => {
    let requests = 0;
    await page.route('**/maps/aomori-field.json', (route) => {
      requests += 1;
      return failPrefetch && requests === 1 ? route.abort('failed') : route.continue();
    });
    await page.goto('/?resetSaves=1');
    await page.getByRole('menuitem', { name: /はじめから/ }).click();
    await page.getByRole('button', { name: /スロット 1/ }).click();
    expect(requests).toBe(0);
    await page.getByRole('button', { name: 'はじめる' }).click();
    await expect(page.getByRole('dialog', { name: 'ものがたりの シーン' })).toBeVisible({
      timeout: 30_000,
    });
    expect(requests).toBe(failPrefetch ? 2 : 1);
  });
}

test('ゲームコンテンツの読込に失敗しても、開始操作から再試行できる', async ({ page }) => {
  test.setTimeout(90_000);
  let bundleAttempts = 0;
  let failContent = true;
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.route('**/content/content-bundle.json', async (route) => {
    bundleAttempts += 1;
    if (failContent) {
      await route.fulfill({ status: 503, contentType: 'text/plain', body: 'temporary failure' });
      return;
    }
    await route.continue();
  });
  await page.route('**/content/manifest.json', async (route) => {
    if (failContent) {
      await route.fulfill({ status: 503, contentType: 'text/plain', body: 'temporary failure' });
      return;
    }
    await route.continue();
  });

  await page.goto('/');
  await expect(page.getByRole('menuitem', { name: /はじめから/ })).toBeVisible({ timeout: 20_000 });
  await page.getByRole('menuitem', { name: /はじめから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await page.getByRole('button', { name: 'はじめる' }).click();
  expect(pageErrors).toEqual([]);
  const retry = page.getByRole('button', { name: 'もういちど' });
  await expect(retry).toBeVisible({ timeout: 60_000 });
  expect(bundleAttempts).toBeGreaterThan(0);
  await expect(page.locator('.nq-error')).toContainText('よみこみに しっぱいしました');
  await expect(page.locator('.nq-error')).not.toContainText('503');
  await expect(page.locator('.nq-error')).not.toContainText('temporary failure');
  failContent = false;
  await retry.click();

  await expect(page.getByRole('dialog', { name: 'ものがたりの シーン' })).toBeVisible({ timeout: 30_000 });
  await expect(retry).toHaveCount(0);
});

test('初回セーブに失敗しても再試行で保存とゲーム開始を完了する', async ({ page }) => {
  await page.addInitScript(() => {
    const put = IDBObjectStore.prototype.put;
    let failed = false;
    IDBObjectStore.prototype.put = function (value, key) {
      const request = put.call(this, value, key);
      if (!failed && this.name === 'saves' && key === 'save:2') {
        failed = true;
        this.transaction.abort();
      }
      return request;
    };
  });
  await page.goto('/');
  await page.getByRole('menuitem', { name: /はじめから/ }).click();
  await page.getByRole('button', { name: /スロット 2/ }).click();
  await page.getByRole('button', { name: 'はじめる' }).click();

  const retry = page.getByRole('button', { name: 'もういちど' });
  await expect(retry).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('.nq-error')).toContainText('セーブに しっぱいしました');
  await expect(page.getByRole('dialog', { name: 'ものがたりの シーン' })).toHaveCount(0);
  await retry.click();
  await expect(page.getByRole('dialog', { name: 'ものがたりの シーン' })).toBeVisible({ timeout: 30_000 });
  await expect(retry).toHaveCount(0);

  await page.reload();
  await page.getByRole('menuitem', { name: /つづきから/ }).click();
  await expect(page.getByRole('button', { name: /スロット 2.*Lv/ })).toBeEnabled();
});

test('古いオートセーブ失敗の再試行で新しい保存を上書きしない', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('menuitem', { name: /はじめから/ }).click();
  await page.getByRole('button', { name: /スロット 2/ }).click();
  await completeNewGameSetup(page, 'リトライ');
  await expect(page.getByRole('button', { name: /の ちずを ひらく/ })).toBeVisible({ timeout: 30_000 });
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    let failed = false;
    IDBObjectStore.prototype.put = function (value, key) {
      const request = put.call(this, value, key);
      if (this.name === 'saves' && key === 'save:2' && value.player.gold === 111 && !failed) {
        failed = true;
        this.transaction.abort();
      }
      return request;
    };
  });
  const setGold = (gold: number) =>
    page.evaluate((value) => {
      const registry = window.__nq.registry;
      const game = registry.get('game');
      registry.set('game', { ...game, player: { ...game.player, gold: value } });
    }, gold);
  const savedGold = () =>
    page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('nihonquest');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      try {
        return await new Promise<number>((resolve, reject) => {
          const request = db.transaction('saves').objectStore('saves').get('save:2');
          request.onsuccess = () => resolve(request.result.player.gold);
          request.onerror = () => reject(request.error);
        });
      } finally {
        db.close();
      }
    });

  await setGold(111);
  const retry = page.getByRole('button', { name: 'もういちど' });
  await expect(retry).toBeVisible();
  await setGold(222);
  await expect.poll(savedGold).toBe(222);
  await retry.click();
  await expect(retry).toHaveCount(0);
  await expect.poll(savedGold).toBe(222);
});

test('再ビルドで古いゲームSceneが消えても、続きからを保って自動復帰できる', async ({ page }) => {
  // 新規ゲームの演出に依存せず、既定と違うスロットへの自動復帰を検証する。
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  const saved = createNewGame({ name: 'リトライ', grade: 1 });
  Object.assign(saved.progress.counters, {
    'story.prologue': 1,
    'story.hero-identity': 1,
    'story.aomori.first-wild': 2,
  });
  await seedSaveSlot(page, saved, 2);
  let failedOnce = false;
  await page.route(
    /\/(?:assets|scenes\/entries)\/(?:overworld|battle)(?:-.+\.js|\.ts)(?:\?.*)?$/i,
    async (route) => {
      if (!failedOnce) {
        failedOnce = true;
        await route.abort('failed');
        return;
      }
      await route.continue();
    },
  );
  await page.getByRole('menuitem', { name: /つづきから/ }).click();
  await page.getByRole('button', { name: /スロット 2.*リトライ/ }).click();

  const retry = page.getByRole('button', { name: 'もういちど' });
  await expect(page.getByRole('button', { name: /の ちずを ひらく/ })).toBeVisible({ timeout: 30_000 });
  expect(failedOnce).toBe(true);
  await expect(page.locator('canvas[data-player-tile]')).toHaveAttribute('data-input-ready', 'true');
  expect(await page.evaluate(() => window.__nq.registry.get('game').player.name)).toBe('リトライ');
  await expect(retry).toHaveCount(0);
});

test('新規ゲーム開始を確定すると遷移中にスロットを選び直せない', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('menuitem', { name: 'はじめから' }).click();
  await page.getByRole('button', { name: /スロット 2/ }).click();
  const setup = page.locator('form.nq-new-game');

  const retainedSetup = await setup.evaluate((form: HTMLFormElement) => {
    form.requestSubmit();
    form.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    return form.isConnected;
  });
  expect(retainedSetup).toBe(true);
  await expect(page.getByRole('dialog', { name: 'ものがたりの シーン' })).toBeVisible({
    timeout: 30_000,
  });
  const savedSlots = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('nihonquest');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<IDBValidKey[]>((resolve, reject) => {
        const request = db.transaction('saves').objectStore('saves').getAllKeys();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    } finally {
      db.close();
    }
  });
  expect(savedSlots.filter((key) => String(key).startsWith('save:'))).toEqual(['save:2']);
});

test('開いた一覧からセーブが消えても別のスロットで続行できる', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await seedFirstSaveSlot(page, createNewGame({ name: 'ハル', grade: 1 }));
  const updateSaves = (saved: ReturnType<typeof createNewGame> | null) =>
    page.evaluate(
      async (serialized: string | null) => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const request = indexedDB.open('nihonquest');
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction('saves', 'readwrite');
          const slots = tx.objectStore('saves');
          if (serialized) slots.put(JSON.parse(serialized), 'save:2');
          else {
            slots.delete('save:1');
            slots.delete('backup:1');
          }
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
        db.close();
      },
      saved ? JSON.stringify(saved) : null,
    );
  await updateSaves(createNewGame({ name: 'アキ', grade: 1 }));
  await page.reload();

  const resume = page.getByRole('menuitem', { name: 'つづきから' });
  await resume.click();
  const first = page.getByRole('button', { name: /スロット 1.*ハル/ });
  await expect(first).toBeEnabled();
  await updateSaves(null);
  await first.click();

  await expect(resume).toBeEnabled();
  await resume.click();
  await expect(page.getByRole('button', { name: /スロット 1/ })).toBeDisabled();
  await page.getByRole('button', { name: /スロット 2.*アキ/ }).click();
  await expect(page.getByRole('button', { name: /の ちずを ひらく/ })).toBeVisible({ timeout: 30_000 });
});
