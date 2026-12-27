import { Color, Mesh, Raycaster, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { createTownResident } from '../../experiments/aomori-3d/townResident';

test.each([
  ['npc_talk_3', 0xffebcd],
  ['npc-aomori-shop', 0xc33142],
  ['npc_barber', 0xffebcd],
] as const)('%s keeps the kerchief above the fringe and covers the crown', (id, cloth) => {
  const { root } = createTownResident(id);
  const head = root.getObjectByName('head');
  if (!(head instanceof Mesh)) throw new Error('missing resident head');
  // Inspect the actual merged surfaces in head space, independent of the walking pose.
  const mesh = new Mesh(head.geometry, head.material);
  const ray = new Raycaster();
  function visibleColor(x: number, y: number, z: number) {
    ray.set(new Vector3(x, y, z), new Vector3(-x, 0, -z).normalize());
    const hit = ray.intersectObject(mesh, false)[0]!;
    return new Color().fromBufferAttribute(mesh.geometry.getAttribute('color'), hit.face!.a).getHex();
  }
  for (const x of [-12, 0, 12]) {
    expect(visibleColor(x, 18, 60)).not.toBe(cloth);
  }
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    expect(visibleColor(60 * Math.sin(a), 30, 60 * Math.cos(a))).toBe(cloth);
  }
});
