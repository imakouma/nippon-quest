import { createRng } from '../../core/rng';
import { model, type Vec } from './geometry';

const { sin, cos, PI } = Math;
const circle = (a: number, r: number, y: number): Vec => [sin(a) * r, y, cos(a) * r];

export function cave() {
  const floor = model(),
    walls = model(),
    lights = model(),
    rng = createRng('aomori-grotto');
  floor.face('#646a81', [-32, 0, -32], [-32, 0, 32], [32, 0, 32], [32, 0, -32]);
  // The dark inner dome closes the gaps between jagged layers of rock.
  lights.ell('#1b213a', 0, 0, 0, 22, 17, 22, 0, 0, 0, 24);
  for (let i = 0; i < 64; i++) {
    const angle = (i * PI) / 32,
      radius = 14 + rng.next() * 2.1;
    const [x, , z] = circle(angle, radius, 0);
    const stone = rng.pick(['#3f405c', '#4b506c', '#524f6c', '#343952']);
    const height = 4 + rng.next() * 5.8;
    walls.rod(stone, [x, -1, z], [x * 0.93, height, z * 0.93], 2.4, 1.2, 6);
    walls.rod(stone, [x * 0.7, 5 + rng.next() * 6, z * 0.7], [x, 13, z], 0.03, 3.5, 6);
    for (let k = 0; k < 4; k++) {
      const [u, , v] = circle(angle + k * 0.029, radius - 2 - rng.next() * 2.3, 0);
      const r = 0.41 + rng.next() * 1.42;
      walls.ell(stone, u, 0.18 * r, v, r, r * (0.44 + rng.next()), r * 0.8, 0, angle, k * 0.18, 7);
    }
  }
  // Two-tone faceted clusters frame the clearing, leaving the battle lane open.
  for (const [x, z] of [
    [-10, -4],
    [-7, -9],
    [-2, -11],
    [6, -9],
    [10, -5],
    [12, -1],
  ] as const) {
    for (let j = -2; j <= 2; j++) {
      const u = x + j * 0.48,
        h = 2.4 + rng.next() * 1.6 - Math.abs(j) * 0.73;
      const tip: Vec = [u + j * 0.44, h, z];
      const face = (i: number, upper: boolean): Vec => {
        const a = (i * PI) / 3;
        return [u + 0.39 * cos(a) + (upper ? j * 0.31 : 0), upper ? h * 0.71 : -0.23, z + 0.39 * sin(a)];
      };
      for (let k = 0; k < 6; k++) {
        const a = face(k, true),
          b = face(k + 1, true);
        lights.face(k % 2 ? '#448ecc' : '#326eaf', face(k, false), face(k + 1, false), b, a);
        lights.face(k % 2 ? '#98eafa' : '#5cbada', a, b, tip);
      }
    }
  }
  return { floor, walls, lights };
}

export function festival() {
  const floor = model(),
    walls = model(),
    lights = model(),
    rng = createRng('nebuta-evening');
  // Warm timber and gold trim recall the wooden festival floats.
  for (let i = -34; i < 34; i++) {
    const z = i * 0.61;
    const wood = rng.pick(['#865348', '#89584a', '#905849', '#8b5347']);
    floor.face(wood, [-32, 0, z], [-32, 0, z + 0.591], [32, 0, z + 0.591], [32, 0, z]);
    floor.face('#593d41', [-32, 0, z + 0.591], [-32, 0, z + 0.61], [32, 0, z + 0.61], [32, 0, z + 0.591]);
  }
  lights.ell('#292354', 0, 0, 0, 26, 22, 26, 0, 0, 0, 32);
  for (let i = 0; i < 160; i++) {
    const angle = PI * (0.5 + rng.next()),
      h = 3.8 + rng.next() * 10;
    const [x, , z] = circle(angle, 18, h);
    lights.ell('#ffe7ac', x, h, z, 0.034, 0.034, 0.034, 0, 0, 0, 4);
  }
  for (let i = 0; i < 52; i++) {
    const [x, , z] = circle((i * PI) / 26, 21, 0);
    walls.ell('#292a41', x, 0.2, z, 3.7, 2 + rng.next() * 2.8, 3.4, 0, i, 0, 8);
  }
  const red = '#ac3327',
    ink = '#382937';
  for (const side of [-1, 1]) {
    const start = side < 0 ? -8 : 0.4;
    const end = start + side * 13;
    for (const h of [0.42, 1.15]) walls.rod(red, [start, h, -12.8], [end, h, -12.8], 0.096, 0.096, 7);
    for (let i = 1; i <= 6; i++) {
      const x = start + side * 2 * i;
      walls.rod(red, [x, 0, -12.8], [x, 1.34, -12.8], 0.14, 0.14, 7);
      walls.ell('#eaa441', x, 1.4, -12.8, 0.19, 0.17, 0.19, 0, 0, 0, 7);
    }
  }
  for (const x of [-8, 0.4]) {
    walls.rod(red, [x, 0, -13], [x, 7.4, -13], 0.39, 0.33);
    walls.rod(ink, [x, 0, -13], [x, 0.88, -13], 0.49);
    walls.rod('#f4b451', [x, 6.95, -13], [x, 7.36, -13], 0.45);
  }
  for (const y of [5.73, 7.55]) {
    walls.rod(red, [-9.65, y, -13], [2.05, y, -13], 0.31, 0.31, 8);
  }
  const roof = (i: number): Vec => [-3.8 + i, 7.92 + 0.014 * i * i, -13];
  for (let i = -7; i < 7; i++) walls.rod(ink, roof(i), roof(i + 1), 0.39, 0.39, 8);
  for (let j = -2; j <= 2; j++) {
    const x = j * 8,
      z = -10.8 + Math.abs(j) * 1.46;
    const height = j === 0 ? 4.75 : 5.7;
    if (j !== 0) walls.rod(ink, [x, 0, z], [x, height + 0.18, z], 0.14);
    if (j === 2) break;
    const endZ = -10.8 + Math.abs(j + 1) * 1.46;
    const point = (i: number): Vec => [
      x + i,
      height + ((j === -1 ? -0.95 : j === 0 ? 0.95 : 0) * i) / 8 - 0.91 * sin((i * PI) / 8),
      z + ((endZ - z) * i) / 8,
    ];
    for (let i = 0; i < 8; i++) {
      const a = point(i);
      walls.rod(ink, a, point(i + 1), 0.034, 0.034, 5);
      const [u, h, v] = a;
      lights.ell(i % 2 ? '#ff9b40' : '#ff5839', u, h - 0.52, v, 0.32, 0.46, 0.32, 0, 0, 0, 12);
      for (const y of [h - 0.12, h - 0.92]) walls.rod(ink, [u, y - 0.06, v], [u, y + 0.06, v], 0.19);
      for (const y of [h - 0.68, h - 0.36])
        lights.rod('#ffcc65', [u, y - 0.022, v], [u, y + 0.022, v], 0.312);
    }
  }
  return { floor, walls, lights };
}
