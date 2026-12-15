import { readdirSync, readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { MONSTER_DESIGNS } from '../../src/rendering/monsters';
import { westPages, westForms, hasWestJapanModel } from '../../src/rendering/orchardBattle/westRoster';
import { westJapanModel } from '../../src/rendering/orchardBattle/westJapan';
import { usesOrchard } from '../../src/scenes/battle/orchardConnection';
import { PREFECTURES } from '../../scripts/data/prefectures';

// Loading a menu or battle model must never rasterize and extrude the old sprite.
vi.mock('../../src/rendering/monsters/design', async (original) => ({
  ...(await original<Record<string, unknown>>()),
  designGrid: () => {
    throw new Error('A western model still depends on painting the 2D sprite');
  },
}));

const regions = ['hokuriku', 'tokai', 'kinki', 'chugoku', 'shikoku', 'kyushu-okinawa'];
const areas = new Set([
  ...regions,
  ...PREFECTURES.filter((p) => regions.includes(p.island) && p.id !== 'shizuoka' && p.id !== 'niigata').map(
    (p) => p.id,
  ),
]);
const monsters = readdirSync('content/monsters')
  .filter((f) => f.endsWith('.json'))
  .map(
    (f) =>
      JSON.parse(readFileSync('content/monsters/' + f, 'utf8')) as {
        id: string;
        area: string;
        bossPhases?: unknown[];
      },
  )
  .filter((m) => areas.has(m.area));
it('keeps all 29 prefectures and the six island bosses selectable exactly once', () => {
  const all = westPages.flatMap((p) => p.ids);
  expect(monsters).toHaveLength(321);
  expect(westPages).toHaveLength(30);
  expect(all.slice().sort()).toEqual(monsters.map((m) => m.id).sort());
  for (const page of westPages) expect(page.ids.length).toBeLessThanOrEqual(page.columns * page.rows);
  for (const mon of monsters) expect(hasWestJapanModel(mon.id), mon.id).toBe(true);
  for (const id of [
    'aomori-ringoron',
    'shizuoka-mikan',
    'osaka-unknown',
    '__proto__',
    'kyushu-okinawa-islandboss-chishikigui.field',
  ])
    expect(hasWestJapanModel(id), id).toBe(false);
});
it('uses three-dimensional, grounded bodies and preserves the 29 authored transformations', () => {
  let forms = 0;
  for (const mon of monsters) {
    for (let i = -1; i < (mon.bossPhases?.length ?? 0); i++) {
      const id = mon.id + (i < 0 ? '' : '.p' + i);
      const mesh = westJapanModel(id);
      if (i >= 0 && !MONSTER_DESIGNS[id]) {
        expect(mesh, id).toBeUndefined();
        continue;
      }
      if (i >= 0) forms++;
      expect(mesh, id).toBeDefined();
      const { vertices: v, indices } = mesh!;
      expect(v.every(Number.isFinite), id).toBe(true);
      expect(indices.length % 3).toBe(0);
      expect(
        indices.every((n) => Number.isInteger(n) && n >= 0 && n < v.length / 9),
        id,
      ).toBe(true);
      let low = Infinity,
        high = -Infinity,
        front = -Infinity,
        back = Infinity;
      for (let i = 0; i < v.length; i += 9) {
        low = Math.min(low, v[i + 1]!);
        high = Math.max(high, v[i + 1]!);
        front = Math.max(front, v[i + 2]!);
        back = Math.min(back, v[i + 2]!);
      }
      expect(low, id).toBeCloseTo(0, 3);
      expect(high, id).toBeCloseTo(1.9, 3);
      expect(front - back, id).toBeGreaterThan(0.3);
    }
  }
  expect(forms).toBe(29);
}, 90000);
it('enables western encounters on live hosts while preserving local comparison modes', () => {
  const launch = { enemyId: 'osaka-hafuhafu-yaki', encounterSource: { type: 'random' } } as const;
  expect(usesOrchard(new URL('http://127.0.0.1:4174/?debug=battle&battleView=3d'), launch, false)).toBe(true);
  expect(usesOrchard(new URL('http://localhost:4174/?debug=battle'), launch, false)).toBe(false);
  const live = new URL('https://example.org/');
  expect(usesOrchard(live, launch, false)).toBe(true);
  expect(usesOrchard(live, { ...launch, presentation: 'side' }, false)).toBe(false);
  expect(usesOrchard(live, { ...launch, enemyId: 'osaka-unknown' }, false)).toBe(false);
  for (const mon of monsters)
    expect(usesOrchard(live, { ...launch, enemyId: mon.id }, false), mon.id).toBe(true);
  live.search = '?debug=battle&battleView=3d';
  expect(usesOrchard(live, launch, false)).toBe(true);
});

it('ships a portrait sheet with a cell for every selectable character and transformation', () => {
  expect(westForms).toHaveLength(29);
  const pages = [...westPages, { area: 'forms', ids: westForms, columns: 6, rows: 5 }];
  for (const { area, ids, columns, rows } of pages) {
    expect(Math.ceil(ids.length / columns), area).toEqual(rows);
    const bytes = readFileSync('src/ui/orchardBattle/west/' + area + '.webp');
    expect(bytes.toString('ascii', 8, 16), area).toBe('WEBPVP8X');
    expect(bytes.readUIntLE(24, 3) + 1, area).toBe(176 * columns);
    expect(bytes.readUIntLE(27, 3) + 1, area).toBe(176 * rows);
  }
});
