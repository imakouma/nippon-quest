import { expect, test, type Page } from '@playwright/test';
import { createNewGame } from '../../src/core/state/newGame';
import { seedFirstSaveSlot } from './newGame';

const questionId = 'kokugo.g1.bun-no-kimari.0001';

async function openNotebook(page: Page) {
  await page.getByRole('button', { name: 'メニュー' }).click();
  await page.locator('.nq-menu-card-mistakes').click();
  await expect(page.locator('.nqn-hero')).toBeVisible();
}

test('まちがいノートで解き直して手押しの記録を見返せる', async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await page.getByRole('menuitem', { name: /はじめから/ }).waitFor();
  const game = createNewGame({ name: 'ハル', grade: 1 });
  game.progress.counters['story.prologue'] = 1;
  game.learning.mistakes = [questionId];
  await page.evaluate(async (serializedState) => {
    const state = JSON.parse(serializedState);
    const open = (version?: number) =>
      new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('nihonquest', version);
        request.onupgradeneeded = () => {
          if (!request.result.objectStoreNames.contains('saves')) request.result.createObjectStore('saves');
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    let db = await open();
    if (!db.objectStoreNames.contains('saves')) {
      const version = db.version + 1;
      db.close();
      db = await open(version);
    }
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction('saves', 'readwrite');
      transaction.objectStore('saves').put(state, 'save:1');
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    db.close();
  }, JSON.stringify(game));
  const continueGame = async () => {
    await page.reload();
    await page.getByRole('menuitem', { name: /つづきから/ }).click();
    await page.getByRole('button', { name: /スロット 1/ }).click();
    await expect(page.getByRole('button', { name: 'メニュー' })).toBeVisible({ timeout: 30_000 });
  };
  await continueGame();
  await openNotebook(page);
  const notebook = page.locator('.nqn[role="dialog"]');
  const controls = notebook.locator('button:visible:not([disabled])');
  await expect(notebook).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(controls.last()).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(controls.first()).toBeFocused();
  await page.getByRole('button', { name: /きょうかを.*えらぶ/ }).click();
  await page.locator('.nqn-subjects button').first().click();
  await expect(page.locator('.nqn-journal')).toBeVisible();
  await page.locator('.nqn-questions button').first().click();
  await page.getByRole('button', { name: /はてな/ }).click();
  await expect(page.locator('.nqn-question-actions button')).toBeFocused();
  await page.keyboard.down('Escape');
  await expect(notebook).toBeFocused();
  await expect(page.locator('.nqn-journal')).toBeVisible();
  await page.keyboard.down('Escape');
  await page.keyboard.up('Escape');
  await expect(page.locator('.nqn-journal')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.nqn-subjects')).toBeVisible();
  await page.locator('.nqn-subjects button').first().click();
  await page.locator('.nqn-questions button').first().click();
  await page.getByRole('button', { name: /まる/ }).click();
  await expect(page.locator('.nqn-zoom')).toBeVisible();
  await page.locator('.nqn-zoom').click();
  await page.locator('.nqn-see-card').click();
  await expect(page.locator('.nqn-slots .nqn-ink')).toHaveCount(1);
  await page.locator('.nqn-slots button').first().click();
  await expect(page.locator('.nqn-panel')).toContainText('ふつうの');
  await page.locator('.nqn-panel button').click();
  await expect(page.getByRole('button', { name: /まる/ })).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const request = indexedDB.open('nihonquest');
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        try {
          return await new Promise<number>((resolve, reject) => {
            const request = db.transaction('saves').objectStore('saves').get('save:1');
            request.onsuccess = () => resolve(request.result?.learning.reviewStamps?.length ?? 0);
            request.onerror = () => reject(request.error);
          });
        } finally {
          db.close();
        }
      }),
    )
    .toBe(1);
  await continueGame();
  await openNotebook(page);
  await page.getByRole('button', { name: /スタンプカードを.*る/ }).click();
  await expect(page.locator('.nqn-slots .nqn-ink')).toHaveCount(1);
  await page.screenshot({ path: testInfo.outputPath('review-stamp.png') });
});

