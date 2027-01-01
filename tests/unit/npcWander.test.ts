import { describe, expect, it, vi } from 'vitest';
import {
  advanceWanderingNpcs,
  npcCanWander,
  npcWanderCandidates,
  npcWanderTile,
  type WanderingNpc,
} from '../../src/scenes/overworld/npcWander';

describe('町の人の歩行候補', () => {
  it('上下左右の隣のマスを候補にする', () => {
    expect(npcWanderCandidates([5, 5], [5, 5])).toEqual([
      { x: 5, y: 6, dir: 'down' },
      { x: 4, y: 5, dir: 'left' },
      { x: 6, y: 5, dir: 'right' },
      { x: 5, y: 4, dir: 'up' },
    ]);
  });

  it('初期位置から2マスより遠くへは進まない', () => {
    expect(npcWanderCandidates([5, 5], [7, 5])).not.toContainEqual({ x: 8, y: 5, dir: 'right' });
  });

  it('見た目が半分を越えるまでは元のマス、それから移動先をふさぐ', () => {
    expect(npcWanderTile(10, 11, 0)).toBe(10);
    expect(npcWanderTile(10, 11, 0.49)).toBe(10);
    expect(npcWanderTile(10, 11, 0.5)).toBe(11);
    expect(npcWanderTile(10, 11, 1)).toBe(11);
  });

  const roads = [5, 15, 164, 165, 302, 303, 304];
  it.each(roads)('道 %i と既存・新規の予約先を一度の照会で避ける', (road) => {
    let reads = 0;
    const makeNpc = (x: number, moving = false, initialTarget?: number): WanderingNpc => {
      let targetTile = initialTarget;
      return {
        role: 'talk',
        wanders: true,
        moving,
        nextMoveAt: 0,
        home: [x, 1],
        sprite: { x, y: 1, setFrame: vi.fn() },
        get targetTile() {
          reads += 1;
          return targetTile;
        },
        set targetTile(value) {
          targetTile = value;
        },
      } as unknown as WanderingNpc;
    };
    const first = makeNpc(1);
    const second = makeNpc(3);
    const npcs = new Map([
      [11, first],
      [13, second],
      [14, makeNpc(4, true, 23)],
    ]);
    const add = vi.fn();

    advanceWanderingNpcs({
      time: 1,
      npcs,
      blocked: new Set(),
      player: [0, 0],
      tileSize: 1,
      stepMs: 100,
      inside: () => true,
      indexOf: (x, y) => y * 10 + x,
      isBlocked: (x, y) => !(x === 2 && y === 1) && !((x === 1 || x === 3) && y === 2),
      terrainAt: (x, y) => (x === 1 && y === 2 ? road : 1),
      isTransition: () => false,
      randomInt: (min) => min,
      frame: () => 0,
      tweens: { add } as unknown as Parameters<typeof advanceWanderingNpcs>[0]['tweens'],
      now: () => 1,
    });

    expect(reads).toBe(3);
    expect(add).toHaveBeenCalledOnce();
    expect(first.targetTile).toBe(12);
    expect(second.targetTile).toBeUndefined();
  });

  it('一般の町人だけが歩き、定位置指定や別の役割は歩かない', () => {
    expect(npcCanWander({ role: 'talk', wanders: true })).toBe(true);
    expect(npcCanWander({ role: 'talk', wanders: false })).toBe(false);
    expect(npcCanWander({ role: 'shop', wanders: true })).toBe(false);
  });
});
