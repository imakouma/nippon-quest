import type { Area } from '../../core/content/schemas';
import { allRegionBossesDefeated, areaBossFlag } from '../../core/progression/route';
import type { GameState } from '../../core/state/schema';
import type { MapKind } from './geography';

interface TransitionLockInput {
  explicitLock: unknown;
  mapKind: MapKind;
  targetMap: string;
  areaId: string;
  hasRegionBosses: boolean;
}

/**
 * Tiled 側の指定を優先しつつ、旧マップの県ダンジョンにも地域進行ロックを補う。
 * 手作りマップを再生成せず、新旧どちらのマップでも同じ進行にするための互換処理。
 */
export function transitionLock(input: TransitionLockInput): string | null {
  if (typeof input.explicitLock === 'string' && input.explicitLock) return input.explicitLock;
  if (input.mapKind === 'field' && input.hasRegionBosses && input.targetMap === `${input.areaId}-dungeon`)
    return 'regionBosses';
  return null;
}

/** 入口のロック理由と現在の進行から、いま通れるかを一か所で判定する。 */
export function isTransitionLocked(
  reason: string | undefined,
  area: Area | undefined,
  progress: GameState['progress'] | undefined,
  revealAll: boolean,
): boolean {
  if (!reason || !area) return false;
  if (reason === 'areaSign') return !progress?.eventsDone.includes(areaBossFlag(area.id));
  if (reason !== 'regionBosses' || revealAll) return false;
  if (
    area.id === 'aomori' &&
    progress?.counters['story.aomori.izumiko'] === 1 &&
    !progress.eventsDone.includes('story.aomori.87')
  )
    return true;
  const required = area.regions.filter((region) => region.boss).map((region) => region.id);
  return !allRegionBossesDefeated(progress, area.id, required);
}

/* 地域の最後の主を倒して入口が開いた瞬間だけ通知する。 */
export function syncTransitionLocks(
  reasons: ReadonlyMap<number, string>,
  closed: Set<number>,
  locked: (tile: number) => boolean,
): boolean {
  let regionDungeonOpened = false;
  for (const [tile, reason] of reasons) {
    const wasLocked = closed.has(tile);
    const isLocked = locked(tile);
    if (isLocked) closed.add(tile);
    else closed.delete(tile);
    if (reason === 'regionBosses' && wasLocked && !isLocked) regionDungeonOpened = true;
  }
  return regionDungeonOpened;
}
