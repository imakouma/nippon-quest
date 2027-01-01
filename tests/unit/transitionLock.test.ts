import { describe, expect, it } from 'vitest';
import { createNewGame } from '../../src/core/state/newGame';
import {
  isTransitionLocked,
  syncTransitionLocks,
  transitionLock,
} from '../../src/scenes/overworld/transitionLock';
import { content } from './helpers';

describe('県ダンジョン入口のロック', () => {
  it('マップに明示されたロックを優先する', () => {
    expect(
      transitionLock({
        explicitLock: 'areaSign',
        mapKind: 'field',
        targetMap: 'aomori-dungeon',
        areaId: 'aomori',
        hasRegionBosses: true,
      }),
    ).toBe('areaSign');
  });

  it('旧形式のフィールドでも地域ボスがいる県のダンジョンをロックする', () => {
    expect(
      transitionLock({
        explicitLock: undefined,
        mapKind: 'field',
        targetMap: 'aomori-dungeon',
        areaId: 'aomori',
        hasRegionBosses: true,
      }),
    ).toBe('regionBosses');
  });

  it('地域ボスのない県や別種の入口には補完しない', () => {
    const base = {
      explicitLock: undefined,
      mapKind: 'field' as const,
      targetMap: 'aomori-town',
      areaId: 'aomori',
      hasRegionBosses: true,
    };
    expect(transitionLock(base)).toBeNull();
    expect(transitionLock({ ...base, targetMap: 'aomori-dungeon', hasRegionBosses: false })).toBeNull();
    expect(transitionLock({ ...base, mapKind: 'dungeon', targetMap: 'aomori-dungeon' })).toBeNull();
  });

  it('地域進行・県ボス進行・開発者モードに応じてロック状態を返す', async () => {
    const area = (await content()).areas.get('aomori')!;
    const game = createNewGame({ name: 'ハル', grade: 3 }, 1_000);
    expect(isTransitionLocked('regionBosses', area, game.progress, false)).toBe(true);
    expect(isTransitionLocked('regionBosses', area, game.progress, true)).toBe(false);
    expect(isTransitionLocked('areaSign', area, game.progress, false)).toBe(true);
    game.progress.eventsDone.push(`boss.${area.id}`);
    expect(isTransitionLocked('areaSign', area, game.progress, false)).toBe(false);
  });

  it('開通は地域ダンジョンの解禁時だけ通知し、再施錠も記録する', () => {
    const reasons = new Map([
      [1, 'regionBosses'],
      [2, 'areaSign'],
    ]);
    const closed = new Set([1, 2]);
    expect(syncTransitionLocks(reasons, closed, (tile) => tile === 1)).toBe(false);
    expect(closed).toEqual(new Set([1]));
    expect(syncTransitionLocks(reasons, closed, () => false)).toBe(true);
    expect(closed.size).toBe(0);
    expect(syncTransitionLocks(reasons, closed, () => false)).toBe(false);
    expect(syncTransitionLocks(reasons, closed, () => true)).toBe(false);
    expect(closed).toEqual(new Set([1, 2]));
  });
});
