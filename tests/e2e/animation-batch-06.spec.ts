import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { battleModel } from '../../src/rendering/orchardBattle/battleModel';
import type Phaser from 'phaser';
import type { BattleEvent, BattleState } from '../../src/core/battle/types';

type Battle = Phaser.Scene & {
  enemySprite: Phaser.GameObjects.Sprite;
  state: BattleState;
  animate(event: BattleEvent): Promise<void>;
};

const manifest = JSON.parse(readFileSync('assets/sprites/animations/batch-06/manifest.json', 'utf8')) as {
  id: string;
  key: string;
}[];

for (const viewport of [
  { width: 960, height: 540 },
  { width: 640, height: 360 },
]) {
  test(`batch-06全53体の3D形状と代表戦の待機・攻撃・復帰・KO ${viewport.width}`, async ({ page }, info) => {
    test.setTimeout(4 * 60_000);
    await page.setViewportSize(viewport);
    const browserErrors: string[] = [];
    page.on('pageerror', (error) => browserErrors.push(error.message));
    page.on('request', (req) => {
      if (req.url().includes('/assets/sprites/')) browserErrors.push(req.url());
    });
    expect(manifest).toHaveLength(53);
    for (const { id } of manifest) {
      const mesh = battleModel(id);
      expect(mesh, id).toBeDefined();
      const depth = mesh!.vertices.filter((_, i) => i % 9 === 2);
      expect(Math.max(...depth) - Math.min(...depth), id).toBeGreaterThan(0.3);
      expect(mesh!.indices.length, id).toBeGreaterThan(0);
    }

    await page.goto(`/?debug=battle&enemy=${manifest[0]!.id}&lv=5`);
    await page.waitForFunction(() => window.__nq?.scene.isActive('Battle'), undefined, {
      timeout: 60_000,
    });
    await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 60_000 });
    await page.locator('.nq-box').click();
    await expect(page.locator('.nq-cmd[data-cmd="skill"]')).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('.nq-orchard-field')).toHaveAttribute('data-enemy', manifest[0]!.id);
    const model = page.locator('.nq-orchard-field canvas');
    await expect(model).toBeInViewport();
    await page.screenshot({ path: info.outputPath('3d-battle.png') });
    await expect
      .poll(() =>
        page.evaluate(
          () => (window.__nq.scene.getScene('Battle') as Battle).enemySprite.anims.currentAnim?.key,
        ),
      )
      .toBe(manifest[0]!.key + '.idle');

    const integration = await page.evaluate(async () => {
      const battle = window.__nq.scene.getScene('Battle') as Battle;
      const animations: string[] = [];
      battle.enemySprite.on('animationstart', (entry: Phaser.Animations.Animation) =>
        animations.push(entry.key),
      );
      await battle.animate({
        t: 'act',
        actionId: 'turn:1:action:0',
        side: 'enemy',
        actorId: battle.state.enemy.id,
        targetIds: [battle.state.ally.hero.id],
        command: 'attack',
      });
      return animations;
    });
    expect(integration).toContain(`${manifest[0]!.key}.attack`);
    // 移動演出のPromiseとは別に完了するスプライトの復帰を待つ。
    await expect
      .poll(() =>
        page.evaluate(
          () => (window.__nq.scene.getScene('Battle') as Battle).enemySprite.anims.currentAnim?.key,
        ),
      )
      .toBe(`${manifest[0]!.key}.idle`);
    const knockout = await page.evaluate(async () => {
      const battle = window.__nq.scene.getScene('Battle') as Battle;
      await battle.animate({
        t: 'ko',
        actionId: 'turn:1:action:1',
        side: 'enemy',
        targetId: battle.state.enemy.id,
      });
      return {
        playing: battle.enemySprite.anims.isPlaying,
        alpha: battle.enemySprite.alpha,
      };
    });
    expect(knockout.playing).toBe(false);
    expect(knockout.alpha).toBe(0);
    expect(browserErrors).toEqual([]);
  });
}
