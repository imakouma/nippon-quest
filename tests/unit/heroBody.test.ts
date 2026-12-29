import { expect, it } from 'vitest';
import {
  battleFrames,
  heroKey,
  heroLook,
  walkFrames,
  type HeroAppearance,
} from '../../src/rendering/characters';
import type { Grid } from '../../src/rendering/grid';
import { drawHeroBody, heroHeadOffset } from '../../src/rendering/heroBody';

const legacy = { hair: 8, hairStyle: 4, skin: 5, cloth: 7 };
const appearance = (bodyType: number): HeroAppearance => ({ ...legacy, bodyType });
const poses = (type: number) => {
  const look = heroLook(appearance(type));
  return [...walkFrames(look, true), ...battleFrames(look)];
};
const width = (row: Grid[number]) =>
  row.length - [...row].reverse().findIndex(Boolean) - row.findIndex(Boolean);

it('従来の体型と省略時の絵・キーは同じで、変更後の絵は使い回さない', () => {
  for (const battle of [false, true]) {
    const keys = [0, 1, 2, 3].map((type) => heroKey(appearance(type), {}, battle));
    expect(keys[0]).toBe(heroKey(legacy, {}, battle));
    expect(new Set(keys).size).toBe(4);
  }
  expect(walkFrames(heroLook(legacy), true)).toEqual(walkFrames(heroLook(appearance(0)), true));
  expect(walkFrames(heroLook(legacy))).toEqual(walkFrames(heroLook(appearance(3))));
});

it('歩行・戦闘の全コマで体型を描き分け、髪と顔の形と接地位置を保つ', () => {
  const [normal, slim, soft, small] = [poses(0), poses(1), poses(2), poses(3)] as const;
  normal.forEach((frame, i) => {
    const variants = [frame, slim[i]!, soft[i]!, small[i]!];
    expect(new Set(variants.map((g) => JSON.stringify(g))).size, 'pose ' + i).toBe(4);
    for (const [type, g] of variants.entries()) {
      const offset = type === 3 ? 2 : 0;
      expect(g.slice(offset, offset + 18)).toEqual(frame.slice(0, 18));
      expect(g.slice(-2)).toEqual(frame.slice(-2));
      expect(g.map((row) => row.length)).toEqual(frame.map((row) => row.length));
    }
  });
  expect(width(slim[1]![21]!)).toBeLessThan(width(normal[1]![21]!));
  expect(width(soft[1]![24]!)).toBeGreaterThan(width(normal[1]![24]!));
});

it.each([1, 2, 3])('体型 %i の原画は顔・足元の倍率を保ち、隣のコマにはみ出さない', (type) => {
  const frame = { width: 96, height: 128 } as HTMLCanvasElement;
  const rows: number[][] = [];
  const context = { drawImage: (_image: CanvasImageSource, ...rects: number[]) => rows.push(rects) };
  drawHeroBody(context, frame, 96, 128, type);
  let next = 128 + heroHeadOffset(type);
  expect(rows[0]).toEqual([0, 0, 96, 85, 96, next, 96, 85]);
  expect(rows.at(-1)).toEqual([0, 116, 96, 12, 96, 244, 96, 12]);
  for (const [sx, , sw, , dx, dy, dw, dh] of rows) {
    expect(sx! + sw! / 2).toBe(48);
    expect(dx! + dw! / 2).toBe(144);
    expect(dw).toBeLessThanOrEqual(96);
    expect(dy).toBe(next);
    next += dh!;
  }
  expect(next).toBe(256);
  expect(rows.some((r) => r[6]! < r[2]!)).toBe(true);
  expect(rows.some((r) => r[6]! > r[2]!)).toBe(type === 2);
});
