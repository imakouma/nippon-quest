import { model } from './geometry';

export function kagurabi() {
  const m = model();
  const coat = '#ed5333';
  const vermilion = '#d93b25';
  const cream = '#ffdfad';
  const milk = '#fff0cc';
  const paw = '#443540';
  const ink = '#331d24';

  // A raised spiral on a rounded lock. The azimuth is the outward normal.
  function curl(x: number, y: number, z: number, r: number, a: number, hand = 1) {
    const nx = Math.sin(a);
    const nz = Math.cos(a);
    m.ell(cream, x, y, z, r, r, r * 0.79, 0, a);
    function point(t: number): [number, number, number] {
      const angle = hand * (t * 5.9 - 0.6);
      const radial = 0.06 + 0.72 * t;
      const u = r * radial * Math.cos(angle);
      const v = r * radial * Math.sin(angle);
      const w = r * (0.76 - radial * radial * 0.55);
      return [x + u * nz + w * nx, y + v, z - u * nx + w * nz];
    }
    m.ell(milk, ...point(0), r * 0.21, r * 0.21, r * 0.21, 0, 0, 0, 9);
    for (let i = 0; i < 12; i++) {
      const width = r * (0.21 + i * 0.008);
      m.rod(milk, point(i / 12), point((i + 1) / 12), width, width + r * 0.008, 9);
    }
    m.ell(milk, ...point(1), r * 0.3, r * 0.3, r * 0.3, 0, 0, 0, 9);
  }

  m.ell(coat, 0, 0.69, -0.07, 0.461, 0.431, 0.8);
  m.ell(vermilion, 0, 0.69, 0.37, 0.47, 0.48, 0.46);
  for (const s of [-1, 1]) {
    for (const front of [false, true]) {
      const x = s * (front ? 0.325 : 0.35);
      const z = front ? 0.46 : -0.575;
      m.ell(coat, x, front ? 0.53 : 0.61, z, 0.243, front ? 0.375 : 0.333, 0.277, front ? -0.19 : 0.26);
      m.ell(vermilion, x, 0.322, z - 0.035, 0.206, 0.254, 0.207, front ? -0.25 : 0.38);
      m.ell(paw, x, 0.115, z, 0.213, 0.115, 0.218);
      for (const toe of [-1, 0, 1]) {
        m.ell('#513e40', x + toe * 0.126, 0.105, z + (toe === 0 ? 0.168 : 0.135), 0.098, 0.106, 0.118);
      }
      const h = front ? 0.472 : 0.681;
      m.ell(cream, x + s * 0.198, h + 0.108, z + 0.047, 0.06, 0.113, 0.065, 0.54);
      curl(x + s * 0.219, h, z, front ? 0.123 : 0.143, s * 1.63, s);
    }
  }

  m.part(1);
  // Fluffy collar and small charcoal locks under the ears.
  m.ell(cream, 0, 0.916, 0.54, 0.555, 0.322, 0.515);
  for (const s of [-1, 1]) {
    m.ell(paw, s * 0.404, 0.92, 0.305, 0.2, 0.175, 0.235);
    m.ell(paw, s * 0.498, 0.878, 0.239, 0.115, 0.115, 0.131);
    curl(s * 0.324, 1.106, 0.135, 0.19, s * 2.54, s);
    curl(s * 0.49, 1.111, 0.394, 0.2, s * 1.77, -s);
    curl(s * 0.469, 1.017, 0.69, 0.196, s * 1.16, s);
    curl(s * 0.283, 0.908, 0.88, 0.18, s * 0.61, -s);
  }
  curl(0, 1.135, 0.084, 0.174, Math.PI);
  m.ell(milk, 0, 0.823, 0.916, 0.175, 0.167, 0.162);

  // Rounded head, floppy ears, brows, and a little double-lobed muzzle.
  m.ell(coat, 0, 1.327, 0.586, 0.525, 0.47, 0.488, 0, 0, 0, 22);
  m.ell(vermilion, 0, 1.691, 0.419, 0.143, 0.132, 0.218, 0.32);
  m.ell(cream, 0, 1.758, 0.616, 0.105, 0.096, 0.18, 0.36);
  for (const s of [-1, 1]) {
    m.ell(vermilion, s * 0.415, 1.602, 0.453, 0.189, 0.132, 0.216, 0.26, 0, -s * 0.35);
    m.part(2);
    m.ell(coat, s * 0.553, 1.449, 0.328, 0.159, 0.31, 0.217, 0.71, -s * 0.08, s * 0.49);
    m.ell(vermilion, s * 0.611, 1.324, 0.194, 0.161, 0.164, 0.2, 0.58);
    m.part(1);
    curl(s * 0.221, 1.571, 0.941, 0.113, s * 0.396, s);
    m.ell(milk, s * 0.119, 1.622, 0.954, 0.076, 0.082, 0.067);
    m.ell(ink, s * 0.264, 1.338, 1.006, 0.109, 0.145, 0.044, 0, s * 0.5);
    m.ell('#fff7d7', s * 0.263, 1.326, 1.018, 0.105, 0.132, 0.043, 0, s * 0.5);
    m.ell('#a74716', s * 0.246, 1.327, 1.047, 0.085, 0.116, 0.034, 0, s * 0.46);
    m.ell(ink, s * 0.237, 1.348, 1.063, 0.073, 0.092, 0.029, 0, s * 0.46);
    m.ell('#fffdf0', s * 0.226 - 0.023, 1.39, 1.091, 0.026, 0.033, 0.017);
    m.ell('#ff9272', s * 0.365, 1.194, 0.908, 0.086, 0.039, 0.031, 0, s * 0.81);
  }
  m.ell(ink, 0, 1.041, 1.048, 0.215, 0.11, 0.107);
  m.ell('#ff8372', 0, 0.994, 1.149, 0.095, 0.089, 0.074, -0.3);
  for (const s of [-1, 1]) {
    m.rod(milk, [s * 0.16, 1.1, 1.134], [s * 0.146, 1.021, 1.147], 0.041, 0.006);
    m.ell('#f2633f', s * 0.099, 1.152, 1.087, 0.153, 0.097, 0.135);
  }
  m.ell(ink, 0, 1.222, 1.217, 0.105, 0.069, 0.069);
  m.ell('#bb8980', -0.027, 1.253, 1.271, 0.032, 0.013, 0.011);

  m.part(3);
  // Tail unfurls into two golden locks with an asymmetric flame above.
  m.ell(vermilion, 0, 0.948, -0.797, 0.169, 0.36, 0.181, -0.603);
  m.ell(coat, 0, 1.126, -0.944, 0.235, 0.244, 0.228);
  for (const s of [-1, 1]) {
    curl(s * 0.161, 1.232, -0.976, 0.225, s * 2.161, s);
  }
  curl(0, 1.208, -1.136, 0.159, Math.PI);
  m.part(4);
  m.ell('#ff681b', 0, 1.561, -0.969, 0.26, 0.275, 0.237);
  m.ell('#ff8120', -0.042, 1.721, -0.965, 0.168, 0.25, 0.155, 0.16, 0, -0.26);
  m.rod('#ff8e24', [-0.058, 1.809, -0.946], [0.117, 2.035, -0.886], 0.128, 0.005);
  for (const s of [-1, 1]) {
    m.rod('#ff7620', [s * 0.164, 1.572, -0.965], [s * 0.28, 1.824, -1.006], 0.101, 0.008);
    m.ell('#ffba2a', s * 0.122, 1.54, -0.981, 0.16, 0.217, 0.172, 0.11, 0, -s * 0.183);
    m.ell('#ffe970', s * 0.161, 1.502, -1.035, 0.126, 0.144, 0.126);
  }
  m.ell('#ffb52b', 0, 1.561, -1.11, 0.189, 0.209, 0.135);
  m.ell('#fff28a', 0, 1.508, -1.177, 0.13, 0.145, 0.091);
  return m;
}
