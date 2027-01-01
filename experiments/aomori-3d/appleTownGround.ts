import { finishBuild } from './finishBuild';
import * as T from 'three';
import town from '../../maps/aomori-town.json';
import { createRng } from '../../src/core/rng';
import { buildRiver } from './river';

const { width, height } = town;
const background = town.layers.find((layer) => layer.name === 'background')!.data!;
// Include the far corners of the camera frustum even from a pier or the last row of houses.
const margin = 18;
const span = width + 2 * margin;
const depth = height + 2 * margin;
const left = -margin - 0.5;

export function townRoad(x: number, z: number) {
  if (x < 0 || x >= width || z < 0) return false;
  const tile = background[Math.min(z, height - 1) * width + x];
  return tile === 5 || tile === 15;
}

export function brook(z: number) {
  return -4.65 + 1.06 * Math.sin(z * 0.36) + 0.36 * Math.sin(z * 0.77);
}

// Positive on dry land. The water shader and the sloping banks use the same shoreline.
export function shoreDistance(x: number, z: number) {
  const coast = z - 1.38 + 0.11 * Math.sin(x * 1.14) + 0.15 * Math.sin(x * 0.45);
  const river = Math.abs(x - brook(z)) - 1.42 - 0.24 * Math.sin(z * 0.65);
  return Math.min(coast, river);
}

export function groundLevel(x: number, z: number) {
  const shore = shoreDistance(x, z);
  if (shore < 0.34) return Math.max(-0.5, shore * 0.5 - 0.17);
  const outside = Math.max(0, -x - 5, x - width, z - height);
  return (
    Math.min(1, shore * 0.42) *
    Math.min(1, outside / 7) *
    (1.1 + 0.55 * Math.sin(x * 0.72 + z * 0.32) + 0.43 * Math.cos(z * 0.89))
  );
}

export function townGroundGeometry() {
  const geo = new T.PlaneGeometry(span, depth, span * 2, depth * 2);
  geo.rotateX(-Math.PI / 2);
  geo.translate((width - 1) / 2, 0, (height - 1) / 2);
  const points = geo.getAttribute('position');
  for (let i = 0; i < points.count; i++) points.setY(i, groundLevel(points.getX(i), points.getZ(i)));
  geo.computeVertexNormals();
  return geo;
}

export function townWater() {
  const scale = 6;
  const distances = new Uint8Array(span * depth * scale * scale);
  for (let j = 0; j < depth * scale; j++) {
    const z = left + (j + 0.5) / scale;
    for (let i = 0; i < span * scale; i++) {
      const shore = shoreDistance(left + (i + 0.5) / scale, z);
      distances[j * span * scale + i] = T.MathUtils.clamp((0.08 - shore) * 64, 0, 255);
    }
  }
  const coast = new T.DataTexture(distances, span * scale, depth * scale, T.RedFormat);
  coast.minFilter = coast.magFilter = T.LinearFilter;
  coast.needsUpdate = true;
  return buildRiver(coast, span, depth, margin);
}

function plaza(ctx: CanvasRenderingContext2D) {
  ctx.save();
  ctx.translate((width - 1) / 2, 13.5);
  // Inlaid terracotta and green stone, kept flush so the whole square stays walkable.
  for (const [r, color] of [
    [2.43, '#ba8059'],
    [2.35, '#ffe5af'],
    [2.05, '#bc7852'],
    [1.94, '#f2d49c'],
  ] as const) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
  }
  for (let i = 0; i < 36; i++) {
    ctx.rotate(Math.PI / 18);
    ctx.fillStyle = '#cc9668';
    ctx.fillRect(-0.02, 2.03, 0.04, 0.34);
    if (i % 3 === 0) {
      ctx.fillStyle = '#b96645';
      ctx.fillRect(0.12, 2.12, 0.13, 0.13);
    }
  }
  ctx.beginPath();
  ctx.moveTo(0, -0.69);
  ctx.bezierCurveTo(1.15, -1.27, 1.63, 0.17, 0.72, 1.06);
  ctx.bezierCurveTo(0.42, 1.35, 0.21, 1.11, 0, 1.11);
  ctx.bezierCurveTo(-0.21, 1.11, -0.42, 1.35, -0.72, 1.06);
  ctx.bezierCurveTo(-1.63, 0.17, -1.15, -1.27, 0, -0.69);
  ctx.fillStyle = '#bb5b40';
  ctx.fill();
  ctx.fillStyle = '#8e593d';
  ctx.fillRect(-0.06, -1.27, 0.12, 0.64);
  ctx.beginPath();
  ctx.ellipse(0.43, -1.21, 0.48, 0.19, -0.51, 0, 2 * Math.PI);
  ctx.fillStyle = '#698755';
  ctx.fill();
  ctx.restore();
}

