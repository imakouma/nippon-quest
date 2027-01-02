import { expect, it } from 'vitest';
import { bone } from '../../src/rendering/orchardBattle/creaturePose';
import { battleModel } from '../../src/rendering/orchardBattle/battleModel';
import {
  restFrame,
  battleMotion,
  performanceCues,
  attackCue,
} from '../../src/rendering/orchardBattle/motion';
import { createFieldBoss, animateFieldBoss } from '../../src/rendering/aomoriAvatar/fieldBoss';

it('uses diagonal footfalls and keeps the planted paws at ground level', () => {
  const rig = battleModel('iwate-kagurabi')!.rig!;
  const a = rig.pose({ ...restFrame, moving: 1, phase: 0 });
  const lift = (index: number) => a[index * 16 + 13]!;
  expect(lift(2)).toBeGreaterThan(0.05);
  expect(lift(3)).toBeCloseTo(0);
  expect(lift(4)).toBeCloseTo(0);
  expect(lift(5)).toBeCloseTo(lift(2));
});

it('retains the field skeleton, follows travel distance and stops under reduced motion', () => {
  const actor = createFieldBoss('iwate-kodamaru')!;
  expect(actor.isSkinnedMesh).toBe(true);
  animateFieldBoss(actor, 500, 30, 0, false, true);
  actor.position.z += 0.08;
  animateFieldBoss(actor, 530, 30, 0, false, true);
  expect(actor.skeleton.bones.some((b) => b.matrixWorld.elements[13] !== 0)).toBe(true);
  animateFieldBoss(actor, 600, 30, 0, true, true);
  expect(
    actor.skeleton.bones.every((b) => b.matrixWorld.elements.every((v, i) => v === +(i % 5 === 0))),
  ).toBe(true);
});

it('distinguishes command, strike, spell, block and an actual miss', () => {
  expect(battleMotion(0.625, 'strike').strike).toBeGreaterThan(0.9);
  expect(battleMotion(0.625, 'cast').cast).toBeGreaterThan(0.5);
  expect(battleMotion(0.625, 'guard').guard).toBeGreaterThan(0.8);
  expect(battleMotion(0.625, 'miss').dodge).toBeGreaterThan(0.8);
  expect(battleMotion(0.625, 'hurt').dodge).toBe(0);
  expect(battleMotion(0.38, 'command').command).toBeGreaterThan(0.5);
  for (const p of [-1, 0, 1]) expect(battleMotion(p, 'strike').strike).toBe(0);
});

it('keeps a downed hero at rest until re-entry, even during commands and celebrations', () => {
  const cue = performanceCues();
  cue.fall('hero');
  cue.victory();
  cue.level('hero');
  const now = performance.now() + 400;
  expect(cue.sample('hero', now, false, 0.3, 'command')).toMatchObject({
    command: 0,
    down: 1,
    victory: 0,
    level: 0,
    enter: 0,
  });
  expect(cue.sample(0, now, false).victory).toBe(1);
  cue.arrive('hero');
  expect(cue.sample('hero', now, false, 0.3, 'command')).toMatchObject({ command: 1, down: 0, level: 1 });
  expect(cue.sample('hero', now, true, 0.3, 'command').command).toBe(0);
});

it('uses the creature signature at projectile release and keeps friendly skills on their own side', () => {
  for (const effect of ['buff', 'heal'] as const) {
    expect(attackCue({ effect }, false, false, true)).toMatchObject({
      action: 'cast',
      projectile: false,
      missed: false,
    });
  }
  const attack = attackCue({ effect: 'damage' }, false, false, true);
  expect(attack).toMatchObject({ projectile: true, missed: true });
  expect(battleMotion(0.32, attack.action).strike).toBeGreaterThan(0.8);
  expect(battleMotion(0.32, attackCue({ effect: 'damage' }, true, false, false).action).cast).toBe(1);
  expect(attackCue(undefined, false, true, false).action).toBe('guard');
});

it('keeps each crustacean leg on one foot through the full length of its mesh', () => {
  for (const id of [
    'shizuoka-midboss-yogan-gani',
    'fukui-boss-echizen-gani-ou',
    'fukui-boss-echizen-gani-ou.p0',
    'mie-boss-iseebi-taisho',
    'mie-boss-iseebi-taisho.p0',
    'tottori-beniganin',
    'tottori-beniyoroigani',
    'kagawa-zenigani',
    'kagawa-oozenigani',
    'kumamoto-ebiguruma',
    'kumamoto-ebi-musha',
    'nagasaki-yadoshima',
    'nagasaki-yado-retto',
    'kyoto-funayadokari',
    'kyoto-funaya-don',
  ]) {
    const { parts, rig, vertices } = battleModel(id)!;
    const rows = new Set<number>();
    parts.forEach((part, i) => {
      if (![11, 12, 21].includes(part.id)) return;
      const feet = new Set<number>();
      for (let k = part.start; k < (parts[i + 1]?.start ?? vertices.length / 9); k++)
        feet.add(rig!.joints[k * 4 + 1]!);
      expect(feet.size, id).toBe(1);
      for (const foot of feet) rows.add(foot);
    });
    expect(rows.size, id).toBe(6);
  }
});

it('binds a pair of off-centre boots as complete left and right soles', () => {
  for (const id of ['fukui-fukui-raptor', 'gunma-lastboss-nitta-yoshisada']) {
    const { parts, rig, vertices } = battleModel(id)!;
    const legs = parts.flatMap((part, i) => {
      if (part.id !== 11) return [];
      const feet = new Set<number>();
      for (let k = part.start; k < (parts[i + 1]?.start ?? vertices.length / 9); k++) {
        if (rig!.weights![k * 4 + 1]! > 0) feet.add(rig!.joints[k * 4 + 1]!);
      }
      return [...feet];
    });
    expect(legs.sort(), id).toEqual([2, 3]);
  }
});

it('keeps the wind ring beneath each glider independent of its membrane and feet', () => {
  for (const id of ['tokyo-musasabyun', 'tokyo-tsukiyo-musasabi']) {
    const { parts, rig } = battleModel(id)!;
    const ring = parts.findIndex((part) => part.id === 19);
    expect(ring, id).toBeGreaterThanOrEqual(0);
    const start = parts[ring]!.start * 4;
    const end = parts[ring + 1]!.start * 4;
    expect(end).toBeGreaterThan(start);
    expect(rig!.joints.subarray(start, end).every((joint) => joint === 0)).toBe(true);
  }
});

it('keeps Izumiko’s forehead marking flush on the head instead of moving with the fins', () => {
  const { vertices: v, rig } = battleModel('iwate-izumiko')!;
  let count = 0;
  for (let n = 0; n < v.length / 9; n++) {
    const i = 9 * n;
    if (v[i + 6] !== 94 / 255 || v[i + 7] !== 227 / 255 || v[i + 8] !== 1) continue;
    count++;
    expect(rig!.joints[n * 4]).toBe(bone.head);
    const surface =
      (v[i]! / 0.63) ** 2 + ((v[i + 1]! - 1.076) / 0.427) ** 2 + ((v[i + 2]! + 0.035) / 0.503) ** 2;
    expect(surface).toBeCloseTo(1, 5);
  }
  expect(count).toBeGreaterThan(10);
});
