import { test } from '@playwright/test';
import { battleViewports, verifyMonsterBattle } from './monsterBattle3d';

const monsters = ['aichi-denkou-giku', 'aichi-midboss-tokoname-neko', 'akita-akitainu'] as const;

for (const viewport of battleViewports) {
  for (const monsterId of monsters) {
    test(`${monsterId} animates idle, attacks, recovers, and stops on KO at ${viewport.width}`, async ({
      page,
    }) => {
      test.setTimeout(120_000);
      await page.setViewportSize(viewport);
      await verifyMonsterBattle(page, monsterId, { maxSize: 160, skill: 'sk-tashizan-giri' });
    });
  }
}
