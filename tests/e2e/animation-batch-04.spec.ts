import { test } from '@playwright/test';
import { battleViewports, verifyMonsterBattle } from './monsterBattle3d';

const firstSlice = ['aichi-denkikun', 'aichi-lastboss-oda-nobunaga', 'aichi-tebasakky'] as const;

for (const id of firstSlice) {
  test(`${id} の3Dモデルが待機中に呼吸する`, async ({ page }) => {
    test.setTimeout(210_000);
    await verifyMonsterBattle(page, id, { idleOnly: true, maxSize: 192 });
  });
}

for (const viewport of battleViewports) {
  test(`batch-04 攻撃・わざ・復帰・KO ${viewport.width}`, async ({ page }, info) => {
    test.setTimeout(240_000);
    await page.setViewportSize(viewport);
    await verifyMonsterBattle(page, 'aichi-denkikun', {
      seed: 'batch-04-animation-78',
      skillScreenshot: info.outputPath('attack-recovered.png'),
    });
  });
}
