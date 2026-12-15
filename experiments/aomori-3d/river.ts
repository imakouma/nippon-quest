import * as T from 'three';
import { createRng } from '../../src/core/rng';
import { riverCenter } from './walk';

function streamTexture(falls: boolean) {
  const rng = createRng('apple-river');
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const water = ctx.createLinearGradient(0, 0, 256, 0);
  water.addColorStop(0, falls ? '#86efef' : '#94ead0');
  water.addColorStop(0.19, falls ? '#5ce2eb' : '#34d3ce');
  water.addColorStop(0.54, falls ? '#37c5eb' : '#18b7cc');
  water.addColorStop(0.87, falls ? '#63dfef' : '#31cad0');
  water.addColorStop(1, falls ? '#baf9ff' : '#94ead0');
  ctx.fillStyle = water;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 130; i++) {
    const x = rng.int(0, 256),
      y = rng.int(0, 256);
    ctx.fillStyle = rng.pick(['#ffffff57', '#d4ffff7a', '#0067b220', '#ffffff25']);
    const w = falls ? rng.int(1, 7) : rng.int(4, 25),
      h = falls ? rng.int(8, 104) : rng.int(1, 4);
    for (const offset of [0, -256]) {
      ctx.beginPath();
      ctx.roundRect(x, y + offset, w, h, 2);
      ctx.fill();
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.wrapT = T.RepeatWrapping;
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

export function buildRiver() {
  const group = new T.Group();
  const water = streamTexture(false),
    cascade = streamTexture(true);
  const sheet = new T.PlaneGeometry(3, 1);
  sheet.rotateX(-Math.PI / 2);
  const pool = new T.MeshLambertMaterial({ map: water });
  for (let z = -21; z <= 21; z++) {
    const mesh = new T.Mesh(sheet, pool);
    mesh.position.set(riverCenter(z), z <= -5 ? 1.805 : -0.245, z);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  const drop = new T.Mesh(new T.PlaneGeometry(3, 2.06), new T.MeshBasicMaterial({ map: cascade }));
  drop.position.set(4, 0.78, -4.493);
  group.add(drop);
  const rng = createRng('mist');
  const foam = new T.InstancedMesh(
    new T.SphereGeometry(0.5, 9, 6),
    new T.MeshBasicMaterial({ color: 0xe7fffb }),
    85,
  );
  group.add(foam);
  const pen = new T.Object3D();
  const bubbles = Array.from({ length: foam.count }, () => ({
    x: 2.55 + rng.next() * 2.9,
    z: -4.45 + rng.next() * 0.55,
    phase: rng.next() * 6.28,
    size: 0.16 + rng.next() * 0.39,
  }));
  function animate(seconds: number) {
    water.offset.y = seconds * 0.32;
    cascade.offset.y = seconds * 1.34;
    bubbles.forEach(({ x, z, phase, size }, i) => {
      if (i < 50) {
        pen.position.set(x, -0.206 + Math.sin(seconds * 4 + phase) * 0.061, z);
        pen.scale.set(size, size * 0.82, size);
      } else {
        const arc = (seconds * 1.35 + phase) % 1;
        pen.position.set(x, -0.17 + arc * (1 - arc) * size * 4, z + arc * 0.61);
        pen.scale.setScalar(0.072 * (1 - arc));
      }
      pen.updateMatrix();
      foam.setMatrixAt(i, pen.matrix);
    });
    foam.instanceMatrix.needsUpdate = true;
  }
  return { group, animate };
}
