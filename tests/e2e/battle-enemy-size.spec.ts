import { expect, test } from '@playwright/test';
import type Phaser from 'phaser';
import type { PixelBounds } from '../../src/rendering/monsterImageScale';

type Battle = Phaser.Scene & {
  enemySprite: Phaser.GameObjects.Image;
  layout: { enemy: { y: number; minBodyTop: number } };
};

const cases = [
  { id: 'kanagawa-pichirasu', heightCm: 10, target: 60 },
  { id: 'yamanashi-suzurin', heightCm: 32, target: 60 },
  { id: 'yamanashi-suzuri-tatsujin', heightCm: 120, target: 96 * 1.2 ** 0.55 },
  { id: 'yamanashi-boss-suisho-ryu', heightCm: 350, target: 96 * 3.5 ** 0.55 },
  { id: 'toyama-boss-tateyama-ou', heightCm: 580, target: 250 },
] as const;

for (const viewport of [
  { width: 960, height: 540 },
  { width: 640, height: 360 },
]) {
  test(`設定身長を視認可能な敵サイズへ圧縮する ${viewport.width}x${viewport.height}`, async ({
    page,
  }, testInfo) => {
    test.setTimeout(240_000);
    await page.setViewportSize(viewport);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));

    const observed: { id: string; heightCm: number; bodyHeight: number }[] = [];
    for (const expected of cases) {
      await page.goto(`/?debug=battle&enemy=${expected.id}&lv=5`);
      await page.waitForFunction(() => window.__nq?.scene.isActive('Battle'), undefined, {
        timeout: 60_000,
      });
      const body = await page.evaluate(() => {
        const battle = window.__nq.scene.getScene('Battle') as Battle;
        const sprite = battle.enemySprite;
        const bounds = sprite.getData('visibleBodyBounds') as PixelBounds;
        const targetBodyHeight = sprite.getData('targetBodyHeight') as number;
        const bodyHeightCm = sprite.getData('bodyHeightCm') as number;
        const frameHeight = sprite.height;
        const visibleTop = sprite.y + (bounds.y - sprite.originY * frameHeight) * sprite.scaleY;
        const visibleFoot =
          sprite.y + (bounds.y + bounds.height - sprite.originY * frameHeight) * sprite.scaleY;
        const canvas = window.__nq.canvas;
        const screenScale = canvas.getBoundingClientRect().width / canvas.width;
        return {
          bodyHeightCm,
          targetBodyHeight,
          renderedBodyHeight: bounds.height * sprite.scaleY,
          screenBodyHeight: bounds.height * sprite.scaleY * screenScale,
          visibleTop,
          visibleFoot,
          groundY: sprite.y,
          baseGroundY: battle.layout.enemy.y,
          minBodyTop: battle.layout.enemy.minBodyTop,
        };
      });

      expect(body.bodyHeightCm).toBe(expected.heightCm);
      expect(body.targetBodyHeight).toBeCloseTo(expected.target, 1);
      expect(body.renderedBodyHeight).toBeCloseTo(body.targetBodyHeight, 3);
      expect(body.screenBodyHeight).toBeGreaterThanOrEqual(viewport.width === 640 ? 40 : 60);
      expect(body.visibleFoot).toBeCloseTo(body.groundY, 3);
      expect(body.groundY).toBeCloseTo(
        Math.max(body.baseGroundY, body.minBodyTop + body.targetBodyHeight),
        3,
      );
      expect(body.visibleTop).toBeGreaterThanOrEqual(body.minBodyTop - 0.001);
      observed.push({ id: expected.id, heightCm: body.bodyHeightCm, bodyHeight: body.renderedBodyHeight });
    }

    for (let index = 1; index < observed.length; index += 1) {
      expect(observed[index]!.bodyHeight).toBeGreaterThanOrEqual(observed[index - 1]!.bodyHeight - 0.001);
    }
    expect(observed.find(({ id }) => id === 'yamanashi-suzuri-tatsujin')!.bodyHeight).toBeGreaterThan(
      observed.find(({ id }) => id === 'yamanashi-suzurin')!.bodyHeight * 1.7,
    );
    expect(errors).toEqual([]);
    await page.screenshot({ path: testInfo.outputPath('largest-enemy.png') });
  });
}

test('ボスの形態を続けて再生しても属性は演出の順に変わる', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/?debug=battle&enemy=tohoku-boss-rokufuyu&lv=5');
  await page.waitForFunction(() => window.__nq?.scene.isActive('Battle'));
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 30_000 });
  await page.locator('.nq-box').click();
  await expect(page.locator('[data-cmd="skill"]')).toBeVisible();
  const phases = await page.evaluate(async () => {
    const battle = window.__nq.scene.getScene('Battle') as Battle & {
      animator: {
        play(event: { t: 'bossPhase'; phaseIndex: number; element: 'hino' | 'none' }): Promise<void>;
      };
      hud: { get(): { enemy: { element: string } } };
    };
    const seen = [];
    for (const [phaseIndex, element] of (['hino', 'none'] as const).entries()) {
      await battle.animator.play({ t: 'bossPhase', phaseIndex, element });
      seen.push({ texture: battle.enemySprite.texture.key, element: battle.hud.get().enemy.element });
    }
    return seen;
  });
  expect(phases).toEqual([
    { texture: 'mon.tohoku-boss-rokufuyu.p0', element: 'hino' },
    { texture: 'mon.tohoku-boss-rokufuyu.p1', element: 'none' },
  ]);
});
