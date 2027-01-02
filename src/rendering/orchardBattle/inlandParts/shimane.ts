import {
  band,
  body,
  crown,
  eye,
  face,
  flame,
  glint,
  model,
  p,
  shape,
  sides,
  sprout,
  twinHead,
  horn,
  type Builders,
  PI,
  cos,
  sin,
} from './parts';

function sunset() {
  const m = model();
  const skin = body(m, p.beige, [0, 0.689, 0], [0.68, 0.455, 0.602]);
  face(m, skin, 0.686, 0.264, 0.988, 'stern');
  for (const s of sides) {
    const y = 0.689 + s * 0.391;
    m.ell(p.night, 0, y, -0.126, 0.829, 0.342, 0.737, -s * 0.192);
    band(m, p.silver, y - 0.09 * s, 0.813, 0.692, 0.036, 0, -0.096);
    for (let j = 1; j <= 3; j++)
      band(
        m,
        s > 0 ? p.apricot : p.tan,
        y + s * 0.095 * j,
        0.842 - j * j * 0.034,
        0.756 - j * j * 0.028,
        0.038,
        0,
        -0.094,
      );
    glint(m, s * 0.879, 1.352, 0.064, 0.099);
  }
  m.ell(p.gold, 0, 1.445, -0.044, 0.273, 0.117, 0.276);
  band(m, p.orange, 1.37, 0.484, 0.391, 0.052);
  return m;
}
function soba(stack: boolean) {
  const m = model(),
    n = stack ? 5 : 3,
    t = 0.241 * n;
  for (let i = 0; i < n; i++) {
    const y = 0.053 + i * 0.241;
    m.rod(p.brick, [0, y, 0], [0, y + 0.24, 0], 0.691, 0.75, 32);
    band(m, p.red, y + 0.125, 0.724, 0.724, 0.089);
  }
  const y = t - 0.126;
  face(m, (x) => Math.sqrt(0.815 ** 2 - x * x), y, 0.277, 0.987, stack ? 'stern' : 'smile');
  m.ell(p.brown, 0, t + 0.054, 0, 0.716, 0.173, 0.72);
  for (let i = 0; i < 9; i++) {
    const a = (PI * i) / 4.5;
    band(m, p.tan, t + 0.156, 0.234, 0.225, 0.043, 0.404 * sin(a), 0.397 * cos(a));
  }
  for (const s of sides) {
    m.part(13);
    m.ell(p.brick, 0.756 * s, y - 0.191, 0, 0.159, 0.107, 0.132, 0, 0, -s * 0.419);
    m.part(0);
    m.rod(p.hairBrown, [s * 0.238, t + 0.066, -0.033], [s * 0.769, t + 0.626, -0.174], 0.03, 0.041);
    sprout(m, s * 0.214, t + 0.211, 0.143, 0.494 * s);
  }
  if (stack) {
    m.ell(p.cream, 0, t + 0.211, 0, 0.253, 0.153, 0.258);
    m.ell(p.orange, 0, t + 0.313, 0, 0.137, 0.076, 0.165);
  }
  return m;
}

function castleBird(fort: boolean) {
  const m = model();
  m.ell(p.cloud, 0, 0.584, -0.243, 0.548, 0.49, 0.544);
  body(m, p.white, [0, 0.52, 0], [0.541, 0.415, 0.484], 0.656);
  const skin = body(m, p.tan, [0, 0.974, 0], [0.579, 0.412, 0.516], 0.638);
  face(m, skin, 0.913, 0.211, 0.888, fort ? 'stern' : 'smile');
  m.rod(p.bark, [0, 0.801, 0.486], [0, 0.765, 0.725], 0.096, 0.009, 5);
  for (const s of sides) {
    m.ell(p.yellow, s * 0.21, 0.095, 0.094, 0.14, 0.072, 0.19);
    for (let i = 0; i < 3; i++)
      m.ell(
        i === 1 ? p.cream : p.white,
        s * (0.545 + 0.076 * i),
        0.621 + i * 0.064,
        -0.098,
        0.132,
        0.366,
        0.202,
        0,
        0,
        -s * (fort ? 0.482 : 1.014),
      );
    m.ell(p.slate, 0.204 * s, 0.49, -0.671, 0.149, 0.129, 0.365, 0.424, s * 0.371);
    if (fort) m.ell(p.tan, s * 0.543, 1.085, -0.082, 0.139, 0.408, 0.222, 0, 0, -s * 0.587);
  }
  for (let i = 0; i < (fort ? 3 : 2); i++) {
    const y = 1.217 + i * 0.173,
      r = 0.602 - i * 0.124;
    m.rod(i === 1 ? p.slate : p.night, [0, y, 0], [0, y + 0.14, 0], r, r - 0.205, 8);
    m.rod(p.cloud, [0, y + 0.115, 0], [0, y + 0.18, 0], r - 0.212, r - 0.212, 8);
  }
  if (fort) {
    body(m, p.night, [0, 0.467, 0.441], [0.422, 0.112, 0.057], 0.278);
    for (let i = -1; i <= 1; i++) m.ell(p.cream, i * 0.176, 0.466, 0.508, 0.044, 0.042, 0.01);
  }
  for (const s of sides) horn(m, 0.094 * s, fort ? 1.682 : 1.499, 0, s * 0.462);
  return m;
}

