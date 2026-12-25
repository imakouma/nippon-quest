import * as T from 'three';
import { heroLook, type HeroAppearance } from '../../src/rendering/characters';
import { HERO_IRIS_COLORS } from '../../src/rendering/heroHighDetail';
import { createFace } from './face';
import { createOutfit } from './outfit';

// Retain the sheet's original scale (275 units per tile) for the head and coat.
export function createHaru(appearance?: HeroAppearance) {
  const root = new T.Group();
  root.scale.setScalar(1 / 275);
  const look = appearance && heroLook(appearance);
  const outfit = createOutfit(root, look?.skin, look?.top);
  const { face, blink } = createFace(
    look && {
      skin: look.skin,
      hair: look.hair,
      cap: look.cap ?? undefined,
      hairStyle: look.hairStyle ?? 0,
      eyes: look.eyes ?? 0,
      iris: HERO_IRIS_COLORS[look.eyeColor ?? 0] ?? HERO_IRIS_COLORS[0],
      jaw: look.faceShape ?? 0,
    },
  );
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
