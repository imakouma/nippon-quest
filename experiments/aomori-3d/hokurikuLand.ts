import { CylinderGeometry, ConeGeometry, DodecahedronGeometry, IcosahedronGeometry } from 'three';
import { Model, glass, ivory, sides, slate } from './model';

const snow = 0xf7fbff;
const blue = 0x469fbc;
const ridge = new ConeGeometry(0.5, 1, 7);
const boulder = new DodecahedronGeometry(0.5);
const jagged = new IcosahedronGeometry(0.5);
const column = new CylinderGeometry(0.5, 0.5, 1, 6);

export function alps(kind: 'oyama' | 'hakusan' | 'myoko' | 'kureha' | 'summit') {
  const m = new Model();
  const distant = kind === 'kureha',
    shrine = kind === 'summit';
  m.oval(0x65964f, 0, 0.068, 0, 5.06, 0.287, 2.706);
  // Model the near and far ranges separately, with snow caps sharing each peak's inclination.
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.622,
      z = i % 2 ? -0.343 : -0.761;
    const peak = kind === 'hakusan' ? 4 : kind === 'myoko' ? 2 : 3;
    const h = (2.601 - 0.335 * Math.abs(i - peak) + 0.241 * Math.cos(i * 2.14)) * (distant ? 0.579 : 1);
    const w = 2.27 - (i % 2) * 0.188;
    const tilt = 0.173 * Math.sin(i * 4.17);
    const yaw = i * 0.83;
    const rock = m.part(ridge, i % 2 ? 0x52697b : 0x617e8f, x, h * 0.5, z, w, h, 1.716);
    rock.rotation.set(0, yaw, tilt, 'ZYX');
    const t = kind === 'myoko' ? 0.271 : 0.431;
    const cap = m.part(
      ridge,
      i % 2 ? snow : 0xdceff7,
      x - h * (1 - t) * 0.5 * Math.sin(tilt),
      h * 0.5 + h * (1 - t) * 0.5 * Math.cos(tilt),
      z,
      w * t * 1.046,
      h * t * 1.019,
      1.788 * t,
    );
    cap.rotation.copy(rock.rotation);
  }
  if (distant) {
    for (let i = -4; i <= 4; i++) {
      m.box(i % 2 ? 0xd4bf58 : 0x92b653, i * 0.471, 0.23, 0.652, 0.448, 0.12, 0.861);
      m.box(ivory, i * 0.45, 0.401, 0.216, 0.294, 0.284 + 0.14 * Math.cos(i), 0.272);
    }
  } else {
    for (let i = 0; i < 14; i++) {
      const x = (i - 6.5) * 0.305,
        z = 0.342 + 0.237 * Math.cos(i * 3.42);
      m.part(jagged, i % 3 === 1 ? 0x457761 : 0x63874e, x, 0.28, z, 1.194, 0.816 + 0.27 * Math.sin(i), 1.297);
    }
  }
  if (shrine) {
    m.box(0x847c74, 0, 0.732, 0.654, 1.64, 1.235, 0.919);
    m.box(0xcd713d, 0, 1.565, 0.665, 1.384, 0.697, 0.817);
    for (const s of sides) {
      m.box(slate, 0, 2.012, 0.675 + s * 0.308, 1.696, 0.114, 0.799).rotation.x = s * 0.52;
      m.box(0x432d28, 0.254 * s, 1.526, 1.081, 0.328, 0.596, 0.053);
    }
  }
  return m;
}

export function snowCorridor() {
  const m = new Model();
  m.box(0x67757f, 0, 0.044, 0, 3.58, 0.088, 3.735);
  for (const s of sides) {
    for (let i = 0; i < 9; i++) {
      const z = (i - 4) * 0.412,
        x = 1.167 * s + 0.203 * Math.sin(1.62 * z);
      const h = 1.961 + 0.262 * Math.sin(i * 0.793 + s) + 0.19 * Math.cos(i * 1.31);
      m.box(0xb8d7ee, x, h * 0.5, z, 1.204, h, 0.455);
      m.box(snow, x + s * 0.052, h - 0.066, z, 1.256, 0.226, 0.48);
      m.box(0xe0edf6, x - s * 0.013, h * 0.743, z, 1.219, 0.38, 0.449);
      m.box(0x889faf, x - s * 0.013, 0.178, z, 1.212, 0.158, 0.444);
      if (i % 2 === 0) m.box(ivory, x - s * 0.717, 0.096, z, 0.061, 0.019, 0.28);
    }
  }
  return m;
}

