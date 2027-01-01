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
  // A soft rim follows the surface normal as the camera turns. Each instance is a volume.
  function vapor(color: number, opacity: number, glow = false) {
    return new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: glow ? T.AdditiveBlending : T.NormalBlending,
      uniforms: { tint: { value: new T.Color(color) }, density: { value: opacity } },
      vertexShader: `
        varying float coverage;
        varying float shade;
        void main() {
          mat3 basis = mat3(instanceMatrix);
          vec3 n = normalize(normalMatrix * (basis * (normal / max(vec3(0.00001),
            vec3(dot(basis[0], basis[0]), dot(basis[1], basis[1]), dot(basis[2], basis[2]))))));
          coverage = max(0., n.z);
          shade = 0.85 + 0.15 * n.y;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `
        uniform vec3 tint;
        uniform float density;
        varying float coverage;
        varying float shade;
        void main() {
          gl_FragColor = vec4(tint * shade, density * pow(coverage, 2.8));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
  }
  const puff = new T.IcosahedronGeometry(0.5, 2);
  const halo = new T.InstancedMesh(puff, vapor(0xff5315, 0.42, true), seams.length + 1);
  const wisps = new T.InstancedMesh(
    puff,
    vapor(sulfur ? 0xfffcf2 : 0xffe8d7, unzen ? 0.39 : sulfur ? 0.46 : 0.31),
    plumes.length * 9,
  );
  wisps.name = 'volcanic-steam';
  const fire = new T.PointLight(0xff7728, 2.4, 4.8, 1.7);
  fire.position.set(altar.x, 1, altar.z);
  scene.add(halo, fire);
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
  for (const [i, p] of [...seams, { x: altar.x, y: 0.39, z: altar.z }].entries()) {
    pen.position.set(p.x, p.y, p.z);
    pen.scale.setScalar(i === seams.length ? 2.6 : 1.83);
    pen.updateMatrix();
    halo.setMatrixAt(i, pen.matrix);
  }
  return (t: number) => {
    fire.intensity = 2.4 + 0.23 * Math.sin(t * 3.2);
    for (const [i, p] of plumes.entries()) {
      for (let j = 0; j < 9; j++) {
        const u = (t * 0.48 + j / 9 + i * 0.26) % 1;
        const size = (0.26 + u * (unzen ? 1.37 : sulfur ? 1.05 : 0.63)) * Math.sin(u * Math.PI);
        pen.scale.set(size, size * 1.26, size * 0.87);
        pen.rotation.z = 0.28 * Math.sin(u * 9 + i);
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
    pen.rotation.z = 0;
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
