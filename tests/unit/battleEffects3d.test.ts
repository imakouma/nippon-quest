import { readFileSync } from 'node:fs';
import { beforeAll, expect, it } from 'vitest';
import { loadContent, type ContentIndex } from '../../src/core/content/loader';
import { battleCues } from '../../src/rendering/orchardBattle/battleCues';
import type { Object3D } from '../../src/rendering/orchardBattle/renderer';
import { choreography } from '../../src/rendering/orchardBattle/skillChoreography';
import { battleModel } from '../../src/rendering/orchardBattle/battleModel';
import { type Model } from '../../src/rendering/orchardBattle/geometry';
import { skillDesign, skillPath, skillSculpt } from '../../src/rendering/orchardBattle/skillEffects';
import { sealPose, sealDuration, talisman } from '../../src/rendering/orchardBattle/talisman';
import { isMusubiDama } from '../../src/shared/musubiDama';

let data: ContentIndex;
beforeAll(async () => {
  data = await loadContent(async (file) => JSON.parse(readFileSync('content/' + file, 'utf8')));
}, 90000);

function checkSolid(id: string, m: Model) {
  expect(m.vertices.every(Number.isFinite), id).toBe(true);
  expect(m.indices.length % 3, id).toBe(0);
  expect(
    m.indices.every((i) => i >= 0 && i < m.vertices.length / 9),
    id,
  ).toBe(true);
  for (let axis = 0; axis < 3; axis++) {
    const values = m.vertices.filter((_, i) => i % 9 === axis);
    expect(Math.max(...values) - Math.min(...values), id).toBeGreaterThan(0.05);
  }
}

it('全国の全形態は元のボスから姿が変わり、地面とHPの位置を保つ', () => {
  let n = 0;
  for (const m of data.monsters.values()) {
    if (!m.bossPhases?.length) continue;
    let last = battleModel(m.id)!;
    for (const i of m.bossPhases.keys()) {
      const id = m.id + '.p' + i;
      const mesh = battleModel(id);
      expect(mesh, id).toBeDefined();
      checkSolid(id, mesh!);
      const ys = mesh!.vertices.filter((_, j) => j % 9 === 1);
      expect(Math.min(...ys), id).toBeCloseTo(0, 3);
      expect(Math.max(...ys), id).toBeCloseTo(1.9, 3);
      expect(
        mesh!.vertices.some((v, j) => j % 9 < 3 && v !== last.vertices[j]),
        id,
      ).toBe(true);
      last = mesh!;
      n++;
    }
    expect(battleModel(m.id + '.p' + m.bossPhases.length)).toBeUndefined();
  }
  expect(n).toBe(162);
  expect(battleModel('aomori-ringoron.p0')).toBeUndefined();
}, 90000);

it('技は全件で形状・色・飛び方を描き分ける', () => {
  const seen = new Set<string>();
  expect(Object.keys(choreography).sort()).toEqual([...data.skills.keys()].sort());
  for (const skill of data.skills.values()) {
    const fx = skillDesign(skill);
    checkSolid(skill.id, skillSculpt(fx));
    const samples = [0, 0.25, 0.5, 0.75, 1].flatMap((t) => skillPath(fx, t, 0));
    expect(samples.every(Number.isFinite), skill.id).toBe(true);
    const signature = JSON.stringify([fx.motif, fx.color, fx.count, samples]);
    expect(seen.has(signature), skill.id).toBe(false);
    seen.add(signature);
  }
  expect(seen.size).toBe(263);
});

it('全9種の札とむすび玉を立体で描き分ける', () => {
  const seen = new Set<string>();
  for (const id of data.items.keys())
    if (isMusubiDama(id)) {
      const m = talisman(id);
      checkSolid(id, m);
      seen.add(JSON.stringify(m.vertices));
    }
  expect(seen.size).toBe(9);
});

it('揺れる回数と判定を既存の音に同期し、失敗なら相手を戻す', () => {
  for (const shakes of [0, 1, 2, 3]) {
    for (let i = 0; i < shakes; i++) {
      const beat = 260 + 350 + 790 * i;
      expect(sealPose(beat - 20, shakes, false).wobble).toBe(0);
      expect(Math.abs(sealPose(beat + 80, shakes, false).wobble)).toBeGreaterThan(0.1);
    }
    expect(sealPose(sealDuration(shakes, false), shakes, false).size).toBe(1);
    expect(sealPose(sealDuration(shakes, true), shakes, true).size).toBe(0);
    expect(sealDuration(shakes, true)).toBe(260 + 790 * shakes + 570 + 400);
  }
});

it.each([false, true])(
  '捕獲、仲間加入、回復、強化は実際の立体描画リストを更新する（動きを減らす %s）',
  async (matches) => {
    const frames: Object3D[][] = [];
    const cues = battleCues(
      (mesh) => ({ vao: {}, count: mesh.indices.length }),
      async (_, run) => {
        for (const t of [0.45, 0.62, 1]) {
          run(t);
          const objects: Object3D[] = [];
          cues.draw(objects, () => [5, 0, 5]);
          frames.push(objects);
        }
      },
      { matches } as MediaQueryList,
    );
    for (const success of [false, true]) {
      await cues.play({ kind: 'throw', id: 'common-musubi-dama' });
      expect(cues.pose().size).toBe(0);
      expect(frames[0]?.some((obj) => obj.material === 2 && obj.mesh.count > 0)).toBe(true);
      await cues.play({ kind: 'resolve', shakes: 2, success });
      expect(cues.pose().size).toBe(success ? 0 : 1);
    }
    await cues.play({ kind: 'join' });
    expect(cues.pose()).toMatchObject({ joined: 1, size: 1 });
    cues.reset();
    for (const kind of ['heal', 'guardUp', 'attackUp', 'weaken', 'scan', 'stop'] as const) {
      frames.length = 0;
      await cues.play({ kind, target: 2 });
      expect(frames[0]!.length).toBeGreaterThan(1);
      for (const obj of frames[0]!) {
        expect(Math.abs(obj.origin[0] - 5)).toBeLessThan(1.5);
        expect(obj.scale!.every((n) => n > 0)).toBe(true);
      }
    }
    let count = 0;
    await cues.play({
      kind: 'phase',
      change: () => {
        count++;
      },
    });
    expect(count).toBe(1);
  },
);
