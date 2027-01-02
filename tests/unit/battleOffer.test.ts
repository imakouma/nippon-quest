import { expect, it } from 'vitest';
import { battleCues, type BattleCue } from '../../src/rendering/orchardBattle/battleCues';
import { blend, trainer, far } from '../../src/rendering/orchardBattle/direction';
import type { Object3D } from '../../src/rendering/orchardBattle/renderer';
import type { Model } from '../../src/rendering/orchardBattle/geometry';

it.each([false, true])('uses real gift, drink and warning cues, reduced motion %s', async (matches) => {
  const samples: { actors: ReturnType<ReturnType<typeof battleCues>['pose']>; objects: Object3D[] }[] = [];
  const source: Model[] = [];
  const scene = battleCues(
    (m) => {
      source.push(m);
      return { vao: {}, count: m.indices.length, pose: m.rig?.pose };
    },
    async (_, advance) => {
      for (const progress of [0.18, 0.54, 0.69, 1]) {
        advance(progress);
        const objects: Object3D[] = [];
        scene.draw(objects, (i) => (i === 1 ? [0, 0, 0] : undefined));
        samples.push({ actors: scene.pose(), objects });
      }
    },
    { matches } as MediaQueryList,
  );
  async function play(cue: BattleCue) {
    samples.length = 0;
    await scene.play(cue);
    expect(scene.pose()).toMatchObject({ aim: 0, sip: 0, offer: 0 });
    return samples[1]!;
  }
  const aiming = await play({ kind: 'aim' });
  expect(aiming.objects.some((obj) => obj.origin[0] === trainer[0])).toBe(true);
  expect(aiming.actors.aim).toBe(matches ? 0 : 1);
  const waiting: Object3D[] = [];
  const owner = blend(trainer, far, matches ? 0 : 0.043);
  scene.draw(waiting, () => undefined, owner);
  expect(waiting).toHaveLength(6);
  for (const ring of waiting.slice(0, 2)) expect(ring.origin).toEqual([owner[0], 0.06, owner[2]]);
  for (const pointer of waiting.slice(2)) {
    const [x, , z] = pointer.origin;
    expect(Math.hypot(x - owner[0], z - owner[2])).toBeCloseTo(waiting[0]!.scale![0]);
  }
  const drinks = new Set<number>();
  for (const id of ['mizu', 'shizuku', 'drink', 'elixir']) {
    const result = await play({ kind: 'drink', id: 'common-mana-' + id, target: 'player' });
    const bottle = result.objects.find((o) => o.material === 2)!;
    expect(bottle.mesh.count).toBeGreaterThan(0);
    expect(bottle.origin[1]).toBeGreaterThan(1.6);
    expect(result.actors.sip).toBe(matches ? 0 : 1);
    drinks.add(bottle.mesh.count);
  }
  expect(drinks.size).toBeGreaterThan(1);
  const pal = await play({ kind: 'drink', id: 'common-mana-mizu', target: 1 });
  expect(Math.abs(pal.objects.find((o) => o.material === 2)!.origin[0])).toBeLessThan(1.5);
  for (const id of ['aomori-ringo', 'aomori-senbeijiru']) {
    const result = await play({ kind: 'gift', id });
    expect(result.actors.offer).toBe(matches ? 0 : 1);
    const giftAt = (i: number) => samples[i]!.objects.find((o) => o.material === 2)!.origin[0];
    expect(Math.abs(giftAt(2) - far[0])).toBeLessThan(2.5);
    if (matches) expect(giftAt(2)).toBe(giftAt(0));
    else expect(giftAt(2)).toBeGreaterThan(giftAt(0) + 3);
  }
  expect(source.every((o) => o.vertices.every(Number.isFinite))).toBe(true);
});