test('12個目の押印直後は Escape で完成したカードへ戻る', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await page.getByRole('menuitem', { name: /はじめから/ }).waitFor();
  const game = createNewGame({ name: 'ハル', grade: 1 });
  game.progress.counters['story.prologue'] = 1;
  game.learning.reviewStamps = Array.from({ length: 11 }, (_, i) => ({
    questionId: `seeded-review-${i}`,
    at: i + 1,
    x: 0,
    y: 0,
    seed: i,
  }));
  game.learning.pendingReviewStamps = ['seeded-review-0', questionId];
  await seedFirstSaveSlot(page, game);
  await page.getByRole('menuitem', { name: /つづきから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await openNotebook(page);
  await page.getByRole('button', { name: /ハンコを.*おす/ }).click();
  await page.locator('.nqn-zoom').click();
  await expect(page.locator('.nqn-see-card')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.nqn-card')).toBeVisible();
  await expect(page.locator('.nqn-slots .nqn-ink')).toHaveCount(12);
});

test('学年を下げた後も上の学年のまちがいを解き直せる', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await page.getByRole('menuitem', { name: /はじめから/ }).waitFor();
  const game = createNewGame({ name: 'ハル', grade: 1 });
  game.progress.counters['story.prologue'] = 1;
  game.learning.mistakes = ['sansu.g2.random-add.0001'];
  await seedFirstSaveSlot(page, game);
  await page.getByRole('menuitem', { name: /つづきから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await expect(page.getByRole('button', { name: 'メニュー' })).toBeVisible({ timeout: 30_000 });
  expect(await page.evaluate(() => window.__nq.registry.get('bankGrade'))).toBe(1);
  await page.evaluate((question) => {
    const registry = window.__nq.registry;
    const bank = registry.get('bank');
    const get = bank.get.bind(bank);
    const load = registry.get('loadAdvancedPracticeBank');
    let readsAfterArchive = 0;
    let archiveReady = false;
    bank.get = (id: string) => {
      if (archiveReady && id === question) {
        document.body.dataset.notebookBankReads = String(++readsAfterArchive);
      }
      return get(id);
    };
    registry.set('loadAdvancedPracticeBank', async () => {
      const loaded = await load();
      document.body.dataset.notebookBankReads = '0';
      archiveReady = true;
      return loaded;
    });
  }, game.learning.mistakes[0]!);
  const archive = page.waitForResponse('**/content/questions-g6-bundle.json');
  await openNotebook(page);
  expect((await archive).ok()).toBe(true);
  await page.getByRole('button', { name: /やってみる/ }).click();
  await expect(page.locator('#nq-question-prompt')).toContainText('□に はいる かずを かこう。');
  await expect(page.locator('body')).toHaveAttribute('data-notebook-bank-reads', '0');
  expect(await page.evaluate(() => window.__nq.registry.get('bankGrade'))).toBe(1);
});

test('まちがいノートは日付不明を含めて日ごとの問題数を表示する', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  const game = createNewGame({ name: 'ハル', grade: 1 });
  game.progress.counters['story.prologue'] = 1;
  game.learning.mistakes = [1, 2, 3, 4].map((n) => `kokugo.g1.bun-no-kimari.000${n}`);
  game.learning.mistakeDates = {
    [game.learning.mistakes[0]!]: Date.UTC(2026, 10, 15, 12),
    [game.learning.mistakes[1]!]: Date.UTC(2026, 10, 15, 12),
    [game.learning.mistakes[2]!]: Date.UTC(2026, 10, 14, 12),
  };
  await seedFirstSaveSlot(page, game);
  await page.getByRole('menuitem', { name: /つづきから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await openNotebook(page);
  await page.getByRole('button', { name: /きょうかを.*えらぶ/ }).click();
  await page.locator('.nqn-subjects button').first().click();
  const recent = page.locator('aside .nqn-dates button');
  await expect(recent).toHaveCount(3);
  await expect(recent.first()).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.nqn-questions button')).toHaveCount(2);
  await expect(recent.nth(0).locator('small')).toContainText('あと 2');
  await expect(recent.nth(1).locator('small')).toContainText('あと 1');
  await expect(recent.nth(2).locator('small')).toContainText('あと 1');

  await page.locator('.nqn-journal aside > button').click();
  const archive = page.locator('.nqn-journal section .nqn-dates button');
  await expect(page.getByRole('button', { name: '2026/11', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(archive).toHaveCount(2);
  await expect(archive.first().locator('small')).toContainText('あと 2');
  await page.locator('.nqn-months button').last().click();
  await expect(archive).toHaveCount(1);
  await expect(archive.first().locator('small')).toContainText('あと 1');
  await archive.first().click();
  await expect(recent.last()).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.nqn-questions button')).toHaveCount(1);
});

for (const [device, viewport] of [
  ['iPhone 13', { width: 844, height: 390 }],
  ['Pixel 5', { width: 851, height: 393 }],
] as const) {
  test.describe(device, () => {
    test.use({ viewport, hasTouch: true });

    test('最初の有効な並べ替えボタンにフォーカスする', async ({ page }, testInfo) => {
      test.setTimeout(90_000);
      await page.goto('/');
      const game = createNewGame({ name: 'ハル', grade: 1 });
      game.progress.counters['story.prologue'] = 1;
      game.learning.mistakes = ['kokugo.g1.tsutaeru.0002'];
      await seedFirstSaveSlot(page, game);
      await page.getByRole('menuitem', { name: /つづきから/ }).tap();
      await page.getByRole('button', { name: /スロット 1/ }).tap();
      await openNotebook(page);
      await page.getByRole('button', { name: /やってみる/ }).tap();

      const frame = page.locator('.nq-bq');
      const firstCard = frame.locator('.nq-sort-card').first();
      await expect(firstCard.getByRole('button', { name: /まえへ/ })).toBeDisabled();
      const moveBack = firstCard.getByRole('button', { name: /うしろへ/ });
      await expect(moveBack).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(frame.locator(':focus')).toHaveCount(1);
      await moveBack.tap();
      await expect(firstCard).toContainText('たねを まく');
      await page.screenshot({ path: testInfo.outputPath('sort-order-focus.png') });
    });
  });
}
