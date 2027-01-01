import { describe, expect, test } from 'vitest';
import { cherry } from '../../src/rendering/title/cherry';
import { trunk, crown, needles } from '../../experiments/aomori-3d/treeParts';

describe('背景の樹木', () => {
  test('夜明けの桜は同じ枝ぶりで、山頂・案内文・主人公の手前に枝を出さない', () => {
    function outline() {
      const points: number[] = [];
      cherry((_, x, y, z) => {
        const dz = 11.6 - z;
        const scale =
          270 / Math.tan((19 * Math.PI) / 180) / (dz * Math.cos(0.045) + (y - 2.2) * Math.sin(0.045));
        const top = 270 - ((y - 2.2) * Math.cos(0.045) - dz * Math.sin(0.045)) * scale;
        const left = 480 + x * scale;
        points.push(left, top);
      });
      return points;
    }
    const xy = outline();
    expect(xy.length / 6).toBeLessThan(30000);
    expect(xy.every(Number.isFinite)).toBe(true);
    expect(
      xy
        .filter((_, i) => i % 2 === 0)
        .every((x, i) => x < (xy[2 * i + 1]! < 238 ? 230 : xy[2 * i + 1]! < 315 ? 300 : 192)),
    ).toBe(true);
    expect(xy.slice(0, 180)).toEqual(outline().slice(0, 180));
  });
  test('森の木は幹から枝までを一体化し、繰り返し描画する葉の面数を抑える', () => {
    for (const part of [trunk, crown, needles]) {
      const vertices = part.getAttribute('position');
      expect(vertices.array.every(Number.isFinite)).toBe(true);
      expect(part.getAttribute('color').count).toBe(vertices.count);
      expect((part.index?.count ?? vertices.count) / 3).toBeLessThanOrEqual(160);
      part.computeBoundingBox();
      expect(part.boundingBox!.min.y).toBeGreaterThanOrEqual(-0.55);
      expect(part.boundingBox!.max.y).toBeLessThanOrEqual(0.55);
    }
  });
});
