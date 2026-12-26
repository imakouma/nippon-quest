import * as T from 'three';
import { heroLook, type HeroAppearance } from '../characters';
import { HERO_IRIS_COLORS } from '../heroHighDetail';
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
  let lastTime = 0;
  let wasMoving = false;
  let strength = 0;
  function animate(elapsedSeconds: number, walkPhase: number, moving: boolean) {
    const dt = Math.max(0, elapsedSeconds - lastTime);
    lastTime = elapsedSeconds;
    // The field can report idle for one frame between consecutive tiles.
    if (moving) {
      strength = Math.min(1, strength + dt / 0.075);
    } else if (!wasMoving) {
      strength = Math.max(0, strength - dt / 0.11);
    }
    wasMoving = moving;
    const weight = T.MathUtils.smoothstep(strength, 0, 1);
    const breath = Math.sin(elapsedSeconds * 2.7) * (1 - weight);
    outfit.animate(walkPhase, weight, breath);
    // Keep the gaze steady as the shoulders turn around the spine.
    face.rotation.x = -0.46 + 0.016 * breath - weight * (0.043 + 0.012 * Math.cos(2 * walkPhase));
    face.rotation.y = -weight * 0.067 * Math.sin(walkPhase);
    face.rotation.z = -weight * 0.021 * Math.cos(walkPhase);
    blink(Math.max(0, 1 - Math.abs((elapsedSeconds % 3.9) - 3.65) * 13));
  }
  animate(0, 0, false);
  return { root, animate };
}
