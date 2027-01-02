import { createRng, type Rng } from '../../core/rng';
import type { BackdropKind } from '../battle/pixelArt';
import { model, type Model, type Vec } from './geometry';
import type { Object3D, renderer } from './renderer';
import { bough, meadow, horizon, orchard, sky, grasses, slope } from './scenery';
import { cave, festival } from './nightGrounds';

const { sin, cos } = Math;
const foliage = ['#488b37', '#5c9d39', '#6dae47', '#8dbf40'];
const blossoms = ['#f8a2b8', '#febcd0', '#ffdae1', '#f7b0cd'];

// A spreading crown, with pale bark on the beeches and dark wood on the cherries.
function tree(m: Model, rng: Rng, x: number, y: number, z: number, size: number, cherry = false) {
  const bark = cherry ? '#6c4341' : '#92856d';
  const fork: Vec = [x + size * 0.36 * sin(x), y + size * (1.9 + 0.26 * cos(z)), z];
  const bend: Vec = [x + cos(x * 2) * size * 0.135, y + size * 0.87, z + size * 0.115];
  m.rod(bark, [x, y - 0.25, z], bend, 0.4 * size, 0.246 * size, 8);
  m.rod(bark, bend, fork, 0.252 * size, 0.19 * size, 8);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4 + z;
    m.rod(
      bark,
      [x, y + 0.61 * size, z],
      [x + 0.77 * size * cos(a), y - 0.1, z + 0.77 * size * sin(a)],
      0.21 * size,
      0.055 * size,
      6,
    );
  }
  for (let i = 0; i < 7; i++) {
    const a = 2.4 * i,
      r = (1 + rng.next()) * size;
    const tip: Vec = [x + r * cos(a), y + (3.6 + rng.next() * 1.48) * size, z + r * sin(a)];
    bough(m, bark, fork, tip, size, a);
    for (let j = 0; j < 5; j++) {
      const shade = rng.pick(cherry ? blossoms : foliage);
      const s = (0.66 + rng.next() * 0.58) * size;
      const u = tip[0] + cos(j * 2.4) * size * 0.78,
        v = tip[2] + sin(j * 2.4) * size * 0.78;
      const h = tip[1] + (0.5 - rng.next() + 0.24 * cos(j * 3 + a)) * size;
      m.ell(shade, u, h, v, s, s * 0.78, s, 0, a, 0, 8);
      for (let k = 0; k < 9; k++) {
        const t = k * 2.4,
          dx = cos(t) * s,
          dz = sin(t) * s,
          dy = sin(t * 0.41) * 0.33 * s;
        if (cherry) {
          const width = size * (0.12 + 0.058 * sin(t + a));
          m.ell(
            blossoms[k % 4]!,
            u + dx * 0.93,
            h + dy,
            v + dz * 0.93,
            width,
            width * 0.8,
            width,
            0,
            t,
            0.27,
            6,
          );
          continue;
        }
        m.face(
          shade,
          [u + dx, h + dy, v + dz],
          [u + dx * 1.14, h + dy + 0.09, v + dz * 1.14],
          [u + dx + 0.14 * sin(t), h + dy + 0.19, v + dz - 0.14 * cos(t)],
        );
      }
    }
  }
}

function grove(forest: boolean) {
  const m = model(),
    rng = createRng(forest ? 'shirakami' : 'hirosaki');
  if (forest) {
    // Stagger the trunks and leave a small sunny gap above the opponent.
    for (let row = 0; row < 3; row++) {
      for (let i = -4; i <= 4; i++) {
        const x = i * 4.6 + rng.next() * 1.8,
          z = -10 - row * 4.1 + rng.next() * 1.9;
        if (row === 0 && x > 0 && x < 7) continue;
        tree(m, rng, x, slope(x, z), z, 1.24 + rng.next() * 0.74);
      }
    }
  } else {
    for (const [x, z, size] of [
      [-10, -6, 1.23],
      [-15, -11, 1.06],
      [10, -9, 1.18],
      [12, -14, 0.83],
    ] as Vec[])
      tree(m, rng, x, slope(x, z), z, size, true);
  }
  for (let i = 0; i < (forest ? 92 : 28); i++) {
    const x = rng.next() * 34 - 17,
      z = rng.next() * 16 - 14;
    if (Math.hypot(x, z) < 8.8) continue;
    const s = 0.34 + rng.next() * 0.81;
    for (let j = 0; j < 4; j++) {
      const u = x + cos(j * 2.4) * s,
        v = z + sin(j * 2.4) * s;
      const w = (0.47 + rng.next() * 0.46) * s;
      m.ell(rng.pick(foliage), u, slope(u, v), v, w, w * 0.92, w, 0, j, 0, 7);
    }
  }
  return m;
}

