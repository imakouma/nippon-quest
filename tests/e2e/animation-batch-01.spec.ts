import { test } from '@playwright/test';
import { battleViewports, verifyMonsterBattle } from './monsterBattle3d';

// 全101シートの登録・寸法・重複はユニットテストで検証し、実ブラウザでは
// 通常敵・県ラスボス・全国制作波の代表で共通の戦闘アニメーション経路を確認する。
const monsters = [
  'aomori-bunakko',
  'aomori-lastboss-tsugaru-tamenobu',
  'yamanashi-lastboss-takeda-shingen',
] as const;

for (const viewport of battleViewports) {
  for (const monsterId of monsters) {
    test(`${monsterId} は待機・通常攻撃・わざ・KOを再生する ${viewport.width}`, async ({ page }, info) => {
      test.setTimeout(120_000);
      await page.setViewportSize(viewport);
      await verifyMonsterBattle(page, monsterId, {
        seed: 'ringoron-animation-78',
        idleScreenshot: info.outputPath(`${monsterId}-idle.png`),
      });
    });
  }
}
