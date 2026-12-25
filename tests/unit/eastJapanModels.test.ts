import { readdirSync, readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { MONSTER_DESIGNS } from '../../src/rendering/monsters';
import { aomoriOpponents } from '../../src/rendering/orchardBattle/aomoriCast';
import { westPages } from '../../src/rendering/orchardBattle/westRoster';
import { eastPages, eastForms, eastPortraitForms } from '../../src/rendering/orchardBattle/eastRoster';
import { battleModel } from '../../src/rendering/orchardBattle/battleModel';
import { usesOrchard } from '../../src/scenes/battle/orchardConnection';

vi.mock('../../src/rendering/monsters/design', async (original) => ({
  ...(await original<Record<string, unknown>>()),
  designGrid: () => {
    throw new Error('3D models must be built from parts');
  },
}));

const eastern = eastPages.flatMap((page) => page.ids);
it('covers the full battle catalogue exactly once, including starters and regional bosses', () => {
  const files = readdirSync('content/monsters').filter((file) => file.endsWith('.json'));
  const all = [...aomoriOpponents, ...eastern, ...westPages.flatMap((page) => page.ids)];
  expect(all.sort()).toEqual(files.map((file) => file.slice(0, -5)).sort());
  expect(eastern).toHaveLength(191);
  const live = new URL('https://example.org/');
  const trial = new URL('?debug=battle&battleView=3d', live);
  for (const enemyId of eastern) {
    const launch = { enemyId, encounterSource: { type: 'random' } } as const;
    expect(usesOrchard(live, launch, false), enemyId).toBe(true);
    expect(usesOrchard(trial, launch, false), enemyId).toBe(true);
    expect(usesOrchard(live, { ...launch, presentation: 'side' }, false), enemyId).toBe(false);
  }
});

it('builds grounded, volumetric meshes including both transformations of Rokufuyu', () => {
  const forms = Object.keys(MONSTER_DESIGNS).filter(
    (id) => /\.p\d+$/.test(id) && eastern.includes(id.split('.')[0]!),
  );
  expect(eastForms.slice().sort()).toEqual(forms.sort());
  expect(eastForms).toHaveLength(22);
  const silhouettes = new Set<string>();
  for (const id of [...eastern, ...forms]) {
    const mesh = battleModel(id);
    expect(mesh, id).toBeDefined();
    const { vertices: v, indices } = mesh!;
    expect(v.every(Number.isFinite), id).toBe(true);
    expect(
      indices.every((n) => Number.isInteger(n) && n >= 0 && n < v.length / 9),
      id,
    ).toBe(true);
    const heights = v.filter((_, i) => i % 9 === 1);
    const depths = v.filter((_, i) => i % 9 === 2);
    expect(Math.max(...depths) - Math.min(...depths), id).toBeGreaterThan(0.3);
    if (MONSTER_DESIGNS[id]) {
      expect(Math.min(...heights), id).toBeCloseTo(0, 3);
      expect(Math.max(...heights), id).toBeCloseTo(1.9, 3);
    }
    const profile = [v.length, ...heights.filter((_, i) => i % 41 === 0)].join(',');
    expect(silhouettes.has(profile), id).toBe(false);
    silhouettes.add(profile);
  }
  expect(battleModel('tohoku-boss-rokufuyu.p2')).toBeUndefined();
  expect(battleModel('hokkaido-midboss-setsuzo-golem.field')).toBeUndefined();
}, 90000);

it('includes a rendered portrait for every eastern choice and form', () => {
  for (const { area, ids, columns, rows } of [
    ...eastPages,
    { area: 'forms', ids: eastPortraitForms, columns: 6, rows: 4 },
  ]) {
    expect(Math.ceil(ids.length / columns), area).toBe(rows);
    const bytes = readFileSync('src/ui/orchardBattle/east/' + area + '.webp');
    expect(bytes.toString('ascii', 8, 16), area).toBe('WEBPVP8X');
    expect(bytes.readUIntLE(24, 3) + 1, area).toBe(176 * columns);
    expect(bytes.readUIntLE(27, 3) + 1, area).toBe(176 * rows);
  }
});
