import * as T from 'three';
import { createRng } from '../../src/core/rng';
import { riverCenter } from './walk';

const upper = 1.805;
const pool = -0.245;
const lip = -4.75;

// Paint both maps once. The current runs in world coordinates, independently of the tile grid.
function flowMap(vertical: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const rng = createRng(vertical ? 'rapids' : 'current');
  ctx.fillStyle = vertical ? '#afdfef' : '#bee8f2';
  ctx.fillRect(0, 0, 512, 512);
  ctx.lineCap = 'round';
  for (let i = 0; i < (vertical ? 160 : 330); i++) {
    const x = rng.next() * 512;
    const y = rng.next() * 512;
    const length = (vertical ? 170 : 62) * (0.15 + rng.next() ** 2);
    ctx.lineWidth = 1 + rng.next() ** 3 * (vertical ? 13 : 4);
    ctx.strokeStyle = rng.pick(['#ffffff77', '#ffffff44', '#ffffffcc', '#3a9bb225']);
    const bend = rng.next() * 5;
    for (const offset of [0, -512]) {
      ctx.beginPath();
      if (vertical) {
        ctx.moveTo(x, y + offset);
        ctx.lineTo(x + 2, y + length + offset);
      } else {
        ctx.moveTo(x + offset, y);
        ctx.bezierCurveTo(
          x + length * 0.3 + offset,
          y + bend,
          x + length * 0.7 + offset,
          y - bend,
          x + length + offset,
          y,
        );
      }
      ctx.stroke();
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

function waterSurface(map: T.Texture) {
  const positions: number[] = [];
  const colors: number[] = [];
  const uv: number[] = [];
  const indices: number[] = [];
  const deep = new T.Color(0x107fa9);
  const shallows = new T.Color(0x4bf3d9);
  const edge = new T.Color(0xd0ffdb);
  const color = new T.Color();

  // Distance to a bank must include the short cross-stream faces at every bend.
  const banks: T.Box2[] = [];
  for (let row = -21; row <= 21; row++) {
    for (const side of [-1, 1]) {
      const x = riverCenter(row) + side * 1.5;
      const next = riverCenter(row + 1) + side * 1.5;
      banks.push(new T.Box2(new T.Vector2(x, row - 0.5), new T.Vector2(x, row + 0.5)));
      if (x !== next)
        banks.push(
          new T.Box2(
            new T.Vector2(Math.min(x, next), row + 0.5),
            new T.Vector2(Math.max(x, next), row + 0.5),
          ),
        );
    }
  }
  const point = new T.Vector2();
  const columns = 24;
  const rows = 6;
  for (let row = -21; row <= 21; row++) {
    const y = row < -4 ? upper : pool;
    const nearby = banks.filter((bank) => Math.abs(row - bank.min.y) <= 2.5);
    const offset = positions.length / 3;
    for (let j = 0; j <= rows; j++) {
      const z = row - 0.5 + (j / rows) * (row === -5 ? 0.75 : 1);
      for (let i = 0; i <= columns; i++) {
        const x = riverCenter(row) - 1.5 + (3 * i) / columns;
        point.set(x, z);
        let distance = 1.5;
        for (const bank of nearby) distance = Math.min(distance, bank.distanceToPoint(point));
        const eddies = 0.09 * Math.sin(5 * x + 2 * z) + 0.06 * Math.cos(7 * z - x);
        color.copy(shallows).lerp(deep, T.MathUtils.smoothstep(distance + eddies, 0.03, 1.25));
        color.lerp(edge, 0.85 * Math.max(0, 1 - distance / 0.16));
        if (y === pool) color.lerp(shallows, Math.max(0, 1 - Math.abs(z + 4.1) / 1.55));
        positions.push(x, y, z);
        colors.push(color.r, color.g, color.b);
        uv.push(x / 4, -z / 4);
        if (i === columns || j === rows) continue;
        const n = offset + j * (columns + 1) + i;
        indices.push(n, n + columns + 1, n + 1, n + 1, n + columns + 1, n + columns + 2);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  const mesh = new T.Mesh(geometry, new T.MeshLambertMaterial({ map, vertexColors: true }));
  mesh.receiveShadow = true;
  return mesh;
}

function waterfall(map: T.Texture) {
  // A small backward return on both edges keeps the sheet anchored to the cliff in side views.
  const path = new T.CatmullRomCurve3([
    new T.Vector3(0, upper, lip),
    new T.Vector3(0, upper + 0.012, -4.52),
    new T.Vector3(0, upper - 0.065, -4.32),
    new T.Vector3(0, upper - 0.27, -4.2),
    new T.Vector3(0, 0.55, -4.11),
    new T.Vector3(0, pool - 0.05, -4.03),
  ]);
  const geometry = new T.PlaneGeometry(3, 1, 80, 24);
  const positions = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  const colors: number[] = [];
  const tint = new T.Color();
  const turquoise = new T.Color(0x92f4f5);
  const foam = new T.Color(0xf3ffff);
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const t = 1 - uv.getY(i);
    const p = path.getPointAt(t);
    const flute = 0.5 + 0.31 * Math.sin(x * 16) + 0.19 * Math.sin(x * 29);
    const side = T.MathUtils.smoothstep(Math.abs(x), 1.38, 1.5);
    const z = p.z + Math.min(1, t * 6) * (0.087 * flute - side * 0.55);
    positions.setXYZ(i, 4 + x, p.y, z);
    const white = Math.max(0, 1 - Math.abs(t - 0.14) * 10, 1 - (1 - t) * 3, side * 0.7);
    tint.set(0x35bbd8).lerp(turquoise, flute).lerp(foam, white);
    colors.push(tint.r, tint.g, tint.b);
    uv.setY(i, 1 - Math.sqrt(t + 0.04) + 0.04 * flute);
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  return new T.Mesh(geometry, new T.MeshBasicMaterial({ map, vertexColors: true, side: T.DoubleSide }));
}

export function buildRiver() {
  const group = new T.Group();
  const water = flowMap(false);
  const cascade = flowMap(true);
  group.add(waterSurface(water), waterfall(cascade));

  const rng = createRng('mist');
  const foam = new T.InstancedMesh(
    new T.SphereGeometry(0.5, 8, 6),
    new T.MeshLambertMaterial({ emissive: 0x526875 }),
    82,
  );
  const pen = new T.Object3D();
  const bubbles = Array.from({ length: foam.count }, (_, i) => {
    foam.setColorAt(i, new T.Color(rng.pick([0xffffff, 0xb7f3fb, 0xdbfffe])));
    return {
      x: 2.6 + rng.next() * 2.8,
      z: -4.13 + rng.next() * 0.29,
      phase: rng.next(),
      size: 0.15 + rng.next() * 0.32,
    };
  });
  const arcGeometry = new T.RingGeometry(0.95, 1, 28, 1, 0.22, Math.PI - 0.44);
  const ripples = Array.from({ length: 7 }, (_, i) => {
    const ring = new T.Mesh(
      arcGeometry,
      new T.MeshBasicMaterial({ color: 0xc6ffff, transparent: true, depthWrite: false, side: T.DoubleSide }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(2.95 + (i % 4) * 0.66, pool + 0.012, -3.96);
    return ring;
  });
  const glints = new T.InstancedMesh(
    new T.CircleGeometry(1, 4),
    new T.MeshBasicMaterial({ color: 0xe2fffe }),
    48,
  );
  glints.frustumCulled = false;
  const flecks = Array.from({ length: glints.count }, () => {
    const z = rng.next() * 21 - 11;
    const x = riverCenter(Math.round(z)) + (rng.next() - 0.5) * 2.42;
    return { x, z, phase: rng.next(), speed: 0.3 + rng.next() * 0.45 };
  });
  group.add(foam, glints, ...ripples);
  function animate(seconds: number) {
    water.offset.y = seconds * 0.102;
    water.offset.x = Math.sin(seconds * 0.82) * 0.016;
    cascade.offset.y = seconds * 1.11;
    pen.rotation.x = 0;
    bubbles.forEach(({ x, z, phase, size }, i) => {
      if (i < 46) {
        const pulse = Math.sin(seconds * 4.8 + phase * 2 * Math.PI);
        pen.position.set(x, pool + 0.04 + pulse * 0.037, z);
        pen.scale.set(size * 1.19, size * (0.69 + 0.1 * pulse), size);
      } else {
        const arc = (seconds * 1.46 + phase) % 1;
        pen.position.set(x, pool + arc * (1 - arc) * size * 4.7, z + arc * 0.68);
        pen.scale.setScalar(0.082 * (1 - arc));
      }
      pen.updateMatrix();
      foam.setMatrixAt(i, pen.matrix);
    });
    foam.instanceMatrix.needsUpdate = true;
    pen.rotation.x = -Math.PI / 2;
    flecks.forEach(({ x, z, phase, speed }, i) => {
      const age = (seconds * speed + phase) % 1;
      const size = 0.15 * Math.sin(age * Math.PI) ** 3;
      const downstream = z + (age - 0.5) * 0.35;
      pen.position.set(x, (downstream < lip ? upper : pool) + 0.013, downstream);
      pen.scale.set(size, size * 0.22, 1);
      pen.updateMatrix();
      glints.setMatrixAt(i, pen.matrix);
    });
    glints.instanceMatrix.needsUpdate = true;
    ripples.forEach((ring, i) => {
      const age = (seconds * 0.63 + i / 7) % 1;
      ring.scale.set(0.12 + age * 0.55, 0.2 + age * 0.93, 1);
      ring.material.opacity = 0.73 * Math.sin(age * Math.PI);
    });
  }
  return { group, animate };
}
