import type Phaser from 'phaser';
import type { ContentIndex } from '../../core/content/loader';
import type { Area, Monster } from '../../core/content/schemas';
import { regionBossDefeated } from '../../core/progression/route';
import type { Rng } from '../../core/rng';
import type { GameState } from '../../core/state/schema';
import type { RegionBoss } from './sceneTypes';
import { ENEMY_BILLBOARD_DATA_KEY } from '../../rendering/overworld/terrainMeshGeometry';
import { monsterBodyOrigin, monsterImageScale } from '../../rendering/monsterImageScale';
import { createMonsterSprite } from '../battle/monsterAnimation';
import { monsterFrameVisibleBounds } from '../battle/monsterStage';
import { aomoriRescueAt } from './aomoriRescueRoute';

/** 撃破・開発者表示を考慮し、通常プレイで戦えるぬしだけを占有マスに登録する。 */
export function placeRegionBoss(
  scene: Phaser.Scene,
  content: ContentIndex | undefined,
  game: GameState | undefined,
  area: Area | undefined,
  regionId: string,
  placement: {
    x: number;
    y: number;
    tile: number;
    bosses: Map<number, RegionBoss>;
    blocked: Set<number>;
    revealAll: boolean;
  },
): void {
  const region = area?.regions.find((r) => r.id === regionId);
  if (!area || !region?.boss) return;
  const { x, y, tile, bosses, blocked, revealAll } = placement;
  if (!revealAll && regionBossDefeated(game?.progress, area.id, regionId)) return;
  const enemy = aomoriRescueAt(game, area.id, regionId)?.enemy ?? region.boss.monsterId;
  const def = content?.monsters.get(enemy);
  if (!def) return;
  const marker = { parts: [createMonsterBody(scene, x, y, def)] };
  if (revealAll) {
    for (const part of marker.parts) part.setName(`region-boss:${regionId}`);
  } else {
    blocked.add(tile);
    bosses.set(tile, { regionId, region, boss: { tile, def, ...marker } });
  }
}

/** 汎用のボスをオーラ付きのマークで表示する。 */
export function createBossMarker(scene: Phaser.Scene, x: number, y: number, rng: Rng, monsterId: string) {
  const aura = scene.add.image(x, y + 5, 'fld.boss.aura').setDepth(2);
  scene.tweens.add({
    targets: aura,
    alpha: 0.35,
    yoyo: true,
    repeat: -1,
    duration: 500,
    ease: 'Stepped',
    easeParams: [2],
  });
  const glow = scene.add
    .image(x, y - 1, 'fld.boss.glow')
    .setAlpha(0.45)
    .setDepth(y - 2);
  scene.tweens.add({
    targets: glow,
    alpha: 0.2,
    yoyo: true,
    repeat: -1,
    duration: 450,
    ease: 'Stepped',
    easeParams: [3],
  });
  const halo = scene.add.image(x, y - 1, 'fld.boss.halo').setDepth(y - 1);
  const mark = scene.add
    .image(x, y - 1, 'fld.boss.q')
    .setDepth(y)
    .setData(ENEMY_BILLBOARD_DATA_KEY, true)
    .setData('fieldBossId', monsterId);
  scene.tweens.add({
    targets: [halo, glow],
    y: y - 3,
    yoyo: true,
    repeat: -1,
    duration: 500,
    ease: 'Stepped',
    easeParams: [2],
  });
  scene.tweens.add({
    targets: halo,
    alpha: 0.4,
    yoyo: true,
    repeat: -1,
    duration: 350,
    ease: 'Stepped',
    easeParams: [2],
  });
  // 光のつぶが、ときどき足もとから立ちのぼって消える
  const sparks = scene.time.addEvent({
    delay: 260,
    loop: true,
    callback: () => {
      const s = scene.add.image(x + rng.int(-9, 9), y + rng.int(-2, 5), 'fld.boss.spark').setDepth(y + 1);
      scene.tweens.add({
        targets: s,
        y: s.y - 16,
        alpha: 0,
        duration: 700,
        ease: 'Stepped',
        easeParams: [7],
        onComplete: () => s.destroy(),
      });
    },
  });
  return { parts: [aura, glow, halo, mark], sparks };
}

function createMonsterBody(scene: Phaser.Scene, x: number, y: number, monster: Monster) {
  const sprite = createMonsterSprite(scene, monster.id, x, y - 1);
  const bounds = monsterFrameVisibleBounds(
    scene.textures,
    sprite.texture.key,
    sprite.frame.name,
    sprite.width,
    sprite.height,
  );
  const origin = monsterBodyOrigin(bounds, sprite.width, sprite.height);
  sprite.setOrigin(origin.x, origin.y).setScale(monsterImageScale(bounds.width, bounds.height, 24, 1));
  sprite.setDepth(y).setData(ENEMY_BILLBOARD_DATA_KEY, true).setData('fieldBossId', monster.id);
  return sprite;
}
