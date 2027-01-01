import * as T from 'three';
import { createFace } from './face';

export function createMichiru() {
  const root = new T.Group();
  const ball = new T.SphereGeometry(1, 20, 14);
  const materials = new Map<number, T.MeshStandardMaterial>();
  function oval(
    parent: T.Group,
    color: number,
    at: [number, number, number],
    size: [number, number, number],
  ) {
    let material = materials.get(color);
    if (!material) {
      material = new T.MeshStandardMaterial({ color, roughness: 0.84 });
      materials.set(color, material);
    }
    const mesh = new T.Mesh(ball, material);
    mesh.position.set(...at);
    mesh.scale.set(...size);
    parent.add(mesh);
    return mesh;
  }

  const cream = 0xf1e4d1;
  const violet = 0x655a90;
  const indigo = 0x494261;
  const sky = 0xa5b5df;
  const skin = 0xffcbac;
  function joint(parent: T.Group, name: string, x: number, y: number, z = 0) {
    const pivot = new T.Group();
    pivot.name = name;
    pivot.position.set(x, y, z);
    parent.add(pivot);
    return pivot;
  }

  // The field and story cameras own root. Bank the body around the wing roots.
  const body = joint(root, 'body', 0, 0.42);
  const costume = joint(body, 'costume', 0, -0.42);
  const limbs = [-1, 1].map((side) => {
    const name = side > 0 ? 'left' : 'right';
    const wing = joint(costume, name + 'Wing', side * 0.081, 0.42, -0.102);
    oval(wing, 0xb9c6ec, [side * 0.165, 0.105, -0.016], [0.213, 0.083, 0.025]).rotation.z = side * 0.63;
    oval(wing, sky, [side * 0.127, -0.056, -0.018], [0.151, 0.064, 0.022]).rotation.z = side * -0.47;
    const hip = joint(costume, name + 'Hip', side * 0.063, 0.222);
    const knee = joint(hip, name + 'Knee', 0, -0.075);
    const ankle = joint(knee, name + 'Ankle', side * 0.008, -0.069, 0.008);
    oval(hip, skin, [0, -0.036, 0], [0.033, 0.061, 0.033]);
    oval(knee, skin, [0, -0.033, 0.003], [0.03, 0.057, 0.03]);
    oval(ankle, indigo, [0, -0.014, 0.012], [0.045, 0.056, 0.058]);
    oval(ankle, cream, [0, -0.034, 0.039], [0.044, 0.032, 0.042]);

    const shoulder = joint(costume, name + 'Shoulder', side * 0.098, 0.397, 0.006);
    const elbow = joint(shoulder, name + 'Elbow', side * 0.041, -0.068);
    const wrist = joint(elbow, name + 'Wrist', side * 0.033, -0.051, 0.009);
    oval(shoulder, violet, [side * 0.02, -0.033, 0], [0.048, 0.072, 0.05]).rotation.z = side * 0.53;
    oval(elbow, violet, [side * 0.015, -0.024, 0], [0.045, 0.056, 0.047]).rotation.z = side * 0.53;
    oval(wrist, skin, [side * 0.008, -0.018, 0.002], [0.036, 0.04, 0.026]);
    return { side, wing, hip, knee, ankle, shoulder, elbow, wrist };
  });
  oval(costume, violet, [0, 0.325, 0], [0.108, 0.14, 0.076]);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    oval(
      costume,
      i % 2 ? sky : cream,
      [Math.sin(a) * 0.074, 0.265, Math.cos(a) * 0.061],
      [0.068, 0.125, 0.049],
    ).rotation.z = Math.sin(a) * 0.25;
  }
  oval(costume, sky, [-0.025, 0.45, 0.047], [0.119, 0.042, 0.057]).rotation.z = -0.28;
  oval(costume, cream, [0.032, 0.445, 0.055], [0.113, 0.044, 0.055]).rotation.z = 0.26;
  oval(costume, cream, [0.061, 0.366, 0.095], [0.029, 0.094, 0.018]).rotation.z = 0.35;
  oval(costume, indigo, [-0.104, 0.294, 0.076], [0.046, 0.059, 0.028]).rotation.z = -0.16;
  oval(costume, 0xc7a262, [-0.105, 0.31, 0.103], [0.012, 0.012, 0.006]);
  oval(costume, 0xc7a262, [0.014, 0.419, 0.123], [0.041, 0.045, 0.015]);
  oval(costume, cream, [0.014, 0.419, 0.135], [0.032, 0.035, 0.008]);
  oval(costume, indigo, [0.014, 0.419, 0.142], [0.009, 0.025, 0.006]).rotation.z = -0.31;

  const { face, blink } = createFace({
    skin: '#ffcbac',
    hair: '#52476f',
    hairStyle: 3,
    isMichiru: true,
    eyes: 0,
    iris: '#9875bc',
    jaw: 1,
  });
  const headScale = 0.00154;
  face.scale.setScalar(headScale);
  const head = joint(costume, 'head', 0, 0.572, 0.007);
  head.add(face);
  face.rotation.x = -0.38;
  for (const side of [-1, 1]) {
    const ear = oval(head, skin, [side * 0.135, -0.021, 0.046], [0.071, 0.024, 0.029]);
    ear.rotation.z = side * 0.31;
  }

  let last = 0,
    speed = 0,
    bank = 0;
  return {
    root,
    animate(seconds: number, moving = false, reduced = false, turn = 0) {
      const dt = T.MathUtils.clamp(seconds - last, 0, 0.08);
      last = seconds;
      const t = reduced ? 0 : seconds;
      speed = reduced ? 0 : T.MathUtils.damp(speed, moving ? 1 : 0, 10, dt);
      bank = reduced ? 0 : T.MathUtils.damp(bank, T.MathUtils.clamp(turn, -1, 1), 12, dt);
      const drift = Math.sin(t * 3.1);
      const flutter = (0.66 + 0.16 * speed) * Math.sin(t * 24);
      const gesture = (1 - speed) * T.MathUtils.smoothstep(Math.sin(t * 1.3), 0.52, 1);
      body.rotation.set(0.22 * speed + 0.022 * drift, 0, -0.24 * bank);
      head.rotation.set(-0.15 * speed + 0.05 * gesture, 0.18 * bank, 0.11 * bank - 0.044 * drift);
      for (const { side, wing, hip, knee, ankle, shoulder, elbow, wrist } of limbs) {
        const signal = side < 0 ? gesture : 0;
        wing.rotation.set(0.045 * speed, side * (0.21 - flutter), side * 0.055 * drift);
        hip.rotation.x = -0.09 + speed * 0.21 + side * 0.14 * drift;
        knee.rotation.x = 0.28 + 0.54 * speed + side * 0.12 * Math.sin(t * 3.1 - 0.6);
        ankle.rotation.x = 0.12 + 0.22 * speed - side * 0.075 * drift;
        shoulder.rotation.set(
          0.44 * speed - 0.61 * signal,
          0,
          side * (0.08 * drift + 0.24 * speed + 0.36 * signal),
        );
        elbow.rotation.x = -0.14 - 0.22 * speed - 0.93 * signal;
        wrist.rotation.set(-0.12 * speed, 0, side * (0.09 * drift + signal * 0.37 * Math.sin(t * 13)));
      }
      blink(Math.max(0, 1 - Math.abs((t % 4.3) - 4.08) * 13));
    },
  };
}
