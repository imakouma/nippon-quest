import type Phaser from 'phaser';
import { ENEMY_BILLBOARD_DATA_KEY } from '../../rendering/overworld/terrainMeshGeometry';
import { monsterBodyOrigin, monsterImageScale } from '../../rendering/monsterImageScale';
import { createMonsterSprite } from '../battle/monsterAnimation';
import { monsterFrameVisibleBounds } from '../battle/monsterStage';

/** 3Dの主に位置とモデルIDを渡す。 */
export function createBossMarker(
  scene: Phaser.Scene,
  x: number,
  y: number,
  monsterId: string,
  showMonster = false,
) {
  if (showMonster) {
    const sprite = createMonsterSprite(scene, monsterId, x, y - 1);
    const bounds = monsterFrameVisibleBounds(
      scene.textures,
      sprite.texture.key,
      sprite.frame.name,
      sprite.width,
      sprite.height,
    );
    const origin = monsterBodyOrigin(bounds, sprite.width, sprite.height);
    sprite.setOrigin(origin.x, origin.y).setScale(monsterImageScale(bounds.width, bounds.height, 24, 1));
    sprite.setDepth(y).setData(ENEMY_BILLBOARD_DATA_KEY, true);
    sprite.setData('fieldBossId', monsterId);
    return { parts: [sprite] };
  }

  const mark = scene.add
    .image(x, y - 1, 'fld.boss.q')
    .setDepth(y)
    .setData(ENEMY_BILLBOARD_DATA_KEY, true)
    .setData('fieldBossId', monsterId);
  return { parts: [mark] };
}
