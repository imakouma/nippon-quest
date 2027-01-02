import { Matrix4 } from 'three';
import { itemModel } from '../collection/items';
import { bakeModel } from './customHero';
import { blend, ease, far, near, trainer } from './direction';
import { restFrame } from './motion';
import type { Vec } from './geometry';
import type { Mesh, Object3D } from './renderer';

export type Offering =
  { kind: 'drink'; id: string; target: 'player' | number } | { kind: 'gift'; id: string };

export function offeringModel(cue: Offering) {
  const prop = itemModel({ id: cue.id, kind: 'consumable' });
  prop.updateMatrixWorld(true);
  const mesh = bakeModel(prop);
  if (cue.kind === 'drink') {
    // A single pivot tips the container and its shadow together.
    const turn = new Matrix4(),
      matrix = new Float32Array(16);
    mesh.rig = {
      joints: new Uint8Array(mesh.vertices.length / 9),
      pose: ({ sip = 0 }) => turn.makeRotationX(-1.94 * sip).toArray(matrix),
    };
  }
  return mesh;
}

export function handPosition(t: number) {
  return ease(t / 0.4) * (1 - ease((t - 0.68) / 0.32));
}

export function showOffering(cue: Offering, mesh: Mesh, u: number, recipient: Vec): Object3D {
  const gift = cue.kind === 'gift';
  const hero = !gift && cue.target === 'player';
  const lift = handPosition(u);
  const scale = (gift ? 0.68 : 0.61) * ease(u / 0.15) * (1 - ease((u - 0.76) / 0.24));
  const yaw = gift ? -0.52 : hero ? 1.3 : Math.atan2(far[0] - near[0], far[2] - near[2]);
  const sip = gift ? 0 : ease((u - 0.27) / 0.2) * (1 - ease((u - 0.64) / 0.19));
  const center = gift ? blend(trainer, far, 0.09 + 0.83 * ease((u - 0.04) / 0.65)) : ([...recipient] as Vec);
  const distance = (hero ? 0.9 : 1.02) + 0.32 * Math.sin(1.94 * sip);
  const origin: Vec = gift
    ? [center[0], 1.16 + 0.48 * lift, center[2]]
    : [
        center[0] + Math.sin(yaw) * distance,
        center[1] + (hero ? 1.28 : 0.62) + 0.59 * lift - 0.34 * Math.cos(1.94 * sip),
        center[2] + Math.cos(yaw) * distance,
      ];
  return { mesh, yaw, origin, material: 2, scale: [scale, scale, scale], motion: { ...restFrame, sip } };
}
