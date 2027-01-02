import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { battleModel } from '../../src/rendering/orchardBattle/battleModel';
import { battleViewports, verifyMonsterBattle } from './monsterBattle3d';

const manifest = JSON.parse(readFileSync('assets/sprites/animations/batch-06/manifest.json', 'utf8')) as {
  id: string;
  key: string;
}[];

for (const viewport of battleViewports) {
  test(`batch-06全53体の3D形状と代表戦の待機・攻撃・復帰・KO ${viewport.width}`, async ({ page }, info) => {
    test.setTimeout(4 * 60_000);
    await page.setViewportSize(viewport);
    expect(manifest).toHaveLength(53);
    for (const { id } of manifest) {
      const mesh = battleModel(id);
      expect(mesh, id).toBeDefined();
      const depth = mesh!.vertices.filter((_, i) => i % 9 === 2);
      expect(Math.max(...depth) - Math.min(...depth), id).toBeGreaterThan(0.3);
      expect(mesh!.indices.length, id).toBeGreaterThan(0);
    }

    await verifyMonsterBattle(page, manifest[0]!.id, {
      skill: false,
      commandScreenshot: info.outputPath('3d-battle.png'),
    });
  });
}
