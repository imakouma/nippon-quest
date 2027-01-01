import { test } from '@playwright/test';
import { battleViewports, verifyMonsterBattle } from './monsterBattle3d';

const monsters = ['aichi-arimatsu-zome', 'aichi-hatchon', 'aichi-miso-yagura'] as const;

for (const monsterId of monsters) {
  for (const viewport of battleViewports) {
    test(`${monsterId} の待機・通常攻撃・わざ・KOを再生する ${viewport.name}`, async ({ page }, info) => {
      test.setTimeout(300_000);
      await page.setViewportSize(viewport);
      await verifyMonsterBattle(page, monsterId, {
        seed: 'animation-batch-02-78',
        skill: 'last',
        idleScreenshot:
          monsterId === 'aichi-arimatsu-zome' ? info.outputPath(`idle-${viewport.name}.png`) : undefined,
      });
    });
  }
}
