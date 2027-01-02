import { expect, it } from 'vitest';
import type { Model } from '../../src/rendering/orchardBattle/geometry';
import type { Mesh, Object3D } from '../../src/rendering/orchardBattle/renderer';
import { skillDesign, skillEffect, skillSculpt } from '../../src/rendering/orchardBattle/skillEffects';
import { content } from './helpers';

// Compare a coarse front projection. Ignore palette, normals, vertex order and sub-cell detail.
function front(model: Model) {
  const cells = new Set<number>();
  for (let i = 0; i < model.vertices.length; i += 9) {
    const x = Math.round(model.vertices[i]! * 4);
    const y = Math.round(model.vertices[i + 1]! * 4);
    cells.add(100 * y + x);
  }
  return [...cells].sort((a, b) => a - b).join(',');
}

it('263技は属性色・軌道・発射数を除いた正面の形にも違いがある', async () => {
  const { skills } = await content();
  const forms = new Set<string>();
  for (const skill of skills.values()) {
    const mesh = skillSculpt(skillDesign(skill));
    expect(mesh.vertices.length / 9, skill.id).toBeLessThan(600);
    forms.add(front(mesh));
  }
  expect(forms.size).toBe(263);
});

it('同じ色の同系統技でも固有の立体を送り、二度目の発動では再利用する', async () => {
  const { skills } = await content();
  const heads = new Set<Mesh>();
  let uploads = 0;
  const draw = skillEffect((mesh) => {
    uploads++;
    return { vao: {}, count: mesh.indices.length };
  });
  function head(id: string) {
    const objects: Object3D[] = [];
    draw(skills.get(id))(objects, [0, 0, 0], [4, 0, 0], 0.5, 0, 1, 1);
    return objects.find((o) => o.material === 2)!.mesh;
  }
  for (const id of skills.keys()) heads.add(head(id));
  const first = uploads;
  for (const id of skills.keys()) expect(heads.has(head(id)), id).toBe(true);
  expect(uploads).toBe(first);
  expect(heads.size).toBe(263);
});