// Vertical basalt prisms above a shelf of wave-worn rock, with a cleft in the sea arch.
export function cliffs(kind: 'tojinbo' | 'kiyotsu' | 'arch' | 'ship' | 'reef' | 'twin' | 'jade' | 'split') {
  const m = new Model();
  const split = kind === 'split',
    jade = kind === 'jade',
    gorge = kind === 'kiyotsu';
  const base = split ? 0x599046 : gorge ? 0x32727c : 0x3194b6;
  m.oval(base, 0, 0.061, 0, 5.1, 0.178, 2.563);
  if (kind === 'tojinbo' || gorge) {
    for (let row = 0; row < 4; row++)
      for (let i = 0; i < 11; i++) {
        const x = (i - 5) * 0.384 + (row % 2) * 0.193,
          z = row * 0.439 - 0.883;
        const h = 0.513 + (3 - row) * 0.421 + 0.23 * Math.sin(i * 2.171 + row) + 0.164 * Math.cos(i);
        const c = gorge ? [0x53636d, 0x778287, 0x364e61] : [0x917862, 0x7e6f64, 0xaa9072];
        m.part(column, c[(i * 7 + row) % 3]!, x, h * 0.5, z, 0.483, h, 0.514);
        if (row === 0) m.part(column, gorge ? 0x588340 : 0x998e77, x, h, z, 0.491, 0.109, 0.524);
      }
  } else if (kind === 'ship') {
    for (let i = 0; i < 7; i++) {
      const h = 1.28 + 1.124 * Math.sin(((i + 0.24) * Math.PI) / 7.7);
      m.part(column, 0xb29d81, (i - 3) * 0.363, h * 0.481, 0, 0.683, h, 0.964 + 0.961 * Math.sin(i * 0.48));
      m.part(boulder, 0x548445, (i - 3) * 0.363, h, 0.03, 0.841, 0.456, 1.217);
    }
  } else if (kind === 'arch') {
    for (let i = 0; i <= 14; i++) {
      const a = (i * Math.PI) / 14;
      m.part(
        boulder,
        i % 2 ? 0x9a8874 : 0x7d796a,
        1.395 * Math.cos(a),
        0.382 + 1.312 * Math.sin(a),
        0.066 * Math.sin(i * 1.592),
        0.947,
        0.923,
        1.006,
      );
    }
  } else {
    const count = kind === 'twin' || split ? 2 : 9;
    for (let i = 0; i < count; i++) {
      const x = count === 2 ? (i - 0.5) * (split ? 1.76 : 2.341) : (i - 4) * 0.451;
      const z = 0.327 * Math.cos(i * 2.39);
      const w = count === 2 ? 2.294 : 0.758 + 0.497 * Math.sin(i * 0.798) ** 2;
      const h = count === 2 ? (split ? 2.427 : 1.817) - i * 0.339 : 0.462 + 0.837 * Math.cos(i * 0.75) ** 2;
      m.part(
        split ? jagged : boulder,
        jade ? (i % 2 ? 0x498974 : 0x86caae) : i % 2 ? 0x7c766a : 0x938874,
        x,
        0.462 * h,
        z,
        w,
        h * 1.258,
        w * 0.768,
      ).rotation.z = split ? i * 0.412 - 0.203 : 0;
      if (!jade) m.oval(0x538044, x, h * 0.798, z, w * 0.767, 0.411, w * 0.532);
    }
  }
  if (!split)
    for (let i = -3; i <= 3; i++)
      m.oval(0xa3dee0, i * 0.472, 0.172, 0.936 + 0.109 * Math.sin(i), 0.417, 0.018, 0.131);
  return m;
}

export function terraces(seaside: boolean) {
  const m = new Model();
  m.box(seaside ? blue : 0x617739, 0, 0.079, 0, 4.894, 0.155, 2.709);
  for (let i = 0; i < 6; i++) {
    const z = 0.765 - 0.335 * i;
    const w = 4.559 - i * 0.297;
    const x = 0.383 * Math.sin(i * 0.896);
    const h = 0.244 + 0.167 * i;
    for (let j = 0; j < 4; j++) {
      const slope = 0.157 * Math.cos((i + j) * 0.748);
      const px = x + (j - 1.5) * w * 0.25;
      const pz = z + 0.144 * Math.sin(j * 1.216 + i * 0.31);
      m.box(0x8b7443, px, h * 0.5, pz, w * 0.269, h, 0.546).rotation.y = slope;
      m.box(
        i % 3 === 1 ? 0xd9c44c : seaside ? 0x85ba45 : 0x61ad6e,
        px,
        h,
        pz,
        w * 0.245,
        0.068,
        0.417,
      ).rotation.y = slope;
    }
  }
  return m;
}

