import type Phaser from 'phaser';
import type { ContentIndex } from '../../core/content/loader';
import type { Monster } from '../../core/content/schemas';
import { regionBossDefeated } from '../../core/progression/route';
import type { Rng } from '../../core/rng';
import type { GameState } from '../../core/state/schema';
import { MONSTER_SIZE } from '../../rendering/battle/pixelArt';
import { monsterBodyOrigin, monsterImageScale } from '../../rendering/monsterImageScale';
import { createMonsterSprite } from '../battle/monsterAnimation';
import { ensureMonsterTexture, monsterFrameVisibleBounds } from '../battle/monsterStage';
import { preloadMonsterVisual } from '../battle/preloadMonsterImages';

export function preloadRegionBossVisuals(
  scene: Phaser.Scene,
  content: ContentIndex | undefined,
  areaId: string,
  game: GameState | undefined,
): void {
  for (const region of content?.areas.get(areaId)?.regions ?? []) {
    if (region.boss && !regionBossDefeated(game?.progress, areaId, region.id))
      preloadMonsterVisual(scene, content, region.boss.monsterId);
  }
}

/** フィールドのボスを示すリング、マーク、火花を生成する。 */
export function createBossMarker(scene: Phaser.Scene, x: number, y: number, rng: Rng, monster?: Monster) {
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
  const mark = monster
    ? createMonsterSprite(
        scene,
        monster.id,
        x,
        y - 1,
        ensureMonsterTexture(scene.textures, monster, monster.element, MONSTER_SIZE.boss, true),
      )
    : scene.add.image(x, y - 1, 'fld.boss.q');
  if (monster) {
    const bounds = monsterFrameVisibleBounds(
      scene.textures,
      mark.texture.key,
      mark.frame.name,
      mark.width,
      mark.height,
    );
    const origin = monsterBodyOrigin(bounds, mark.width, mark.height);
    mark.setOrigin(origin.x, origin.y).setScale(monsterImageScale(bounds.width, bounds.height, 24, 1));
  }
  mark.setDepth(y);
  scene.tweens.add({
    targets: [mark, halo, glow],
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