function candle(big: boolean) {
  const m = model();
  for (const s of sides) {
    const x = 0.466 * s;
    twinHead(m, p.night, x, 0.829, 0.394, 0.494, 0.365, big);
    m.rod(p.slate, [x, 0.218, 0], [x, 0.712, 0], 0.12, 0.25, 7);
    for (const k of sides) m.ell(p.gray, x + 0.174 * k, 0.157, 0, 0.138, 0.224, 0.169, 0, 0, k * 0.572);
    m.rod(p.hairBlack, [x, 1.195, 0], [x, 1.405, 0], 0.094, 0.049);
    flame(m, x, 1.309, 0, big ? 0.946 : 0.656);
    if (big) for (const k of sides) flame(m, x + 0.122 * k, 1.328, -0.044, 0.526);
  }
  return m;
}
function orochi(awakened: boolean) {
  const m = model();
  band(m, p.forest, 0.268, 0.611, 0.445, 0.267);
  m.ell(p.green, 0, 0.203, -0.14, 0.837, 0.215, 0.522);
  for (let j = 0; j < 15; j++) {
    const a = (j * 2 * PI) / 15;
    m.ell(awakened ? p.orange : p.leaf, 0.815 * sin(a), 0.305, 0.649 * cos(a), 0.074, 0.084, 0.063);
  }
  for (const i of [-1, 0, 1]) {
    const x = i * 0.723,
      y = i === 0 ? 1.714 : 1.257,
      w = i === 0 ? 0.387 : 0.3;
    shape(m, awakened ? p.leaf : p.green, [
      [i * 0.334, 0.294, 0, 0.231],
      [x * 0.79, 0.62, -0.141, 0.184],
      [x, 0.946, -0.091, 0.168],
      [x, y, -0.016, 0.192],
    ]);
    if (!i) for (let j = 0; j < 6; j++) m.ell(p.cream, 0, 0.624 + j * 0.131, 0.111, 0.124, 0.059, 0.066);
    body(m, p.green, [x, y, 0], [w, w * 0.857, w * 0.937], 0.619);
    body(m, p.red, [x, y - 0.153, w * 0.677], [w * 0.824, 0.084, 0.133], 0.548);
    for (const s of sides) {
      eye(m, x + s * w * 0.526, y + 0.047, w * 0.858, 0.75);
      horn(m, x + s * 0.151, y + 0.171, -0.007, s * 0.475);
      m.rod(
        p.cream,
        [x + 0.105 * s, y - 0.097, w * 0.677 + 0.111],
        [x + 0.105 * s, y - 0.196, w * 0.677 + 0.111],
        0.025,
        0.002,
        8,
      );
      if (awakened) flame(m, x + 0.287 * s, y + 0.363, -0.076, i ? 0.5 : 0.625);
    }
  }
  crown(m, 2.023, 0.22);
  return m;
}
export const shimane: Builders = {
  'shimane-yuhi-shijimi': sunset,
  'shimane-warigon': () => soba(false),
  'shimane-warigo-tower': () => soba(true),
  'shimane-chidorin': () => castleBird(false),
  'shimane-tenshu-chidori': () => castleBird(true),
  'shimane-rosokun': () => candle(false),
  'shimane-oohi-rosoku': () => candle(true),
  'shimane-boss-kagura-orochi': () => orochi(false),
  'shimane-boss-kagura-orochi.p0': () => orochi(true),
};
