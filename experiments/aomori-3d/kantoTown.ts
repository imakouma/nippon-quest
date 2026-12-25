import { Model, glass, ivory, sides, slate } from './model';

// Town markers share the original two-tile entrance. The +Z side faces the arrival tile.
const towns = {
  tokyo: { wall: 0xba6245, roof: 0x32685e, awning: 0x1c5e55 },
  kanagawa: { wall: 0xf4ddae, roof: 0x37647c, awning: 0x246992 },
  chiba: { wall: 0xffebc9, roof: 0xb64a32, awning: 0xa63a2b },
  tochigi: { wall: 0xd0be99, roof: 0x495c66, awning: 0x355981 },
  gunma: { wall: 0xc87751, roof: 0x456066, awning: 0x7e4137 },
};
export function kantoTown(region: keyof typeof towns) {
  const m = new Model();
  const { wall, roof, awning } = towns[region];
  const seaside = region === 'kanagawa' || region === 'chiba';
  const stone = 0xeed5ac;
  const base = 0x948878;
  m.box(base, 0, 0.11, 0, 4.08, 0.22, 2.42);
  m.box(wall, 0, 1.32, 0, 3.93, 2.32, 2.26);
  for (const y of [0.26, 1.39, 2.44]) m.box(stone, 0, y, 0, 4.04, 0.112, 2.37);
  for (const side of sides) {
    for (const x of [-1.88, 1.88]) {
      m.box(stone, x, 1.37, side * 1.112, 0.16, 2.23, 0.156);
      for (let i = 0; i < 9; i++) m.box(ivory, x, 0.39 + i * 0.244, side * 1.14, 0.182, 0.095, 0.122);
    }
    for (const y of [0.87, 1.924]) {
      for (const x of [-1.413, -0.78, 0, 0.78, 1.413]) {
        if (!x && y < 1) continue;
        m.box(stone, x, y, side * 1.15, 0.51, 0.77, 0.08);
        m.box(glass, x, y, side * 1.21, 0.414, 0.628, 0.04);
        m.box(0x71a4ad, x, y + 0.154, side * 1.236, 0.358, 0.23, 0.018);
        m.box(ivory, x, y, side * 1.25, 0.033, 0.655, 0.025);
        m.box(ivory, x, y - 0.35, side * 1.23, 0.56, 0.08, 0.17);
      }
      for (const z of [-0.66, 0, 0.66]) {
        m.box(stone, side * 1.981, y, z, 0.074, 0.725, 0.477);
        m.box(glass, side * 2.025, y, z, 0.03, 0.588, 0.371);
        m.box(ivory, side * 2.05, y + 0.065, z, 0.032, 0.05, 0.391);
      }
    }
    m.box(0x573928, side * 0.174, 0.775, 1.187, 0.335, 1.09, 0.121);
    m.box(0x355362, side * 0.174, 0.914, 1.255, 0.258, 0.683, 0.02);
    m.post(0x384d4e, side * 0.505, 0.79, 1.43, 0.085, 1.39);
    m.oval(0xffdb7a, side * 0.505, 1.219, 1.49, 0.146, 0.195, 0.15);
  }
  for (let i = -6; i <= 6; i++) {
    const tint = seaside && i % 2 ? ivory : awning;
    m.box(tint, i * 0.28, 1.479, 1.43, 0.281, 0.092, 0.685).rotation.x = 0.24;
    m.box(tint, i * 0.28, 1.344, 1.743, 0.281, 0.117, 0.075);
  }
  m.box(0xe8b958, 0, 1.27, 1.754, 3.68, 0.035, 0.082);
  m.box(0xceb599, 0, 0.069, 1.43, 1.22, 0.134, 0.55);
  m.box(stone, 0, 0.17, 1.31, 1.06, 0.105, 0.34);
  if (region === 'gunma') {
    // A row of north-light roof monitors like the silk workshops of the region.
    for (const x of [-1.36, 0, 1.36]) {
      m.box(glass, x + 0.53, 2.77, 0, 0.088, 0.66, 2.282);
      m.box(roof, x, 2.85, 0, 1.56, 0.134, 2.46).rotation.z = 0.441;
      for (const z of [-1.09, 0, 1.09]) m.beam(stone, [x - 0.65, 2.5, z], [x + 0.55, 3.08, z], 0.105);
    }
    m.post(0x904e39, -1.64, 3.175, -0.758, 0.32, 1.63);
    m.post(0xf1d7b6, -1.64, 3.905, -0.758, 0.37, 0.119);
  } else {
    for (const side of sides) {
      m.box(roof, 0, 2.755, 0.635 * side, 4.24, 0.184, 1.477).rotation.x = side * 0.418;
      for (let i = -9; i <= 9; i++)
        m.box(0x273f47, 0.219 * i, 2.842, 0.635 * side, 0.028, 0.046, 1.465).rotation.x = side * 0.418;
    }
    m.box(slate, 0, 3.088, 0, 4.268, 0.11, 0.134);
    m.box(wall, 0, 2.57, 1.08, 1.19, 0.598, 0.43);
    m.box(ivory, 0, 2.88, 1.09, 1.294, 0.111, 0.55);
    m.box(roof, 0, 3.0, 1.08, 1.314, 0.156, 0.564);
    const badge = m.post(0xd1973e, 0, 2.565, 1.349, 0.512, 0.106);
    badge.rotation.x = Math.PI / 2;
    m.post(ivory, 0, 2.565, 1.407, 0.404, 0.025).rotation.x = Math.PI / 2;
    m.box(slate, 0, 2.631, 1.439, 0.033, 0.156, 0.022);
    m.box(slate, 0.055, 2.561, 1.438, 0.145, 0.032, 0.022);
  }
  m.scale.set(0.52, 0.546, 0.52);
  return m;
}

