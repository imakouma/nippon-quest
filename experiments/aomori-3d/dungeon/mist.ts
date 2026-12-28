import * as T from 'three';
import type { Point } from '../field';
import { createRng } from '../../../src/core/rng';
import type { DungeonPlan } from './plan';

export function volcanicAir(
  scene: T.Scene,
  plan: DungeonPlan,
  vents: Point[],
  altar: Point,
  seams: { x: number; y: number; z: number }[],
) {
  const unzen = plan.id === 'nagasaki';
  const sulfur = plan.id === 'kanagawa' || unzen;
  const rng = createRng(unzen ? 'unzen:steam' : sulfur ? 'owakudani:steam' : 'aomori:steam');
  const plumes = sulfur ? [...vents, altar] : vents;
  const stamp = document.createElement('canvas');
  stamp.width = stamp.height = 64;
  const ctx = stamp.getContext('2d')!;
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.46, 'rgba(255,255,255,.49)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const cloud = new T.CanvasTexture(stamp);
  const halo = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      color: 0xff5315,
      map: cloud,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      opacity: 0.44,
    }),
    seams.length + 1,
  );
  scene.add(halo);
  const wisps = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      color: sulfur ? 0xfffcf2 : 0xffe8d7,
      map: cloud,
      transparent: true,
      depthWrite: false,
      opacity: unzen ? 0.39 : sulfur ? 0.46 : 0.31,
    }),
    plumes.length * 9,
  );
  const dots = plan.background.flatMap((id, i) =>
    id === 230 ? [{ x: i % plan.width, z: Math.floor(i / plan.width) }] : [],
  );
  const sparks = [...dots, ...Array<Point>(12).fill(altar)].map((p) => ({
    ...p,
    offset: rng.next(),
    speed: 0.28 + rng.next() * 0.4,
  }));
  const embers = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0xffb432 }),
    sparks.length,
  );
  wisps.frustumCulled = embers.frustumCulled = false;
  scene.add(wisps, embers);
  const pen = new T.Object3D();
  let lastYaw: number | undefined;
  return (t: number, yaw: number) => {
    pen.rotation.order = 'YXZ';
    pen.rotation.set(-0.81, yaw, 0);
    if (yaw !== lastYaw) {
      lastYaw = yaw;
      for (const [i, p] of seams.entries()) {
        pen.position.set(p.x, p.y, p.z);
        pen.scale.set(1.83, 1.8, 1);
        pen.updateMatrix();
        halo.setMatrixAt(i, pen.matrix);
      }
      pen.position.set(altar.x, 0.39, altar.z);
      pen.scale.set(2.6, 2.6, 1);
      pen.updateMatrix();
      halo.setMatrixAt(seams.length, pen.matrix);
      halo.instanceMatrix.needsUpdate = true;
    }
    for (const [i, p] of plumes.entries()) {
      for (let j = 0; j < 9; j++) {
        const u = (t * 0.48 + j / 9 + i * 0.26) % 1;
        const size = (0.26 + u * (unzen ? 1.37 : sulfur ? 1.05 : 0.63)) * Math.sin(u * Math.PI);
        pen.scale.set(size, size * 1.26, 1);
        pen.position.set(
          p.x + Math.sin(u * 9 + t * 2 + i) * u * 0.24 + (unzen ? -0.72 * u * u : sulfur ? 0.52 * u * u : 0),
          (p === altar ? 0.2 : 0.61) + (sulfur ? 2.04 : 1.58) * u,
          p.z + Math.cos(t + u * 7) * 0.12,
        );
        pen.updateMatrix();
        wisps.setMatrixAt(i * 9 + j, pen.matrix);
      }
    }
    wisps.instanceMatrix.needsUpdate = true;
    for (const [i, p] of sparks.entries()) {
      const u = (t * p.speed + p.offset) % 1;
      const a = (i + u) * 5.6;
      pen.position.set(p.x + 0.29 * Math.cos(a), 0.16 + u * 1.39, p.z + 0.22 * Math.sin(a));
      const r = 0.021 * Math.sin(u * Math.PI);
      pen.scale.set(r, r * 1.65, r);
      pen.updateMatrix();
      embers.setMatrixAt(i, pen.matrix);
    }
    embers.instanceMatrix.needsUpdate = true;
  };
}
