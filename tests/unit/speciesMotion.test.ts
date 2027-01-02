import { readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
import { battleModel } from '../../src/rendering/orchardBattle/battleModel';
import { bone } from '../../src/rendering/orchardBattle/creaturePose';
import { eastPortraitForms } from '../../src/rendering/orchardBattle/eastRoster';
import { speciesMotion } from '../../src/rendering/orchardBattle/speciesMotion';
import { westForms } from '../../src/rendering/orchardBattle/westRoster';

it('全マナビモノと専用変身モデルに体型・関節位置・動作を指定する', () => {
  const ids = readdirSync('content/monsters')
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.slice(0, -5));
  const forms = [...eastPortraitForms, ...westForms.map((id) => id + '.p0')];
  for (const id of [...ids, ...forms]) {
    const { speed, stride, hips, shoulders, kind } = speciesMotion(id);
    for (const value of [speed, stride]) {
      expect(value, id).toBeGreaterThanOrEqual(0.55);
      expect(value, id).toBeLessThanOrEqual(1.45);
    }
    for (const pivot of [hips, shoulders]) {
      expect(pivot, id).toBeGreaterThanOrEqual(0);
      expect(pivot, id).toBeLessThan(1);
    }
    if (kind === 'biped' || kind === 'quad') expect(hips, id).toBeGreaterThan(0);
    if (kind === 'quad' || kind === 'bird' || kind === 'winged') expect(shoulders, id).toBeGreaterThan(0);
    if (forms.includes(id)) expect(speciesMotion(id)).not.toEqual(speciesMotion(id.split('.')[0]!));
  }
  expect(() => speciesMotion('unknown')).toThrow();
});

it('四足のカグラビ・翼のコダマル・剣のリンゴナイトを区別する', () => {
  expect(speciesMotion('iwate-kagurabi').kind).toBe('quad');
  expect(speciesMotion('iwate-kodamaru').kind).toBe('bird');
  expect(speciesMotion('aomori-ringo-knight')).toMatchObject({ kind: 'biped', style: 'slash' });
});

it('竿燈は画面の左右にまたがっても同じ手に固定する', () => {
  const { parts, vertices, rig } = battleModel('akita-midboss-kanto-man')!;
  const pole = parts.findIndex(({ id }) => id === 17);
  expect(pole).toBeGreaterThanOrEqual(0);
  const hands = new Set<number>();
  const sides = new Set<number>();
  for (let i = parts[pole]!.start; i < parts[pole + 1]!.start; i++) {
    sides.add(Math.sign(vertices[i * 9]!));
    hands.add(rig!.joints[i * 4]!);
  }
  expect(sides.has(-1) && sides.has(1)).toBe(true);
  expect(hands).toEqual(new Set([bone.hands + 1]));
});

it('四肢と尻尾、翼と足、武器と両腕を別々に動かせる', () => {
  for (const [id, tags] of [
    ['miyazaki-misaki-pony', [11, 12, 15]],
    ['okinawa-yanbaru-kakeru', [11, 5, 15]],
    ['miyagi-boss-mikazuki-shogun.p0', [11, 13, 14]],
    ['tottori-beniyoroigani', [11, 12, 13]],
  ] as const) {
    const mesh = battleModel(id)!;
    const active = mesh.parts.filter(
      (p, i) => p.start < (mesh.parts[i + 1]?.start ?? mesh.vertices.length / 9),
    );
    expect(
      active.map((p) => p.id),
      id,
    ).toEqual(expect.arrayContaining([...tags]));
    expect(mesh.parts.at(-1)?.id, id).toBe(0);
  }
});
