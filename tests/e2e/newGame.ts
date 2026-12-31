import { expect, type Page } from '@playwright/test';
import { AOMORI_FIRST_WILD_COUNTER } from '../../src/core/progression/battleTutorial';
import type { GameState } from '../../src/core/state/schema';
import type { SlotId } from '../../src/core/state/slots';

/** 必須になった新規ゲーム設定を、E2Eで同じ手順にそろえる。 */
export async function completeNewGameSetup(
  page: Page,
  name = 'ハル',
  { playFirstWild = false } = {},
): Promise<void> {
  await page.getByRole('button', { name: 'はじめる' }).click();
  const opening = page.getByRole('dialog', { name: 'ものがたりの シーン' });
  const retry = page.getByRole('button', { name: 'もういちど' });
  const nameInput = page.getByRole('textbox', { name: 'なまえ' });
  await expect
    .poll(
      async () => (await opening.isVisible()) || (await retry.isVisible()) || (await nameInput.isVisible()),
      { timeout: 30_000 },
    )
    .toBe(true);
  if (await retry.isVisible()) {
    await retry.click();
    await expect(opening).toBeVisible({ timeout: 30_000 });
  }
  if (await opening.isVisible()) await opening.getByRole('button', { name: 'スキップ' }).click();
  await nameInput.fill(name);
  await page.getByRole('button', { name: 'これで けってい' }).click();

  // Most E2E scenarios start after onboarding. Finish the battle tutorial via
  // the same visible interaction a player uses instead of clicking through its
  // modal backdrop or adding sleeps to every scenario.
  const storySkip = page.getByRole('button', { name: 'スキップ' });
  const tutorial = page.getByRole('dialog', { name: 'かいわ' });
  await expect
    .poll(async () => (await storySkip.isVisible()) || (await tutorial.isVisible()), { timeout: 30_000 })
    .toBe(true);
  if (await storySkip.isVisible()) await storySkip.click();
  await expect(tutorial).toBeVisible({ timeout: 30_000 });
  for (let step = 0; step < 16 && (await tutorial.isVisible()); step += 1) await tutorial.click();
  await expect(tutorial).toHaveCount(0);
  await expect(page.locator('#game-root canvas')).toHaveAttribute('data-input-ready', 'true', {
    timeout: 10_000,
  });
  // Unrelated field scenarios start after the fixed encounter. The opening tests play it through.
  if (!playFirstWild) {
    await page.evaluate((counter) => {
      const game = (window as unknown as { __nq?: Phaser.Game }).__nq;
      const state = game?.registry.get('game') as GameState | undefined;
      if (!state) return;
      game?.registry.set('game', {
        ...state,
        progress: { ...state.progress, counters: { ...state.progress.counters, [counter]: 2 } },
      });
    }, AOMORI_FIRST_WILD_COUNTER);
  }
}

/** Load a prepared slot through the game's normal Continue menu in an isolated browser. */
export function seedFirstSaveSlot(page: Page, game: GameState): Promise<void> {
  return seedSaveSlot(page, game, 1);
}

export async function seedSaveSlot(page: Page, game: GameState, slot: SlotId): Promise<void> {
  await page.evaluate(
    async ({ serializedState, slot }) => {
      const state = JSON.parse(serializedState);
      const open = (version?: number) =>
        new Promise<IDBDatabase>((resolve, reject) => {
          const req = indexedDB.open('nihonquest', version);
          req.onupgradeneeded = () => {
            if (!req.result.objectStoreNames.contains('saves')) req.result.createObjectStore('saves');
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
      let db = await open();
      if (!db.objectStoreNames.contains('saves')) {
        const version = db.version + 1;
        db.close();
        db = await open(version);
      }
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('saves', 'readwrite');
        tx.objectStore('saves').put(state, `save:${slot}`);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    },
    { serializedState: JSON.stringify(game), slot },
  );
  await page.reload();
}