export function goldMine(kind: 'mill' | 'adit' | 'tunnel') {
  const m = new Model();
  if (kind === 'mill') {
    for (let i = 0; i < 4; i++) {
      const z = 0.972 - i * 0.614,
        y = 0.443 * i;
      m.box(0x676d65, 0, y * 0.5 + 0.031, z, 4.63 - i * 0.35, y + 0.172, 0.733);
      m.box(0x61854d, 0, y + 0.149, z, 4.58 - i * 0.35, 0.138, 0.733);
      for (let j = -3; j <= 3; j++)
        m.box(0x8f947c, j * (0.652 - i * 0.051), y + 0.427, z, 0.133, 0.559, 0.213);
      m.box(0xaaa994, 0, y + 0.731, z, 4.076 - i * 0.301, 0.141, 0.287);
    }
    m.post(0xb2724b, -1.99, 1.501, -1.092, 0.265, 3.002);
  } else {
    const gorge = kind === 'tunnel';
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 0.462;
      const h = 1.45 + 0.731 * Math.cos(x * 1.7) + 0.096 * Math.sin(i * 3.2);
      m.part(column, i % 2 ? 0x777368 : 0x605950, x, h * 0.5, -0.338, 0.714, h, 1.81);
      m.oval(0x568743, x, h, -0.448, 0.751, 0.47, 1.063);
    }
    m.box(0x262529, 0, 0.716, 0.576, 1.522, 1.431, 0.219);
    m.post(0x262529, 0, 1.376, 0.578, 1.507, 0.216).rotation.x = Math.PI / 2;
    for (let j = 0; j <= 14; j++) {
      const a = (Math.PI * j) / 14;
      m.box(
        0x938c78,
        0.816 * Math.cos(a),
        1.385 + 0.769 * Math.sin(a),
        0.662,
        0.191,
        0.252,
        0.363,
      ).rotation.z = a;
    }
    for (const s of sides) {
      m.box(0x998873, 0.817 * s, 0.72, 0.674, 0.21, 1.449, 0.384);
      m.box(0xecad65, 0.568 * s, 1.071, 0.724, 0.123, 0.244, 0.139);
      if (!gorge) m.box(slate, 0.259 * s, 0.072, 1.021, 0.078, 0.089, 1.15);
    }
    if (gorge) m.oval(0x47889a, 0, 0.034, 1.044, 2.589, 0.093, 1.266);
    else m.box(0xa0754b, 0, 0.023, 1.14, 0.99, 0.043, 1.128);
  }
  return m;
}

export function ibises() {
  const m = new Model();
  m.oval(0x6aa34f, 0, 0.056, 0, 4.733, 0.277, 2.26);
  m.oval(blue, 0, 0.178, 0.33, 3.042, 0.089, 1.502);
  for (const x of [-1.654, 1.654])
    for (const z of [-0.741, 0.322]) m.post(0x71614d, x, 0.801, z, 0.162, 1.554);
  m.box(0xbda073, 0, 1.266, -0.693, 3.291, 0.524, 0.196);
  m.box(glass, 0, 1.533, -0.666, 3.209, 0.197, 0.223);
  m.box(0x465448, 0, 1.771, -0.235, 3.988, 0.166, 1.447).rotation.x = -0.09;
  for (const s of sides) {
    const x = s * 0.745,
      z = 0.484 + s * 0.183;
    for (const dx of sides) m.post(0xb65042, x + dx * 0.072, 0.422, z, 0.035, 0.416);
    m.oval(ivory, x, 0.682, z, 0.871, 0.381, 0.393);
    m.oval(0xffbaad, x + 0.066, 0.66, z + 0.091, 0.64, 0.302, 0.286);
    m.beam(ivory, [x - 0.234, 0.731, z], [x - 0.316, 1.115, z], 0.174);
    m.oval(ivory, x - 0.33, 1.148, z, 0.349, 0.273, 0.24);
    m.oval(0xde533c, x - 0.441, 1.159, z + 0.052, 0.192, 0.161, 0.169);
    m.beam(0x413733, [x - 0.51, 1.132, z], [x - 0.831, 1.029, z], 0.056);
  }
  return m;
}
