import { describe, expect, it } from 'vitest';
import { movementDecision } from '../../src/scenes/overworld/movementDecision';

const decide = (patch: Partial<Parameters<typeof movementDecision<string, string, string>>[0]> = {}) =>
  movementDecision({
    from: [1, 1],
    delta: [1, 0],
    inside: () => true,
    indexOf: (x, y) => y * 10 + x,
    midBossTile: null,
    regionBossAt: () => undefined,
    gateAt: () => undefined,
    gateOpen: () => true,
    interPrefectureAt: () => undefined,
    interPrefectureOpen: () => true,
    areaBossTile: null,
    lastBossTile: null,
    blocked: () => false,
    canTraverse: () => true,
    ...patch,
  });

describe('フィールド移動の優先順', () => {
  it('斜め移動は両隣と着地点が歩けるときだけ認める', () => {
    const delta: [number, number] = [1, 1];
    expect(decide({ delta })).toEqual({ kind: 'move', x: 2, y: 2 });
    for (const tile of [12, 21, 22]) {
      expect(decide({ delta, requiresCardinal: (index) => index === tile }).kind).toBe('blocked');
      expect(decide({ delta, regionBossAt: (index) => (index === tile ? 'boss' : undefined) }).kind).toBe(
        'blocked',
      );
      expect(
        decide({ delta, interPrefectureAt: (index) => (index === tile ? 'link' : undefined) }).kind,
      ).toBe('blocked');
      expect(decide({ delta, gateAt: (index) => (index === tile ? 'gate' : undefined) }).kind).toBe(
        'blocked',
      );
    }
  });

  it('片側だけが壁なら、すり抜けず空いている軸に沿って進む', () => {
    const slide = (...tiles: number[]) =>
      decide({ delta: [1, 1], blocked: (x, y) => tiles.includes(y * 10 + x) });
    expect(slide(12)).toEqual({ kind: 'move', x: 1, y: 2 });
    expect(slide(21)).toEqual({ kind: 'move', x: 2, y: 1 });
    expect(slide(12, 21)).toEqual({ kind: 'blocked' });
    expect(slide(22)).toEqual({ kind: 'blocked' });
    expect(decide({ delta: [1, 1], blocked: (x) => x === 2, requiresCardinal: (i) => i === 21 })).toEqual({
      kind: 'blocked',
    });
  });

  it('斜めで段差を越えないよう対角線と両側の4辺を検査する', () => {
    for (const edge of ['11-12', '11-21', '12-22', '21-22', '11-22']) {
      expect(
        decide({
          delta: [1, 1],
          canTraverse: (x1, y1, x2, y2) => `${y1 * 10 + x1}-${y2 * 10 + x2}` !== edge,
        }).kind,
        edge,
      ).toBe('blocked');
    }
  });

  it('境界・ボス・閉じた関所・衝突を歩行より優先する', () => {
    expect(decide({ inside: () => false }).kind).toBe('stand');
    expect(decide({ midBossTile: 12 }).kind).toBe('midboss');
    expect(decide({ regionBossAt: () => 'region' })).toEqual({ kind: 'regionBoss', boss: 'region' });
    expect(decide({ gateAt: () => 'gate', gateOpen: () => false })).toEqual({
      kind: 'lockedGate',
      gate: 'gate',
    });
    expect(decide({ blocked: () => true }).kind).toBe('blocked');
    expect(decide()).toEqual({ kind: 'move', x: 2, y: 1 });
  });

  it('開いた関所は下の衝突タイルに止められず通れる', () => {
    expect(
      decide({
        gateAt: () => 'gate',
        gateOpen: () => true,
        blocked: () => true,
      }),
    ).toEqual({ kind: 'move', x: 2, y: 1 });
  });

  it('高低差は空の衝突タイルと開いた関所のどちらでも迂回できない', () => {
    expect(decide({ canTraverse: () => false })).toEqual({ kind: 'blocked' });
    expect(
      decide({
        gateAt: () => 'gate',
        gateOpen: () => true,
        blocked: () => true,
        canTraverse: () => false,
      }),
    ).toEqual({ kind: 'blocked' });
  });

  it('閉じた県境リンクは通常衝突より優先して、開いた後は衝突タイルを通れる', () => {
    const link = {
      interPrefectureAt: () => 'link',
      blocked: () => true,
    };
    expect(decide({ ...link, interPrefectureOpen: () => false })).toEqual({
      kind: 'lockedInterPrefecture',
      link: 'link',
    });
    expect(decide({ ...link, interPrefectureOpen: () => true })).toEqual({
      kind: 'move',
      x: 2,
      y: 1,
    });
  });

  it('開いた関所と重なっても県ボスと裏ボスを優先する', () => {
    const openGate = { gateAt: () => 'gate', gateOpen: () => true };
    expect(decide({ ...openGate, areaBossTile: 12 }).kind).toBe('areaBoss');
    expect(decide({ ...openGate, lastBossTile: 12 }).kind).toBe('lastBoss');
  });

  it('閉じた県境リンクと重なっても既存のボスと地域関所の優先順を保つ', () => {
    const closedLink = {
      interPrefectureAt: () => 'link',
      interPrefectureOpen: () => false,
    };
    expect(decide({ ...closedLink, midBossTile: 12 }).kind).toBe('midboss');
    expect(decide({ ...closedLink, regionBossAt: () => 'region' })).toEqual({
      kind: 'regionBoss',
      boss: 'region',
    });
    expect(decide({ ...closedLink, gateAt: () => 'gate', gateOpen: () => false })).toEqual({
      kind: 'lockedGate',
      gate: 'gate',
    });
    expect(decide({ ...closedLink, areaBossTile: 12 }).kind).toBe('areaBoss');
    expect(decide({ ...closedLink, lastBossTile: 12 }).kind).toBe('lastBoss');
  });
});
