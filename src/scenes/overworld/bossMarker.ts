import type Phaser from 'phaser';
import type { ContentIndex } from '../../core/content/loader';
import type { Area } from '../../core/content/schemas';
import { regionBossDefeated } from '../../core/progression/route';
import type { GameState } from '../../core/state/schema';
import type { RegionBoss } from './sceneTypes';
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
  const marker = createBossMarker(scene, x, y, def.id);
  if (revealAll) {
    for (const part of marker.parts) part.setName(`region-boss:${regionId}`);
  } else {
    blocked.add(tile);
    bosses.set(tile, { regionId, region, boss: { tile, def, ...marker } });
  }
}

/** 3Dの主に位置とモデルIDを渡す。 */
export function createBossMarker(scene: Phaser.Scene, x: number, y: number, monsterId: string) {
  const mark = scene.add.image(x, y - 1, 'fld.boss.q').setData('fieldBossId', monsterId);
  return { parts: [mark] };
}
