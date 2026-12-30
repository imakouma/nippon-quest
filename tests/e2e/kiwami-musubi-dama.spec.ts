import { expect, test, type Page } from '@playwright/test';
import type Phaser from 'phaser';
import { holdCaptureCelebration } from './captureCelebration';
import type { ActionResult, BattleState } from '../../src/core/battle/types';
import type { ContentIndex } from '../../src/core/content/loader';

type MusubiBattle = Phaser.Scene & {
  state: BattleState;
  content: ContentIndex;
  syncViews(): void;
  showCommands(): void;
  runQuestion(): Promise<ActionResult>;
};

async function start(page: Page): Promise<void> {
  await page.goto('/?debug=battle');
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 150_000 });
  await page.locator('.nq-box').click();
  await expect(page.getByRole('menuitem', { name: 'どうぐ' })).toBeVisible();
}

for (const viewport of [{ width: 960, height: 540 }]) {
  test(`きわみむすび玉の投球と新規図鑑登録 ${viewport.width}x${viewport.height}`, async ({
    page,
  }, testInfo) => {
    test.setTimeout(240_000);
    await page.setViewportSize(viewport);
    await start(page);
    await page.evaluate(() => {
      const battle = window.__nq.scene.getScene('Battle') as MusubiBattle;
      battle.state.isBossBattle = false;
      battle.state.enemy.isBoss = false;
      battle.state.enemy.hp = 1;
      // 捕獲率の検査は単体テストに任せ、ここでは登録までの画面を検証する。
      battle.state.guaranteedMusubi = true;
      battle.state.ally.hero.stats.spd = 9999;
      battle.state.enemy.stats.spd = 1;
      const game = battle.registry.get('game');
      game.dex.monsters = game.dex.monsters.filter((id: string) => id !== battle.state.enemy.refId);
      battle.state.ally.items = { 'common-kiwami-musubi-dama': 2 };
      battle.runQuestion = async () => {
        window.__musubiQuestionShown = true;
        return { score: 1, timeMs: 100, attempts: 1 };
      };
      battle.syncViews();
      battle.showCommands();
    });

    await page.getByRole('menuitem', { name: 'どうぐ' }).click();
    const item = page.locator('[data-item="common-kiwami-musubi-dama"]');
    await expect(item).toBeVisible();
    await expect(item).toHaveAttribute('aria-disabled', 'false');
    await page.screenshot({ path: testInfo.outputPath('kiwami-item-menu.png') });
    await item.click();

    await expect.poll(() => page.evaluate(() => window.__musubiQuestionShown)).toBe(true);
    await expect
      .poll(() =>
        page.evaluate(() => {
          const battle = window.__nq.scene.getScene('Battle') as MusubiBattle;
          return battle.state.ally.items['common-kiwami-musubi-dama'];
        }),
      )
      .toBe(1);
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const battle = window.__nq.scene.getScene('Battle');
            return battle.children.list.some((child) => {
              const image = child as Phaser.GameObjects.Image;
              return image.texture?.key === 'bt.item.common-kiwami-musubi-dama' && image.visible;
            });
          }),
        { intervals: [50] },
      )
      .toBe(true);
    const capture = page.getByRole('dialog', { name: 'なかまが ふえた！' });
    await expect(capture.getByRole('figure')).toBeVisible({ timeout: 60_000 });
    await expect(capture.locator('canvas.nq-captured-talisman-monster[data-model-id]')).toBeVisible();
    const releaseCelebration = await holdCaptureCelebration(page);
    await capture.getByRole('button', { name: 'つぎへ', exact: true }).click();
    await expect(page.locator('.nq-dex-celebration')).toBeVisible({ timeout: 60_000 });
    await expect(page.locator('.nq-dex-celebration')).toContainText('ずかん');
    const book = page.locator('.nq-dex-book');
    const newSlot = book.locator('.nq-dex-slot.is-new');
    await expect(newSlot).toHaveCount(1);
    await expect(book.locator('.nq-dex-slot')).toHaveCount(6);
    await expect(newSlot.locator('[data-model-thumb]')).toBeAttached();
    await expect(book.locator('.nq-dex-slot:not(.is-known):not(.is-new) [data-model-thumb]')).toHaveCount(0);
    const before = Number(await page.locator('.nq-dex-count-before').textContent());
    const after = Number(await page.locator('.nq-dex-count-after').textContent());
    expect(after).toBe(before + 1);
    await expect
      .poll(() => newSlot.locator('[data-model-thumb]').evaluate((img) => getComputedStyle(img).opacity))
      .toBe('1');
    await expect
      .poll(() => page.locator('.nq-dex-count-after').evaluate((el) => getComputedStyle(el).opacity))
      .toBe('1');
    const card = await page.locator('.nq-dex-celebration-card').boundingBox();
    expect(card).not.toBeNull();
    expect(card!.x).toBeGreaterThanOrEqual(0);
    expect(card!.y).toBeGreaterThanOrEqual(0);
    expect(card!.x + card!.width).toBeLessThanOrEqual(viewport.width);
    expect(card!.y + card!.height).toBeLessThanOrEqual(viewport.height);
    await page.screenshot({ path: testInfo.outputPath('kiwami-dex-registration.png') });
    await expect
      .poll(() =>
        page.evaluate(() => {
          const battle = window.__nq.scene.getScene('Battle') as MusubiBattle;
          return battle.registry.get('game').dex.monsters.includes(battle.state.enemy.refId);
        }),
      )
      .toBe(true);
    await releaseCelebration();
  });
}

declare global {
  interface Window {
    __musubiQuestionShown?: boolean;
  }
}
