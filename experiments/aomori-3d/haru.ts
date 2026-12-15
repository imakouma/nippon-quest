import * as T from 'three';
import { createFace } from './face';
import { createOutfit } from './outfit';

// Retain the sheet's original scale (275 units per tile) for the head and coat.
export function createHaru() {
  const root = new T.Group();
  root.scale.setScalar(1 / 275);
  const outfit = createOutfit(root);
  const { face, blink } = createFace();
  face.position.set(0, 429, 0);
  outfit.torso.add(face);
  function animate(elapsedSeconds: number, walkPhase: number, moving: boolean) {
    const stride = moving ? Math.sin(walkPhase) : 0;
    const breath = Math.sin(elapsedSeconds * 2.7);
    outfit.animate(stride, moving ? 9 * stride ** 2 : 2 * breath);
    outfit.torso.rotation.y = 0.07 * stride;
    face.rotation.x = -0.46 + (moving ? 0.04 * stride ** 2 : 0.016 * breath);
    face.rotation.z = 0.036 * stride;
    blink(Math.max(0, 1 - Math.abs((elapsedSeconds % 3.9) - 3.65) * 13));
  }
  animate(0, 0, false);
  return { root, animate };
}
