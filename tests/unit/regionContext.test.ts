import { afterEach, describe, expect, it, vi } from 'vitest';
import { gridOutlines } from '../../src/ui/field/mapContours';
import { drawRegionContext } from '../../src/ui/field/regionContext';

afterEach(() => vi.unstubAllGlobals());

class RecordedPath {
  points: [number, number][] = [];
  moveTo() {}
  quadraticCurveTo(x: number, y: number) {
    this.points.push([x, y]);
  }
  closePath() {}
}

function render(rows: string[]) {
  vi.stubGlobal('Path2D', RecordedPath);
  const fills: Array<{ color: unknown; path: RecordedPath }> = [];
  const context = {
    fillStyle: '',
    createLinearGradient: () => {
      const colors: string[] = [];
      return {
        colors,
        addColorStop(_offset: number, color: string) {
          colors.push(color);
        },
      };
    },
    scale: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    clip: vi.fn(),
    stroke: vi.fn(),
    translate: vi.fn(),
    fill(path: RecordedPath) {
      fills.push({ color: this.fillStyle, path });
    },
  };
  const canvas = { getContext: () => context } as unknown as HTMLCanvasElement;
  drawRegionContext(
    canvas,
    {
      width: rows[0]!.length,
      height: rows.length,
      rows,
      areas: [{ capital: [1, 0] }, { capital: [2, 0] }],
      here: 0,
    },
    4,
  );
  return fills;
}

describe('県地図の周辺県レイヤー', () => {
  it('現在県と周辺県に切れ目のない陸の下地を置き、県境の両側に別の色を塗る', () => {
    const fills = render(['.ab.']);
    const [backing, current, neighbour] = fills.slice(-3);
    expect(backing!.path.points).toEqual([
      [1, 0],
      [2, 0],
      [3, 0],
      [3, 1],
      [2, 1],
      [1, 1],
    ]);
    expect(current!.path.points).toEqual([
      [1, 0],
      [2, 0],
      [2, 1],
      [1, 1],
    ]);
    expect(neighbour!.path.points).toEqual([
      [2, 0],
      [3, 0],
      [3, 1],
      [2, 1],
    ]);
    expect(current!.color).not.toEqual(neighbour!.color);
  });

  it('現在県の輪郭は陸で埋め、海と一マスの海峡を陸に含めない', () => {
    const fills = render(['.a.a.']);
    for (const { path } of fills) {
      expect(path.points).toEqual([
        [1, 0],
        [2, 0],
        [2, 1],
        [1, 1],
        [3, 0],
        [4, 0],
        [4, 1],
        [3, 1],
      ]);
    }
    expect(render(['....'])).toEqual([]);
  });

  it('斜めの海岸線をマスの角から滑らかにする', () => {
    const fills = render(['.aaa', '..aa', '...a']);
    expect(fills.at(-1)!.path.points.some(([x, y]) => !Number.isInteger(x) && !Number.isInteger(y))).toBe(
      true,
    );
  });

  it('湖は外周と逆向きに抜いて、角で接する島をつなげない', () => {
    const rows = ['aaa.', 'a.a.', 'aaa.', '...a'];
    const rings = gridOutlines(4, 4, (x, y) => (rows[y]![x] === 'a' ? 0 : -1)).get(0)!;
    const areas = rings.map((ring) =>
      ring.reduce((area, [x, y], index) => {
        const next = ring[(index + 1) % ring.length]!;
        return area + (x * next[1] - y * next[0]) / 2;
      }, 0),
    );
    expect(areas).toEqual([9, -1, 1]);
  });
});
