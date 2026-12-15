import { expect, test } from '@playwright/test';
import { STAGE_H, STAGE_W } from '../../src/ui/overlay';
import ja from '../../content/i18n/ja.json' with { type: 'json' };

test.skip(process.env.E2E_USE_DEV_SERVER !== '1', '開発サーバー専用の試作画面');

// On macOS use Chromium's GPU-backed headless mode for this WebGL scene.
if (process.platform === 'darwin') {
  test.use({ launchOptions: { channel: 'chromium', args: ['--enable-gpu', '--use-angle=metal'] } });
}

test('りんご園も本編と同じ比率で中央に収まり、縦持ちでは回転を案内する', async ({ page }) => {
  await page.goto('/orchard-battle.html');
  const field = page.locator('#field');
  const hud = page.locator('#hud');
  const notice = page.getByRole('status').filter({ hasText: ja.ui.turnScreen });
  for (const [width, height] of [
    [844, 390],
    [960, 540],
    [740, 660],
    [568, 320],
  ] as const) {
    await page.setViewportSize({ width, height });
    const scale = Math.min(width / STAGE_W, height / STAGE_H);
    await expect(field).toBeVisible();
    await expect(hud.getByRole('button', { name: ja.cmd.skill, exact: true })).toBeVisible();
    const rect = (await field.boundingBox())!;
    expect(rect.width).toBeCloseTo(STAGE_W * scale, 0);
    expect(rect.height).toBeCloseTo(STAGE_H * scale, 0);
    expect(rect.x * 2 + rect.width).toBeCloseTo(width, 0);
    expect(rect.y * 2 + rect.height).toBeCloseTo(height, 0);
    expect(await hud.boundingBox()).toEqual(rect);
    await expect(notice).toBeHidden();
    await page.setViewportSize({ width: height, height: width });
    await expect(notice).toBeVisible();
    await expect(field).toBeHidden();
  }
});
