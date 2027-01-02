import { blossom, body, boots, face, gold, ivory, leaf, navy, sides, sprout } from './aomoriParts';
import { model, type Model, type Vec } from './geometry';
import { shape, surface } from './heroShape';

const { sin, cos, PI } = Math;
const sun = '#ff9521',
  light = '#fff8aa',
  jade = '#158a58';

// The torus is a separate volume, so even a low camera sees the hole through the halo.
function halo(m: Model, y: number, radius: number) {
  surface(
    m,
    gold,
    Array.from({ length: 9 }, (_, j) => {
      const v = (j * PI) / 4;
      return Array.from({ length: 36 }, (_, i): Vec => {
        const a = (i * PI) / 18;
        const r = radius + 0.043 * cos(v);
        return [r * sin(a), y + 0.043 * sin(v) - 0.075 * cos(a), r * cos(a)];
      });
    }),
  );
  m.ell(light, -radius * 0.65, y - 0.052, radius * 0.76 + 0.036, 0.059, 0.027, 0.025, 0, -0.68);
}

function star(m: Model, x: number, y: number, z: number, size: number) {
  for (const s of sides) {
    m.rod(light, [x, y, z], [x + s * size * 0.8, y, z], size * 0.31, 0.004, 6);
    m.rod(light, [x, y, z], [x, y + s * size, z], size * 0.31, 0.004, 6);
  }
}

// Keep the citrus family's markings on the rind, including the side facing the player.
function rind(m: Model, c: string, w: number, h: number, cy: number, pit: string) {
  const d = w * 0.92;
  const skin = body(m, c, [0, cy, 0], [w, h, d]);
  for (let i = 0; i < 48; i++) {
    const a = i * 2.4;
    const dy = 0.86 * ((i % 13) / 6 - 1);
    const r = Math.sqrt(1 - dy * dy);
    if (cos(a) > 0.58 && Math.abs(dy) < 0.52) continue;
    const s = 0.016 + 0.006 * (i % 3);
    m.ell(pit, r * w * sin(a), cy + h * dy, r * d * cos(a), s, s, s, 0, 0, 0, 8);
  }
  m.ell(
    light,
    -w * 0.47,
    cy + h * 0.53,
    skin(-w * 0.47, cy + h * 0.53),
    0.092,
    0.035,
    0.025,
    -0.53,
    -0.59,
    0.72,
  );
  return skin;
}

function lemon(solar: boolean) {
  const m = model();
  const skin = rind(m, '#ffdf28', 0.684, 0.8, 0.9, '#dc9221');
  for (const s of sides) {
    m.ell('#ffda22', 0, 0.9 + s * 0.76, 0, 0.148, 0.14, 0.143);
    m.part(13);
    m.ell('#ffce23', s * 0.638, 0.826, 0, 0.164, 0.115, 0.107, 0, 0, -s * 0.34);
    m.part(0);
  }
  if (solar) {
    // A scalloped orange sunburst behind the fruit, visible edge-on between the leaves.
    m.ell(sun, 0, 0.902, -0.255, 0.829, 0.846, 0.129);
    for (let i = 1; i < 16; i++) {
      const a = (i * PI) / 8;
      const r = i % 2 ? 0.987 : 1.099;
      const p: Vec = [0.714 * sin(a), 0.902 + 0.712 * cos(a), -0.253];
      const q: Vec = [r * sin(a), 0.902 + 0.888 * r * cos(a), -0.244];
      m.rod(i % 2 ? gold : sun, p, q, 0.156, 0.011, 9);
      m.ell(gold, q[0], q[1], q[2], 0.038, 0.04, 0.04);
    }
    m.part(7);
    sprout(m, -0.054, 1.62, -0.012, -1.14);
    blossom(m, -0.134, 1.662, 0.196, 0.184);
    m.part(0);
  } else halo(m, 1.981, 0.296);
  m.part(7);
  sprout(m, 0.044, 1.623, 0.018, 1.184);
  m.part(0);
  face(m, skin, 0.94, 0.265, 0.912);
  return m;
}

function yuzu(shining: boolean) {
  const m = model();
  boots(m, '#bb7327', 0.304, 0.872);
  const skin = rind(m, '#ffcc25', 0.772, 0.675, 0.791, '#cf8621');
  for (let i = 0; i < 13; i++) {
    const a = (i * 2 * PI) / 13;
    m.ell('#ffce25', 0.607 * sin(a), 0.791 + 0.503 * cos(a), -0.099, 0.206, 0.209, 0.238);
  }
  for (const s of sides) {
    m.part(7);
    m.ell(leaf, s * 0.095, 1.438, 0.014, 0.182, 0.066, 0.136, 0, 0, -0.19 * s);
    m.part(0);
    if (shining) {
      star(m, s * 1.038, 1.098, 0.041, 0.18);
      for (let i = 0; i < 3; i++) {
        const t = -0.49 + i * 0.28;
        m.rod(
          gold,
          [s * 0.72, 0.765 + t * 0.66, -0.101],
          [s * (i === 1 ? 1.185 : 1.039), 0.765 + t, -0.101],
          0.067,
          0.006,
        );
      }
    }
  }
  m.part(7);
  sprout(m, -0.054, 1.46, 0, -1.055);
  m.part(0);
  halo(m, 1.912, shining ? 0.614 : 0.38);
  face(m, skin, 0.835, 0.275, 1.024, shining ? 'stern' : 'smile');
  return m;
}

