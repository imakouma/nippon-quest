import { expect, test } from '@playwright/test';
import type Phaser from 'phaser';
import type { PixelBounds } from '../../src/rendering/monsterImageScale';

type Battle = Phaser.Scene & {
  enemySprite: Phaser.GameObjects.Image;
};

for (const id of ['iwate-kagurabi', 'iwate-izumiko', 'iwate-kodamaru']) {
  test(`${id}: 戦闘に3Dモデルを表示し、設定身長の大きさを保つ`, async ({ page }, testInfo) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    const loaded: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('request', (req) => {
      if (req.url().includes('/assets/sprites/')) loaded.push(req.url());
    });
    await page.goto(`/?debug=battle&enemy=${id}&lv=1`);
    await expect(page.locator('.nq-box-text')).toBeVisible({ timeout: 60_000 });
    const image = await page.evaluate(() => {
      const game = (window as unknown as { __nq: Phaser.Game }).__nq;
      const battle = game.scene.getScene('Battle') as Battle;
      const sprite = battle.enemySprite;
      const bounds = sprite.getData('visibleBodyBounds') as PixelBounds;
      return {
        width: sprite.displayWidth,
        height: sprite.displayHeight,
        bodyHeight: bounds.height * sprite.scaleY,
        targetBodyHeight: sprite.getData('targetBodyHeight') as number,
      };
    });
    await expect(page.locator(`.nq-orchard-field[data-enemy="${id}"] canvas`)).toBeVisible();
    expect(loaded).toEqual([]);
    expect(image.bodyHeight).toBeGreaterThanOrEqual(image.targetBodyHeight * 0.949);
    expect(image.bodyHeight).toBeLessThanOrEqual(image.targetBodyHeight * 1.001);
    expect(image.targetBodyHeight).toBeGreaterThanOrEqual(60);
    expect(Math.max(image.width, image.height)).toBeLessThanOrEqual(96.01);
    // 待機の呼吸アニメーションでも元の論理倍率へ戻って巨大化しない。
    await page.waitForTimeout(1100);
    const idleBodyHeight = await page.evaluate(() => {
      const game = (window as unknown as { __nq: Phaser.Game }).__nq;
      const battle = game.scene.getScene('Battle') as Battle;
      const sprite = battle.enemySprite;
      const bounds = sprite.getData('visibleBodyBounds') as PixelBounds;
      return bounds.height * sprite.scaleY;
    });
    expect(idleBodyHeight).toBeGreaterThanOrEqual(image.targetBodyHeight * 0.949);
    expect(idleBodyHeight).toBeLessThanOrEqual(image.targetBodyHeight * 1.001);
    await page.screenshot({ path: testInfo.outputPath(`${id}-desktop.png`) });
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(page.locator('.nq-box-text')).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath(`${id}-mobile.png`) });
    expect(errors).toEqual([]);
  });
}
