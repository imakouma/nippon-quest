import { Model, glass, ivory, sides, slate } from './model';

// Low clapboard visitor lodge. Leave the clock face of the next landmark visible.
export function sapporoLodge() {
  const m = new Model();
  const teal = 0x176259,
    copper = 0x368377,
    pine = 0x18514f,
    wood = 0x914630;
  m.box(0x827769, 0, 0.13, 0, 4.42, 0.26, 2.12);
  m.box(0xf5d6a2, 0, 0.95, 0, 4.22, 1.56, 2);
  for (const side of sides) {
    for (let row = 0; row < 9; row++) {
      const tint = row % 3 === 0 ? 0xd7b482 : 0xe1bc90;
      m.box(tint, 0, 0.3 + row * 0.164, side * 1.009, 4.21, 0.028, 0.028);
      m.box(tint, side * 2.114, 0.3 + row * 0.164, 0, 0.028, 0.028, 2);
    }
    // A shallow folded metal roof and a white fascia under its edge.
    const slope = side * 0.45;
    m.box(ivory, 0, 1.984, side * 0.61, 4.74, 0.14, 1.45).rotation.x = slope;
    m.box(teal, 0, 2.079, side * 0.61, 4.84, 0.12, 1.47).rotation.x = slope;
    for (let j = -8; j <= 8; j++)
      m.box(copper, j * 0.294, 2.155, side * 0.61, 0.032, 0.045, 1.48).rotation.x = slope;
    m.box(pine, 0, 1.813, side * 1.285, 4.9, 0.1, 0.1);
    for (const end of sides) {
      m.box(ivory, side * 2.075, 1, end * 1.016, 0.122, 1.53, 0.125);
      const x = side * 1.31;
      m.box(pine, x, 1.02, end * 1.044, 1.046, 1.067, 0.092);
      m.box(glass, x, 1.02, end * 1.097, 0.876, 0.93, 0.045);
      m.box(0x79b5c9, x, 1.21, end * 1.126, 0.823, 0.437, 0.028);
      for (const dx of [-0.14, 0.14]) m.box(ivory, x + dx, 1.019, end * 1.151, 0.042, 0.936, 0.035);
      m.box(ivory, x, 1.068, end * 1.156, 0.923, 0.049, 0.035);
      m.box(ivory, x, 0.52, end * 1.167, 1.114, 0.096, 0.204);
    }
    // The gable infill steps in under the metal seams.
    for (let r = 0; r < 7; r++) m.box(ivory, side * 2.11, 1.76 + r * 0.08, 0, 0.104, 0.095, 2.21 - r * 0.307);
    m.box(wood, side * 0.225, 0.87, 1.05, 0.441, 1.32, 0.117);
    m.box(0x83b5bc, side * 0.224, 1.165, 1.118, 0.29, 0.49, 0.037);
    m.box(0xffdb87, side * 0.071, 0.82, 1.15, 0.036, 0.16, 0.05);
    m.box(ivory, side * 0.62, 0.89, 1.396, 0.124, 1.395, 0.124);
    m.box(teal, side * 0.62, 0.34, 1.396, 0.172, 0.32, 0.172);
    m.box(0x77533e, side * 1.3, 0.455, 1.27, 1.12, 0.21, 0.28);
    for (let j = -3; j <= 3; j++) {
      const x = side * 1.3 + j * 0.143;
      m.oval(0x527f37, x, 0.607, 1.29, 0.237, 0.209, 0.227);
      m.oval(j % 2 ? 0xb485f7 : 0xfff4d5, x, 0.694, 1.35, 0.135, 0.143, 0.112);
    }
  }
  m.box(copper, 0, 2.5, 0, 4.9, 0.131, 0.146);
  m.box(ivory, 0, 1.58, 1.345, 1.55, 0.11, 0.73);
  m.box(teal, 0, 1.69, 1.36, 1.62, 0.139, 0.83).rotation.x = 0.174;
  m.box(0xae9c8a, 0, 0.127, 1.421, 1.5, 0.253, 0.97);
  m.box(0xc8b8a5, 0, 0.06, 1.976, 1.61, 0.12, 0.232);
  for (let i = 0; i < 6; i++)
    m.box(i % 2 ? 0x914730 : 0xb65940, 1.55, 2.357 + i * 0.132, -0.344, 0.422, 0.134, 0.445);
  m.box(slate, 1.55, 3.097, -0.344, 0.514, 0.139, 0.54);
  return m;
}