export function ferryPier(seaToEast: boolean) {
  const m = new Model();
  for (let i = 0; i < 13; i++)
    m.box(i % 3 === 0 ? 0xbd804a : 0xd29b60, 0.05 + i * 0.103, 0.062, 0, 0.099, 0.105, 0.68);
  for (const side of sides)
    for (const x of [0.29, 0.884, 1.28]) {
      m.post(0x684639, x, -0.072, side * 0.321, 0.093, 0.69);
      m.post(ivory, x, 0.216, side * 0.321, 0.105, 0.076);
    }
  // Moored parallel to the shoreline. Leave the player on the map's landing square.
  const boat = new Model();
  const rim: [number, number][] = [
    [-0.32, 0.837],
    [-0.359, -0.415],
    [-0.205, -0.833],
    [0, -1.016],
    [0.205, -0.833],
    [0.359, -0.415],
    [0.32, 0.837],
  ];
  boat.deck(0xb23427, rim, -0.23, 0.219);
  boat.deck(0x194771, rim, -0.02, 0.17);
  boat.deck(ivory, rim, 0.15, 0.07);
  boat.box(ivory, 0, 0.405, 0.042, 0.58, 0.39, 0.977);
  boat.box(glass, 0, 0.485, 0.042, 0.598, 0.149, 0.988);
  boat.box(0x43849b, 0, 0.634, 0.045, 0.658, 0.087, 1.08);
  for (const side of sides) {
    for (const z of [-0.407, -0.103, 0.193, 0.489])
      boat.box(ivory, 0.304 * side, 0.492, z, 0.029, 0.163, 0.032);
    for (const z of [-0.23, 0.37])
      boat.post(0x252832, 0.348 * side, 0.133, z, 0.151, 0.055).rotation.z = Math.PI / 2;
  }
  boat.post(0xb93922, 0, 0.809, 0.34, 0.211, 0.324);
  boat.post(slate, 0, 0.972, 0.34, 0.223, 0.081);
  boat.post(ivory, 0, 0.905, -0.192, 0.037, 0.496);
  boat.box(0xf19926, 0.105, 1.066, -0.195, 0.229, 0.135, 0.02);
  boat.position.x = 1.747;
  m.add(boat);
  if (!seaToEast) m.rotation.y = Math.PI;
  return m;
}
