import type Phaser from 'phaser';
import type { ContentIndex } from '../../core/content/loader';
import type { Area, Monster } from '../../core/content/schemas';
import { regionBossDefeated } from '../../core/progression/route';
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

/** 3Dの主に位置とモデルIDを渡す。 */
export function createBossMarker(scene: Phaser.Scene, x: number, y: number, monsterId: string) {
  const mark = scene.add
    .image(x, y - 1, 'fld.boss.q')
    .setDepth(y)
    .setData(ENEMY_BILLBOARD_DATA_KEY, true)
    .setData('fieldBossId', monsterId);
  return { parts: [mark] };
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
