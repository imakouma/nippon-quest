import { expect, test } from '@playwright/test';
import { battleViewports, verifyMonsterBattle } from './monsterBattle3d';

for (const viewport of battleViewports) {
  test(`リンゴロンの待機と実際の攻撃が3Dで再生される ${viewport.width}`, async ({ page }, info) => {
    test.setTimeout(120_000);
    await page.setViewportSize(viewport);
    await verifyMonsterBattle(page, 'aomori-ringoron', {
      maxSize: 96,
      seed: 'ringoron-animation-78',
      skill: 'first',
      idleScreenshot: info.outputPath('idle.png'),
      normalScreenshot: info.outputPath('after-attack.png'),
    });
  });
}

test('旧画像を一度も要求せずリンゴロンの3D戦闘を開始する', async ({ page }) => {
  const legacy: string[] = [];
  page.on('request', (req) => {
    if (req.url().includes('/assets/sprites/')) legacy.push(req.url());
  });
  await page.goto('/?debug=battle&enemy=aomori-ringoron&lv=1');
  await expect(page.locator('.nq-box-next')).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('.nq-orchard-field[data-enemy="aomori-ringoron"] canvas')).toBeVisible();
  await page.locator('.nq-box').click();
  await expect(page.locator('.nq-cmd[data-cmd="skill"]')).toBeVisible();
  expect(legacy).toEqual([]);
});
