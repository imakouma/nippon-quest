import { test } from '@playwright/test';
import { battleViewports, verifyMonsterBattle } from './monsterBattle3d';

// 全57シートの登録・寸法・重複はユニットテストで検証し、実ブラウザでは
// 県ボスと地方ボスの代表で共通の戦闘アニメーション経路を確認する。
const ids = [
  'aichi-boss-kinshachi-ou',
  'hokuriku-islandboss-kagamiutsushi',
  'kyushu-okinawa-islandboss-chishikigui',
] as const;

for (const id of ids) {
  for (const viewport of battleViewports) {
    test(`${id} の待機・通常攻撃・わざ・KOが3Dで再生される ${viewport.width}`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize(viewport);
      await verifyMonsterBattle(page, id, { seed: 'animation-batch-03-normal-attack' });
    });
  }
}
