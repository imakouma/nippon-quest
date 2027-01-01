import { expect, test } from '@playwright/test';
import { createNewGame } from '../../src/core/state/newGame';
import { AOMORI_FIRST_WILD_COUNTER } from '../../src/core/progression/battleTutorial';
import type { FieldPartnerPose } from '../../src/scenes/overworld/fieldPartner';
import { seedFirstSaveSlot } from './newGame';

test('フィールドで出撃中のマナビモノ1体が主人公の通ったマスをたどる', async ({ page }, info) => {
  test.setTimeout(90_000);
  const state = createNewGame({ name: 'ハル', grade: 1 });
  state.progress.currentMap = 'aomori-field';
  state.progress.position = { x: 41 * 16, y: 87 * 16 };
  state.progress.counters['story.prologue'] = 1;
  state.progress.counters[AOMORI_FIRST_WILD_COUNTER] = 2;
  state.progress.counters['dev:all'] = 1;
  state.party.owned = [
    { uid: 'nebutan', monsterId: 'aomori-nebutan', level: 1, levelCap: 10, xp: 0 },
    { uid: 'kokeppi', monsterId: 'aomori-kokeppi', level: 1, levelCap: 10, xp: 0 },
  ];
  state.party.team = ['kokeppi', 'nebutan'];
  state.party.activeUid = 'nebutan';
  await page.route('/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }), {
    times: 1,
  });
  await page.goto('/');
  await seedFirstSaveSlot(page, state);
  await page.getByRole('menuitem', { name: /つづきから/ }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  const canvas = page.locator('#game-root canvas');
  await expect(canvas).toHaveAttribute('data-player-tile', '41,87', { timeout: 30_000 });

  const view = page.locator('#aomori-field-3d');
  const snapshots = () =>
    page.evaluate(() => {
      const scene = window.__nq.scene.getScene('Overworld');
      return scene.children.list.flatMap((child) => {
        if (!child.active || !('visible' in child) || !child.visible || !child.data?.has('fieldPartner'))
          return [];
        const { id, x } = child.getData('fieldPartner') as FieldPartnerPose;
        return [{ id, x }];
      });
    });
  await expect(view).toHaveAttribute('data-field-partner', 'aomori-nebutan');
  await expect.poll(snapshots).toEqual([{ id: 'aomori-nebutan', x: 41 }]);
  await page.evaluate(() => {
    const field = window.__nq.scene.getScene('Overworld') as unknown as {
      playerLocomotion: { tile(): [number, number] };
      fieldInput: { setTouchDirection(direction: 'right' | null): void };
    };
    field.fieldInput.setTouchDirection('right');
    const release = () => {
      if (field.playerLocomotion.tile()[0] === 43) field.fieldInput.setTouchDirection(null);
      else requestAnimationFrame(release);
    };
    requestAnimationFrame(release);
  });
  await expect(canvas).toHaveAttribute('data-player-tile', '43,87');
  await expect(view).toHaveAttribute('data-field-partner', 'aomori-nebutan');
  await expect.poll(snapshots).toEqual([{ id: 'aomori-nebutan', x: 42 }]);
  await page.screenshot({ path: info.outputPath('field-partner.png') });
});
