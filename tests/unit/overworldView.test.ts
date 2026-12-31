import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  AOMORI_EXTRA_GRASS,
  AOMORI_WET_SAND,
  VIEW,
  VIEW_COUNT,
  viewTileAt,
} from '../../src/rendering/overworld/overworldView';

const MAPS = new URL('../../maps/', import.meta.url);
const viewTiles = (tiles: readonly number[], width: number, height: number, roads = false, grass = false) =>
  tiles.map((_, index) => viewTileAt(tiles, width, height, index, roads, grass));
const grid = (rows: number[][]) => rows.flat();

describe('フィールドの 見た目（overworldView）', () => {
  it('青森の浜辺は水の方向に合わせて湿った砂を描く', () => {
    const neighbors = [1, 5, 7, 3];
    for (const [direction, neighbor] of neighbors.entries()) {
      const beach = Array<number>(9).fill(1);
      beach[4] = 147;
      beach[neighbor] = 3;
      expect(viewTileAt(beach, 3, 3, 4, true, true)).toBe(AOMORI_WET_SAND + direction * 8 + 7);
      expect(viewTileAt(beach, 3, 3, 4)).toBe(VIEW.SAND_EDGE + (1 << direction));
    }
  });
  it('青森の詳細アトラスでは草地に9種類の絵を使う', () => {
    const grass = Array<number>(256).fill(1);
    const detailed = viewTiles(grass, 16, 16, true, true);
    expect(new Set(detailed).size).toBe(9);
    expect(detailed).toContain(AOMORI_EXTRA_GRASS + 5);
    expect(viewTiles(grass, 16, 16, true).every((tile) => tile <= VIEW.GRASS_FLOWER)).toBe(true);
  });
  it('4 方向の全マスクで森・砂・道・海の接続を区別する', () => {
    for (let mask = 0; mask < 16; mask++) {
      const neighbors = [1, 5, 7, 3];
      const fixture = (center: number, connected: number[], other: number) => {
        const bg = Array<number>(9).fill(other);
        bg[4] = center;
        neighbors.forEach((index, bit) => {
          if (mask & (1 << bit)) bg[index] = connected[bit % connected.length]!;
        });
        return bg;
      };
      expect(viewTileAt(fixture(149, [149, 150, 11], 1), 3, 3, 4)).toBe(VIEW.FOREST + mask);
      expect(viewTileAt(fixture(163, [163], 999), 3, 3, 4)).toBe(VIEW.ROAD + mask);
      const sand = viewTileAt(fixture(147, [147, 148, 3], 1), 3, 3, 4);
      if (mask === 15) expect([VIEW.SAND, VIEW.SAND2]).toContain(sand);
      else expect(sand).toBe(VIEW.SAND_EDGE + mask);
      const water = viewTileAt(fixture(3, [1, 147, 163, 999], 3), 3, 3, 4);
      if (mask === 0) expect([VIEW.WATER, VIEW.WATER_GLINT]).toContain(water);
      else expect(water).toBe(VIEW.WATER + mask);
    }
  });

  it('道から石段へつながる境目に草のふちを描かない', () => {
    const tiles = grid([
      [1, 163, 1],
      [1, 306, 1],
      [1, 163, 1],
    ]);
    expect(viewTileAt(tiles, 3, 3, 1)).toBe(VIEW.ROAD + 5);
    expect(viewTileAt(tiles, 3, 3, 7)).toBe(VIEW.ROAD + 5);
  });

  it('青森の草道は接続マスクを保ち、石段の周りでは従来の道を使う', () => {
    const bg = [1, 1, 1, 163, 163, 163, 1, 1, 306];
    expect(viewTileAt(bg, 3, 3, 4)).toBe(VIEW.ROAD + 10);
    const grassRoad = viewTileAt(bg, 3, 3, 4, true);
    expect(grassRoad).toBeGreaterThanOrEqual(VIEW.GRASS_ROAD);
    expect(grassRoad).toBeLessThan(VIEW_COUNT);
    expect((grassRoad - VIEW.GRASS_ROAD) % 16).toBe(10);
    expect(viewTileAt(bg, 3, 3, 5, true)).toBe(viewTileAt(bg, 3, 3, 5));
    expect(viewTileAt(bg, 3, 3, 8, true)).toBe(viewTileAt(bg, 3, 3, 8));
    expect((viewTileAt(bg, 3, 3, 5, true, true) - VIEW.GRASS_ROAD) % 16).toBe(14);
    expect((viewTileAt(bg, 3, 3, 8, true, true) - VIEW.GRASS_ROAD) % 16).toBe(7);
    expect(viewTileAt(bg, 3, 3, 1, true)).toBe(viewTileAt(bg, 3, 3, 1));
  });

  it('外周は同種として扱い、未知番号や空配列は元の表示へ戻す', () => {
    expect(viewTileAt([163], 1, 1, 0)).toBe(VIEW.ROAD + 15);
    expect(viewTileAt([149], 1, 1, 0)).toBe(VIEW.FOREST + 15);
    expect(viewTileAt([0], 1, 1, 0)).toBe(-1);
    expect(viewTiles([], 0, 0)).toEqual([]);
    expect(viewTileAt([0, 0, 0, 0, 3, 0, 0, 0, 0], 3, 3, 4)).toBeOneOf([VIEW.WATER, VIEW.WATER_GLINT]);
  });

  it('入力を変更せず、同じ座標の表示を決定的に範囲内へ写す', () => {
    const bg = [
      1, 13, 14, 147, 148, 149, 150, 11, 151, 152, 12, 153, 154, 155, 156, 157, 158, 159, 160, 161, 162, 163,
      3, 301, 999, 0,
    ];
    const original = [...bg];
    const first = viewTiles(bg, 13, 2);
    expect(viewTiles(bg, 13, 2)).toEqual(first);
    expect(bg).toEqual(original);
    expect(first.every((tile) => tile === -1 || (tile >= 0 && tile < VIEW_COUNT))).toBe(true);
  });

  it('果樹の種類を保ちつつ座標で原画を選ぶ', () => {
    for (const [ground, variants] of [
      [157, [VIEW.ORCHARD, VIEW.ORCHARD_ALT]],
      [158, [VIEW.ORCHARD_PEACH, VIEW.ORCHARD_PEACH_ALT]],
    ] as const) {
      const bg = Array<number>(16).fill(ground);
      expect(new Set(viewTiles(bg, 4, 4))).toEqual(new Set(variants));
    }
  });

  it('海は となりが 陸の がわに 波（北 1・東 2・南 4・西 8）', () => {
    expect(
      viewTileAt(
        grid([
          [3, 1, 3],
          [3, 3, 3],
          [3, 3, 3],
        ]),
        3,
        3,
        4,
      ),
    ).toBe(VIEW.WATER + 1);
    expect(
      viewTileAt(
        grid([
          [3, 3, 3],
          [1, 3, 147],
          [3, 3, 3],
        ]),
        3,
        3,
        4,
      ),
    ).toBe(VIEW.WATER + 2 + 8);
  });

  it('森は まわりが ぜんぶ 森なら まん中の 絵（とがった 木は 針葉樹）、森で ない がわは ふち', () => {
    const all = (t: number) => grid([0, 1, 2].map(() => [t, t, t]));
    expect(viewTileAt(all(149), 3, 3, 4)).toBe(VIEW.FOREST + 15);
    expect(viewTileAt(all(150), 3, 3, 4)).toBe(VIEW.FOREST_PINE);
    expect(
      viewTileAt(
        grid([
          [1, 1, 1],
          [149, 149, 1],
          [1, 1, 1],
        ]),
        3,
        3,
        4,
      ),
    ).toBe(VIEW.FOREST + 8);
  });

  it('知らない 番号は -1（もとの 絵を そのまま 出す）', () => {
    expect(viewTileAt([999], 1, 1, 0)).toBe(-1);
  });

  it('県境を名所境界と同じ雪山で描く', () => {
    const border = Array<number>(24).fill(301);
    const ridges = Array<number>(24).fill(159);
    const view = viewTiles(border, 6, 4);
    expect(view).toEqual(viewTiles(ridges, 6, 4));
    expect(new Set(view)).toEqual(new Set([VIEW.RIDGE, VIEW.RIDGE2]));
  });

  it('青森の階段は隣の道につながる土のタイルで描く', () => {
    expect(viewTileAt([305], 1, 1, 0)).toBe(VIEW.CLIFF);
    const road = [163, 163, 163, 163, 163, 163, 163, 163, 163];
    expect(viewTiles([163, 163, 163, 306, 306, 306, 163, 163, 163], 3, 3)).toEqual(viewTiles(road, 3, 3));
  });

  it('県の フィールドと 離島に 使っている タイルは ぜんぶ 見た目が ある', () => {
    for (const f of readdirSync(MAPS).filter((n) => /-(field|enclave)\.json$/.test(n))) {
      const m = JSON.parse(readFileSync(new URL(f, MAPS), 'utf8')) as {
        width: number;
        height: number;
        layers: { name: string; data?: number[] }[];
      };
      const bg = m.layers.find((l) => l.name === 'background')!.data!;
      const view = viewTiles(bg, m.width, m.height);
      expect([...new Set(bg.filter((_, i) => view[i]! < 0))], f).toEqual([]);
      expect(
        view.every((v) => v < VIEW_COUNT),
        f,
      ).toBe(true);
    }
  });
});