// Paired layers of red and orange tracing the same curved tip of the straw fire.
function flame(m: Model, x: number, y: number, z: number, size: number, lean: number) {
  for (const inner of [false, true]) {
    const w = inner ? 0.091 : 0.159;
    const h = inner ? size * 0.704 : size;
    const d = z + (inner ? 0.076 : 0) * size;
    shape(m, inner ? '#ffca27' : '#ff4e1e', [
      [x, y - 0.025, d, 0.046 * size],
      [x, y + h * 0.112, d, w * size, w * size * 0.75],
      [x + lean * h * 0.029, y + h * 0.251, d, w * size * 0.883, w * size * 0.646],
      [x + lean * h * 0.123, y + h * 0.391, d - h * 0.029, w * size * 0.465],
      [x + lean * h * 0.104, y + h * 0.541, d - h * 0.065, 0.005],
    ]);
  }
}

function bonito(blazing: boolean) {
  const m = model();
  const w = blazing ? 0.718 : 0.614;
  const skin = body(m, navy, [0, 0.878, 0], [w, 0.747, 0.571]);
  // Wrap the silver and blue skipjack bands around the belly, with a raised lateral line.
  const bands = [
    [0.18, 0.409, ivory],
    [0.478, 0.541, '#d9e2f7'],
    [0.61, 0.677, '#d9e2f7'],
    [0.682, 0.741, '#3185d7'],
  ] as const;
  for (const [lo, hi, c] of bands) {
    surface(
      m,
      c,
      Array.from({ length: 5 }, (_, j) =>
        Array.from({ length: 36 }, (_, i): Vec => {
          const a = (i * PI) / 18;
          const y = lo + ((hi - lo) * j) / 4 + 0.049 * sin(a) ** 2;
          const r = skin(0, y) / 0.571 + 0.012;
          return [w * r * sin(a), y, 0.571 * r * cos(a)];
        }),
      ),
    );
  }
  for (const s of sides) {
    const tail = blazing ? 0.728 : 0.525;
    m.part(15);
    shape(m, navy, [
      [s * tail, 0.008, -0.14, 0.018],
      [s * tail * 0.583, 0.094, -0.075, 0.134, 0.119],
      [s * 0.183, 0.18, 0.008, 0.191, 0.157],
      [s * 0.131, 0.33, 0.018, 0.108],
    ]);
    m.part(0);
    if (blazing) {
      flame(m, s * 0.64, 1.202, -0.16, 0.777, s);
      flame(m, s * 0.48, 1.422, -0.093, 0.924, s);
    }
    flame(m, s * 0.219, 1.508, -0.052, blazing ? 1.016 : 0.688, s);
    m.part(5);
    shape(
      m,
      '#2674d2',
      [
        [s * w * 0.813, 0.798, 0.021, 0.078],
        [s * (w + 0.032), 0.733, 0.044, 0.159, 0.107],
        [s * (w + 0.206), 0.787, 0.056, 0.095, 0.069],
        [s * (w + (blazing ? 0.407 : 0.32)), 0.917, 0.014, 0.006],
      ],
      true,
    );
    m.part(0);
  }
  flame(m, 0, 1.495, 0.032, blazing ? 1.299 : 1.093, 0.61);
  face(m, skin, 1.044, 0.255, 0.98, blazing ? 'stern' : 'smile');
  return m;
}

function muscat(gem: boolean) {
  const m = model();
  const c = gem ? '#30d89e' : '#a0db3e';
  const shade = gem ? jade : '#59b737';
  const berry = (x: number, y: number, z: number, r: number) => {
    m.ell(c, x, y, z, r, r * 1.07, r, 0, 0, 0, gem ? 8 : 16);
    m.ell(
      light,
      x - r * 0.38,
      y + r * 0.49,
      z + r * 0.79,
      r * 0.233,
      r * 0.119,
      r * 0.094,
      -0.52,
      -0.41,
      0.59,
      8,
    );
  };
  berry(0, 0.187, 0, 0.176);
  for (let j = 0; j < 3; j++) {
    const count = 3 + j * 2;
    for (let i = 0; i < count; i++) {
      const a = ((i + 0.5) * 2 * PI) / count;
      const r = 0.222 + 0.121 * j;
      berry(r * sin(a), 0.461 + j * 0.312, r * cos(a) - 0.096, 0.218 + j * 0.017);
    }
  }
  for (const s of sides) {
    berry(s * 0.542, 1.334, 0.001, 0.237);
    if (gem || s < 0) {
      m.part(7);
      sprout(m, 0, 1.611, 0.018, s * 1.137);
      m.ell(shade, s * 0.409, 1.789, 0, 0.257, 0.103, 0.098, 0, 0, -s * 0.31);
      m.part(0);
    }
    if (gem) star(m, s * 0.822, 0.888, 0.153, 0.135);
  }
  m.part(7);
  m.rod('#80532d', [0, 1.373, -0.003], [0.02, 1.795, 0.002], 0.068, 0.046);
  m.part(0);
  const skin = body(m, c, [0, 1.232, 0.288], [0.465, 0.448, 0.425]);
  face(m, skin, 1.285, 0.189, 0.726);
  halo(m, 2.054, gem ? 0.517 : 0.321);
  if (gem) star(m, 0.383, 1.982, 0.239, 0.112);
  return m;
}

export function westInland(id: string): Model | undefined {
  switch (id) {
    case 'hiroshima-setolemon':
      return lemon(false);
    case 'hiroshima-taiyo-lemon':
      return lemon(true);
    case 'kochi-yuzupika':
      return yuzu(false);
    case 'kochi-kagayaki-yuzu':
      return yuzu(true);
    case 'kochi-aburikatsuo':
      return bonito(false);
    case 'kochi-homura-katsuo':
      return bonito(true);
    case 'okayama-muscatton':
      return muscat(false);
    case 'okayama-emeraldou':
      return muscat(true);
  }
}