function* paintTown() {
  const canvas = document.createElement('canvas');
  const unit = matchMedia('(pointer: coarse)').matches ? 28 : 44;
  canvas.width = span * unit;
  canvas.height = depth * unit;
  const ctx = canvas.getContext('2d')!;
  const rng = createRng('apple-town:paving');
  ctx.scale(unit, unit);
  ctx.translate(-left, -left);
  ctx.fillStyle = '#90bd52';
  ctx.fillRect(left, left, span, depth);
  const brushes = ['#428537', '#5d9c37', '#d1e755', '#b3d843'].map((color) => {
    const brush = document.createElement('canvas');
    brush.width = brush.height = 64;
    const pen = brush.getContext('2d')!;
    const wash = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
    wash.addColorStop(0, color + '99');
    wash.addColorStop(1, color + '00');
    pen.fillStyle = wash;
    pen.fillRect(0, 0, 64, 64);
    return brush;
  });
  for (let i = 0; i < 2100; i++) {
    if (i % 128 === 0) yield;
    const x = left + rng.next() * span;
    const z = left + rng.next() * depth;
    const r = 0.65 + rng.next() * 2.1;
    ctx.drawImage(rng.pick(brushes), x - r, z - r, 2 * r, 2 * r);
  }
  ctx.beginPath();
  ctx.moveTo(left, -1);
  for (let x = left; x < span + left; x += 0.2)
    ctx.lineTo(x, 2.72 + 0.13 * Math.sin(x * 1.7) + 0.12 * Math.cos(x * 0.83));
  ctx.lineTo(span + left, -1);
  ctx.fillStyle = '#f4d291';
  ctx.fill();
  for (let i = 0; i < 16500; i++) {
    if (i % 512 === 0) yield;
    const x = rng.next() * (width + 20) - 10,
      z = rng.next() * (height + 10);
    const r = 0.022 + rng.next() * 0.085;
    ctx.fillStyle =
      z < 2.68 ? rng.pick(['#c68a565e', '#fff1bbce']) : rng.pick(['#44873761', '#dcf77d88', '#72ab3c99']);
    ctx.beginPath();
    ctx.ellipse(x, z, r, r * 0.53, rng.next() - 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Smaller stepping stones lead along the two open lanes between the houses and the fence.
  const stones = createRng('apple-town:verges');
  for (const x of [2, width - 3]) {
    for (let z = 3; z < height - 2; z++) {
      if (townRoad(x, z)) continue;
      for (const side of [-1, 1]) {
        const px = x + side * 0.086 + 0.13 * Math.sin(z * 0.87);
        const pz = z + side * 0.235;
        const w = 0.46 + stones.next() * 0.26;
        ctx.beginPath();
        ctx.roundRect(px - w / 2, pz - 0.17, w, 0.35, [0.13, 0.09, 0.15, 0.08]);
        ctx.strokeStyle = '#817956';
        ctx.lineWidth = 0.055;
        ctx.stroke();
        ctx.fillStyle = stones.pick(['#dcc197', '#ebd4a8', '#d1b995', '#e7ca9b']);
        ctx.fill();
      }
    }
  }

  // Clip a single running bond to the entire street network. No seams across junctions.
  const mask = new Path2D();
  const edges = new Path2D();
  for (let z = 0; z < height + margin; z++) {
    for (let x = 0; x < width; x++) {
      if (!townRoad(x, z)) continue;
      mask.rect(x - 0.5, z - 0.5, 1, 1);
      for (const [dx, dz] of [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ] as const) {
        if (townRoad(x + dx, z + dz)) continue;
        edges.moveTo(x + dx * 0.5 - dz * 0.5, z + dz * 0.5 + dx * 0.5);
        edges.lineTo(x + dx * 0.5 + dz * 0.5, z + dz * 0.5 - dx * 0.5);
      }
    }
  }
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#688334';
  ctx.lineWidth = 0.32;
  ctx.stroke(edges);
  ctx.fillStyle = '#be956e';
  ctx.fill(mask);
  ctx.save();
  ctx.clip(mask);
  for (let row = 0; row < (height + margin) * 3; row++) {
    if (row % 12 === 0) yield;
    const z = row / 3 - 0.5;
    for (let x = -0.5; x < width;) {
      const w = 0.44 + rng.next() * 0.35;
      if (townRoad(Math.round(x), Math.floor(row / 3)) || townRoad(Math.round(x + w), Math.floor(row / 3))) {
        ctx.beginPath();
        ctx.roundRect(x + 0.012, z + 0.012, w - 0.024, 0.304, 0.038 + rng.next() * 0.06);
        ctx.fillStyle = rng.pick(['#ebc797', '#eac394', '#dfb789', '#efcf9f', '#f2d1a1', '#e7bf8e']);
        ctx.fill();
        ctx.fillStyle = '#ffedbd8a';
        ctx.fillRect(x + 0.08, z + 0.022, w - 0.16, 0.027);
      }
      x += w;
    }
  }
  plaza(ctx);
  ctx.restore();
  ctx.strokeStyle = '#a47752';
  ctx.lineWidth = 0.25;
  ctx.stroke(edges);
  ctx.lineCap = 'butt';
  ctx.setLineDash([0.464, 0.036]);
  ctx.strokeStyle = '#ffdaa0';
  ctx.lineWidth = 0.18;
  ctx.stroke(edges);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 2;
  return texture;
}

export function buildTownGround(...args: Parameters<typeof prepareTownGround>) {
  return finishBuild(prepareTownGround(...args));
}

export function* prepareTownGround() {
  const material = new T.MeshLambertMaterial({ map: yield* paintTown() });
  yield;
  const ground = new T.Mesh(townGroundGeometry(), material);
  ground.receiveShadow = true;
  yield;
  const river = townWater();
  return { ground, material, river };
}
