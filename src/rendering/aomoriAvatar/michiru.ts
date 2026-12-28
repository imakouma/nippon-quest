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
  const wings: T.Group[] = [];
  for (const side of [-1, 1]) {
    const wing = new T.Group();
    wing.position.set(side * 0.081, 0.42, -0.102);
    root.add(wing);
    oval(wing, 0xb9c6ec, [side * 0.165, 0.105, -0.016], [0.213, 0.083, 0.025]).rotation.z = side * 0.63;
    oval(wing, sky, [side * 0.127, -0.056, -0.018], [0.151, 0.064, 0.022]).rotation.z = side * -0.47;
    wings.push(wing);
    oval(root, skin, [side * 0.063, 0.145, 0.003], [0.031, 0.094, 0.031]);
    oval(root, indigo, [side * 0.071, 0.064, 0.02], [0.045, 0.056, 0.058]);
    oval(root, cream, [side * 0.071, 0.044, 0.047], [0.044, 0.032, 0.042]);
    oval(root, skin, [side * 0.18, 0.26, 0.017], [0.036, 0.04, 0.026]);
    oval(root, violet, [side * 0.135, 0.329, 0.006], [0.048, 0.106, 0.05]).rotation.z = side * 0.53;
  }
  oval(root, violet, [0, 0.325, 0], [0.108, 0.14, 0.076]);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    oval(
      root,
      i % 2 ? sky : cream,
      [Math.sin(a) * 0.074, 0.265, Math.cos(a) * 0.061],
      [0.068, 0.125, 0.049],
    ).rotation.z = Math.sin(a) * 0.25;
  }
  oval(root, sky, [-0.025, 0.45, 0.047], [0.119, 0.042, 0.057]).rotation.z = -0.28;
  oval(root, cream, [0.032, 0.445, 0.055], [0.113, 0.044, 0.055]).rotation.z = 0.26;
  oval(root, cream, [0.061, 0.366, 0.095], [0.029, 0.094, 0.018]).rotation.z = 0.35;
  oval(root, indigo, [-0.104, 0.294, 0.076], [0.046, 0.059, 0.028]).rotation.z = -0.16;
  oval(root, 0xc7a262, [-0.105, 0.31, 0.103], [0.012, 0.012, 0.006]);
  oval(root, 0xc7a262, [0.014, 0.419, 0.123], [0.041, 0.045, 0.015]);
  oval(root, cream, [0.014, 0.419, 0.135], [0.032, 0.035, 0.008]);
  oval(root, indigo, [0.014, 0.419, 0.142], [0.009, 0.025, 0.006]).rotation.z = -0.31;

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
  face.position.set(0, 0.572, 0.007);
  root.add(face);
  for (const side of [-1, 1]) {
    const ear = oval(root, skin, [side * 0.135, 0.551, 0.053], [0.071, 0.024, 0.029]);
    ear.rotation.z = side * 0.31;
  }

  return {
    root,
    animate(seconds: number) {
      const flutter = 0.66 * Math.sin(seconds * 24);
      wings[0]!.rotation.y = flutter - 0.21;
      wings[1]!.rotation.y = -flutter + 0.21;
      face.rotation.x = -0.38;
      blink(Math.max(0, 1 - Math.abs((seconds % 4.3) - 4.08) * 13));
    },
  };
}
