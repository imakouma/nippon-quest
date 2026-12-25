import { expect, test } from '@playwright/test';
import { createNewGame } from '../../src/core/state/newGame';
import { seedFirstSaveSlot } from './newGame';

test('りんごの町の3D表示で歩き、店員と話して買い物できる', async ({ page, isMobile }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await page.getByRole('menuitem', { name: 'はじめから' }).waitFor();
  const game = createNewGame({ name: 'ハル', grade: 1 });
  game.player.gold = 500;
  game.settings.movementControl = 'dpad';
  game.progress.currentMap = 'aomori-town';
  game.progress.position = { x: 208, y: 320 };
  game.progress.fieldSnapshot.facing = 'up';
  game.progress.eventsDone.push('regionboss.aomori.nebuta');
  Object.assign(game.progress.counters, {
    'story.prologue': 1,
    'story.hero-identity': 1,
    'story.aomori.first-wild': 2,
    'story.town.aomori': 1,
    'story.musubi-dama.guide': 1,
    'visit:aomori-town': 1,
  });
  await seedFirstSaveSlot(page, game);
  await page.getByRole('menuitem', { name: 'つづきから' }).click();
  await page.getByRole('button', { name: /スロット 1/ }).click();
  const canvas = page.locator('#game-root canvas');
  await expect(canvas).toHaveAttribute('data-town-renderer', '3d', { timeout: 30_000 });
  await expect(canvas).toHaveAttribute('data-player-tile', '13,20');
  if (isMobile) await page.locator('.nq-direction-pad-up').click({ delay: 200 });
  else {
    await page.keyboard.down('ArrowUp');
    await expect(canvas).toHaveAttribute('data-player-tile', '13,19');
    await page.keyboard.up('ArrowUp');
  }
  await expect(canvas).toHaveAttribute('data-player-tile', '13,19');
  const talk = page.getByRole('button', { name: 'はなす', exact: true });
  if (isMobile) await talk.tap();
  else await talk.click();
  const dialogue = page.getByRole('dialog', { name: 'かいわ' });
  const buyChoice = page.getByRole('menuitem', { name: /かう/ });
  for (let step = 0; step < 16 && !(await buyChoice.isVisible()); step += 1) await dialogue.click();
  await buyChoice.click();
  const shop = page.getByRole('dialog', { name: 'かう' });
  const buy = shop.locator('.nq-town-buy');
  if (isMobile) await buy.tap();
  else await buy.click();
  await expect(shop.locator('.nq-party-msg')).toContainText('かった');
  await expect(canvas).toHaveAttribute('data-town-renderer', '3d');
});
