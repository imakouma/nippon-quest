import { expect, test, type Page } from '@playwright/test';
import { AOMORI_FIRST_WILD_COUNTER } from '../../src/core/progression/battleTutorial';
import { completeNewGameSetup } from './newGame';

async function walk(
  page: Page,
  key: 'ArrowRight' | 'ArrowUp',
  tiles: number,
  expected: 'move' | 'regionBoss' = 'move',
): Promise<void> {
  const player = page.locator('canvas[data-player-tile]');
  await expect(player).toHaveAttribute('data-input-ready', 'true', { timeout: 30_000 });
  for (let tile = 0; tile < tiles; tile += 1) {
    const before = (await player.getAttribute('data-player-tile'))!;
    const [x, y] = before.split(',').map(Number) as [number, number];
    // 長押しを描画後に解除すると、低速な端末では次の一歩が始まってしまう。
    await player.evaluate((canvas, arrow) => {
      delete (canvas as HTMLElement).dataset.lastMovement;
      const field = window.__nq.scene.getScene('Overworld') as unknown as {
        fieldInput: { setTouchDirection(direction: 'right' | 'up', singleStep: boolean): void };
      };
      field.fieldInput.setTouchDirection(arrow === 'ArrowRight' ? 'right' : 'up', true);
    }, key);
    await expect(player).toHaveAttribute('data-last-movement', expected);
    const next = key === 'ArrowRight' ? [x + 1, y] : [x, y - 1];
    await expect(player).toHaveAttribute('data-player-tile', expected === 'move' ? next.join(',') : before);
  }
}

async function markIntroductionDone(page: Page): Promise<void> {
  await page.evaluate(async (firstWildCounter) => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('nihonquest');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction('saves', 'readwrite');
      const store = transaction.objectStore('saves');
      const request = store.get('save:1');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const state = request.result;
        state.player.name = 'ハル';
        state.progress.counters['story.prologue'] = 1;
        state.progress.counters['story.hero-identity'] = 1;
        delete state.progress.counters[firstWildCounter];
        state.progress.counters['story.town.aomori'] = 1;
        state.progress.counters['story.musubi-dama.complete'] = 1;
        delete state.progress.counters['tutorial.battle-basics.pending'];
        if (!state.progress.eventsDone.includes('tutorial.battle-basics'))
          state.progress.eventsDone.push('tutorial.battle-basics');
        state.updatedAt = Date.now();
        store.put(state, 'save:1');
      };
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    database.close();
  }, AOMORI_FIRST_WILD_COUNTER);
}

test('青森の最初のぬしは開始地点から離れた奥地にいて、ボス影で待ち構える', async ({ page }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(String(error)));

  await page.goto('/?dev');
  await expect(page.getByRole('menuitem', { name: /はじめから/ })).toBeVisible({ timeout: 30_000 });
  await page.getByRole('menuitem', { name: /はじめから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await completeNewGameSetup(page);
  await expect(page.getByRole('button', { name: 'メニュー' })).toBeVisible({ timeout: 30_000 });
  await page.reload();
  await expect(page.getByRole('menuitem', { name: 'つづきから' })).toBeEnabled({ timeout: 30_000 });
  await markIntroductionDone(page);
  await page.getByRole('menuitem', { name: 'つづきから' }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  await expect(page.getByRole('button', { name: 'メニュー' })).toBeVisible({ timeout: 30_000 });

  // 通常状態のボス配置を確認するため、説明を閉じてランダム戦闘の乱数判定だけを止める。
  const dialogue = page.locator('.nq-dlg');
  for (let step = 0; step < 12 && (await dialogue.isVisible()); step += 1) {
    await dialogue.click();
    await page.waitForTimeout(100);
  }
  await expect(dialogue).toHaveCount(0);
  await page.evaluate(() => {
    const game = (
      window as unknown as {
        __nq: { scene: { getScene(key: string): unknown } };
      }
    ).__nq;
    const field = game.scene.getScene('Overworld') as { rng: { chance: () => boolean } };
    field.rng.chance = () => false;
  });
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const game = (
            window as unknown as {
              __nq: { scene: { getScene(key: string): unknown } };
            }
          ).__nq;
          return (game.scene.getScene('Overworld') as { busy: boolean }).busy;
        }),
      { timeout: 10_000 },
    )
    .toBe(false);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

  const player = page.locator('canvas[data-player-tile]');
  await expect(player).toHaveAttribute('data-player-tile', '61,69');
  await walk(page, 'ArrowUp', 1);
  await walk(page, 'ArrowRight', 10);
  await walk(page, 'ArrowUp', 10);

  await page.screenshot({ path: 'test-results/aomori-remote-boss.png' });
  await walk(page, 'ArrowUp', 1, 'regionBoss');
  await expect(page.locator('.nq-dlg')).toContainText('ねぶたまつりエリアの ぬし');
  for (
    let step = 0;
    step < 3 && !(await page.getByRole('menuitem', { name: 'はい' }).isVisible());
    step += 1
  ) {
    await page.locator('.nq-dlg').click();
    await page.waitForTimeout(100);
  }
  await expect(page.getByRole('menuitem', { name: 'はい' })).toBeVisible();
  expect(errors).toEqual([]);
});