type TreeFootprint = { x: number; z: number; radius: number };

// Reserve the widest low branches or roots, plus a small gap for the tilted trunks.
function rockRoom(trees: TreeFootprint[], x: number, z: number) {
  let room = Infinity;
  for (const tree of trees) room = Math.min(room, Math.hypot(x - tree.x, z - tree.z) - tree.radius - 0.12);
  return room;
}

function highlands() {
  const m = model(),
    rng = createRng('iwaki-trail');
  const trees: TreeFootprint[] = [];
  const rocks: { x: number; z: number; size: number; color: string; angle: number }[] = [];
  for (let i = 0; i < 200; i++) {
    const x = rng.next() * 36 - 18,
      z = rng.next() * 22 - 18;
    const r = Math.hypot(x, z);
    if (r < 7.8) continue;
    const s = 0.18 + rng.next() ** 2 * Math.min(2.8, (r - 7.4) * 0.42);
    const y = slope(x, z);
    // Keep the seeded order, but place rocks only after all pines are known.
    const color = rng.pick(['#8d8d84', '#797e80', '#a89c86', '#777780']);
    rocks.push({ x, z, size: s, color, angle: i });
    if (i % 8 === 0 && r > 10) {
      const h = 2.4 + rng.next() * 2.1;
      trees.push({ x, z, radius: h * 0.32 });
      m.rod('#694a39', [x, y - 0.3, z], [x + 0.21, y + h, z], 0.18, 0.06, 7);
      for (let k = 0; k < 4; k++) {
        const start = y + h * (0.2 + k * 0.18);
        m.rod(
          ['#285645', '#326952', '#448053', '#619344'][k]!,
          [x + k * 0.055, start, z],
          [x + 0.22, start + h * 0.37, z],
          h * (0.32 - k * 0.055),
          0.025,
          9,
        );
      }
    }
  }
  for (const { x, z, size, color, angle } of rocks) {
    // The distant forest starts at radius 19, with crowns reaching ~2 units inward.
    const room = Math.min(rockRoom(trees, x, z), 17 - Math.hypot(x, z));
    const s = Math.min(size, room / 1.23);
    if (s < 0.18) continue;
    m.ell(color, x, slope(x, z) - s * 0.18, z, s, s * 1.23, s * 0.87, 0.21, angle, 0.36, 6);
  }
  scatter(m, false, trees);
  return m;
}

// Low details in the foreground help convey camera motion without obscuring feet.
function scatter(m: Model, beach: boolean, trees: TreeFootprint[] = []) {
  const rng = createRng(beach ? 'seashells' : 'scree');
  for (let i = 0; i < 180; i++) {
    const x = rng.next() * 21 - 11,
      z = rng.next() * 12 - 6;
    if (Math.abs(x + 0.74 * z) < 1.25) continue;
    const y = beach ? 0 : slope(x, z);
    const s = 0.037 + rng.next() ** 2 * (beach ? 0.075 : 0.13);
    const color = beach
      ? rng.pick(['#fdf3df', '#eaad87', '#b6815d'])
      : rng.pick(['#837562', '#c9b393', '#726860']);
    if (s * 1.42 <= rockRoom(trees, x, z)) m.ell(color, x, y, z, s * 1.42, s * 0.54, s, 0, i, 0.11, 6);
    if (!beach && i % 3 === 0) {
      for (let j = -3; j <= 3; j++) {
        const u = x + j * 0.056;
        m.face(
          rng.pick(foliage),
          [u - 0.047, y - 0.06, z],
          [u + 0.047, y - 0.06, z],
          [u + 0.054 * j, y + 0.11 + rng.next() * 0.29, z + 0.064],
        );
      }
    }
  }
}

