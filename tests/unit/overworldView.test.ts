import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ROAD_TILE, STAIRS_TILE } from '../../src/core/world/ground';
import { roadConnections } from '../../src/rendering/overworld/overworldView';

const MAPS = new URL('../../maps/', import.meta.url);
const path = (tile: number) => tile === ROAD_TILE || tile === STAIRS_TILE;

describe('3D地面の道と階段', () => {
  it('北・東・南・西の順で道と階段の全16通りのつながりを返す', () => {
    for (const center of [ROAD_TILE, STAIRS_TILE]) {
      for (let mask = 0; mask < 16; mask++) {
        const tiles = Array<number>(9).fill(1);
        tiles[4] = center;
        [1, 5, 7, 3].forEach((pos, side) => {
          if (mask & (1 << side)) tiles[pos] = side % 2 ? STAIRS_TILE : ROAD_TILE;
        });
        expect(roadConnections(tiles, 3, 3, 4)).toBe(mask);
      }
    }
  });

  it('地図の外へ続く道は切らず、次の行の端とはつなげない', () => {
    expect(roadConnections([ROAD_TILE], 1, 1, 0)).toBe(15);
    expect(roadConnections([1, ROAD_TILE, STAIRS_TILE, 1], 2, 2, 1)).toBe(3);
    expect(roadConnections([1, ROAD_TILE, STAIRS_TILE, 1], 2, 2, 2)).toBe(12);
  });

  it('全県の屋外と離島の道路は隣の道か階段との間だけをつなぐ', () => {
    for (const f of readdirSync(MAPS).filter((n) => /-(field|enclave)\.json$/.test(n))) {
      const m = JSON.parse(readFileSync(new URL(f, MAPS), 'utf8')) as {
        width: number;
        height: number;
        layers: { name: string; data?: number[] }[];
      };
      const bg = m.layers.find((l) => l.name === 'background')!.data!;
      const { width: w, height: h } = m;
      const failures = bg.filter((tile, i) => {
        const mask = roadConnections(bg, w, h, i);
        if (!path(tile)) return mask !== 0;
        const x = i % w,
          y = Math.floor(i / w);
        const near = [
          y === 0 ? tile : bg[i - w]!,
          x === w - 1 ? tile : bg[i + 1]!,
          y === h - 1 ? tile : bg[i + w]!,
          x === 0 ? tile : bg[i - 1]!,
        ];
        return near.some((other, side) => Boolean(mask & (1 << side)) !== path(other));
      });
      expect(failures, f).toEqual([]);
    }
  });
});