// Keep a wide, uninterrupted platform around every battle position, including
// the reserves. At the back only, the bank slopes under the surface of the water.
function waterside(lake: boolean) {
  const bank = model(),
    water = model(),
    props = model();
  const rng = createRng(lake ? 'towada' : 'tsugaru');
  const edge = (x: number) => -8.85 + 1.1 * sin(0.38 * x) + 0.28 * cos(0.96 * x);
  for (let i = -80; i < 80; i++) {
    const a = i * 0.5,
      b = a + 0.5,
      u = edge(a),
      v = edge(b);
    const dry = lake ? '#699938' : '#d4aa74',
      wet = lake ? '#947a50' : '#af8154';
    bank.face(dry, [a, 0, u + 1], [a, 0, 36], [b, 0, 36], [b, 0, v + 1]);
    bank.face(wet, [a, -0.31, u - 1], [a, 0, u + 1], [b, 0, v + 1], [b, -0.31, v - 1]);
    if (!lake) {
      const width = 0.16 + rng.next() * 0.33;
      water.face(
        '#deffff',
        [a, -0.14, u - width],
        [a, -0.14, u + 0.045],
        [b, -0.14, v + 0.045],
        [b, -0.14, v - width],
      );
    }
  }
  water.face(
    lake ? '#197fa3' : '#177dd0',
    [-73, -0.15, -76],
    [-73, -0.15, -6],
    [73, -0.15, -6],
    [73, -0.15, -76],
  );
  const treeSize = 1.18;
  const trees = (lake ? [-14, -10, 11, 14] : []).map((x) => ({
    x,
    z: edge(x) + 2,
    radius: (0.77 + 0.055) * treeSize,
  }));
  for (let i = 0; i < 115; i++) {
    const x = rng.next() * 34 - 17,
      z = edge(x) + rng.next() * 2.3;
    const s = lake ? 0.12 + rng.next() ** 3 * 0.72 : 0.045 + rng.next() ** 2 * 0.09;
    const color = rng.pick(['#b3ab91', '#817c74', '#eee2c7']);
    if (s <= rockRoom(trees, x, z)) props.ell(color, x, -0.05, z, s, s * 0.73, s * 0.86, 0, i, 0.24, 7);
    if (lake && i % 3 === 0) {
      for (let j = -3; j <= 3; j++) {
        const u = x + j * 0.093,
          h = 0.31 + rng.next() * 0.48;
        props.face(
          rng.pick(foliage),
          [u - 0.057, -0.14, z],
          [u + 0.057, -0.14, z],
          [u + j * 0.057, h, z + 0.1],
        );
      }
    }
  }
  if (lake) {
    for (const { x, z } of trees) tree(props, rng, x, 0, z, treeSize);
  } else {
    scatter(props, true);
    // A striped light on a rocky headland gives the open strait a sense of scale.
    const x = -12,
      z = -22;
    for (let i = 0; i < 24; i++) {
      const r = 0.62 + rng.next() * 1.7;
      props.ell(
        '#776f63',
        x + cos(i * 2.4) * rng.next() * 6,
        -0.14,
        z + sin(i * 2.4) * 2,
        r * 1.33,
        r * 0.85,
        r,
        0.13,
        i,
        0,
        7,
      );
    }
    for (let i = 0; i < 5; i++)
      props.rod(
        i % 2 ? '#da4738' : '#fff7db',
        [x, 1 + i, z],
        [x, 2 + i, z],
        1 - 0.078 * i,
        0.922 - 0.078 * i,
        12,
      );
    props.rod('#314e61', [x, 6, z], [x, 6.2, z], 0.96);
    props.rod('#ffd467', [x, 6.2, z], [x, 7.1, z], 0.57);
    props.rod('#b93431', [x, 7.1, z], [x, 7.75, z], 0.84, 0.046);
  }
  return { bank, water, props };
}

export function grounds(kind: BackdropKind, gpu: NonNullable<ReturnType<typeof renderer>>): Object3D[] {
  const objects: Object3D[] = [];
  const add = (mesh: Model, material = 0) => {
    objects.push({ mesh: gpu.upload(mesh), origin: [0, 0, 0], material });
  };
  if (kind === 'dungeon' || kind === 'boss') {
    const { floor, walls, lights } = kind === 'dungeon' ? cave() : festival();
    add(floor, 7);
    add(walls);
    add(lights, 4);
    return objects;
  }
  add(sky(), 5);
  if (kind !== 'beach') add(horizon(gpu.software), 3);
  if (kind === 'shore' || kind === 'beach') {
    const { bank, water, props } = waterside(kind === 'shore');
    add(bank, 7);
    add(water, 8);
    add(props);
    if (kind === 'shore') add(grasses(true, gpu.software), 6);
  } else if (kind === 'mountain') {
    add(meadow('#bd9f74'), 7);
    add(highlands());
  } else {
    if (kind === 'forest') add(meadow('#689145'), 7);
    else add(meadow(), 1);
    add(kind === 'farm' ? orchard() : grove(kind === 'forest'));
    add(grasses(false, gpu.software), 6);
  }
  return objects;
}
