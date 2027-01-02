import * as T from 'three';
import { HARU_APPEARANCE } from '../../shared/haruAppearance';
import { heroLook, type HeroAppearance } from '../characters';
import { HERO_IRIS_COLORS } from '../heroHighDetail';
import { fitHatHair, headgear } from './headgear';
import { createFace } from './face';
import { createOutfit } from './outfit';

// Retain the sheet's original scale (275 units per tile) for the head and coat.
export function createHaru(appearance?: HeroAppearance) {
  const root = new T.Group();
  root.scale.setScalar(1 / 275);
  const look = appearance && heroLook(appearance);
  // Use the model sheet's shading for each original swatch, even when a different part changes.
  const skin = appearance?.skin === HARU_APPEARANCE.skin ? undefined : look?.skin;
  const jacket = appearance?.cloth === HARU_APPEARANCE.cloth ? undefined : look?.top;
  const outfit = createOutfit(root, skin, jacket, appearance?.equipment);
  const id = appearance?.equipment?.head;
  const hat = id && headgear(id, appearance?.equipment?.chest);
  const { face, blink, material, setHairStyle, setEyes, setFaceShape } = createFace(
    look && {
      skin,
      hair: appearance?.hair === HARU_APPEARANCE.hair ? undefined : look.hair,
      hairStyle: look.hairStyle ?? 0,
      eyes: look.eyes ?? 0,
      iris: look.eyeColor ? HERO_IRIS_COLORS[look.eyeColor] : undefined,
      jaw: look.faceShape ?? 0,
    },
    hat && id !== 'aomori-jomon-kubikazari' ? (hair) => fitHatHair(hair, id) : undefined,
  );
  if (hat && id) {
    hat.name = id;
    if (id === 'aomori-jomon-kubikazari') {
      // The beads use head-local coordinates but rest on the coat as it scales.
      hat.position.y = 423;
      outfit.coat.add(hat);
    } else face.add(hat);
  }
  face.name = 'head';
  outfit.torso.add(face);
  let currentBody: number | undefined;
  function setBodyType(type: number) {
    if (currentBody === type) return;
    currentBody = type;
    face.position.y = 423 + outfit.setBodyType(type);
  }
  setBodyType(look?.bodyType ?? 0);
  let lastTime = 0;
  let wasMoving = false;
  let strength = 0;
  let headLead = 0;
  let phase = 0;
  function animate(elapsedSeconds: number, walkPhase: number, moving: boolean, heading = root.rotation.y) {
    const dt = Math.max(0, elapsedSeconds - lastTime);
    if (lastTime === 0) root.rotation.y = heading;
    lastTime = elapsedSeconds;
    // Follow the same short arc, letting the gaze reach a corner just before the body.
    const yaw = heading - root.rotation.y;
    const turn = Math.atan2(Math.sin(yaw), Math.cos(yaw));
    const turnDt = Math.min(dt, 0.064);
    const bodyTurn = T.MathUtils.damp(0, turn, 25, turnDt);
    const headTurn = T.MathUtils.damp(headLead, turn, 38, turnDt);
    root.rotation.y += bodyTurn;
    headLead = T.MathUtils.clamp(headTurn - bodyTurn, -0.24, 0.24);

    // The field can report idle for one frame between consecutive tiles.
    if (moving) {
      // A tile boundary or a stop may reset the input phase. Ease out of the actual last step.
      phase = walkPhase;
      strength = Math.min(1, strength + dt / 0.075);
    } else if (!wasMoving) {
      strength = Math.max(0, strength - dt / 0.11);
    }
    wasMoving = moving;
    const weight = T.MathUtils.smoothstep(strength, 0, 1);
    const breath = Math.sin(elapsedSeconds * 2.7) * (1 - weight);
    outfit.animate(phase, weight, breath, headLead * weight);
    // The torso already leans forward. Let each footfall settle the chin a little later.
    face.rotation.x = -0.082 + 0.012 * breath - weight * (0.04 + 0.027 * Math.cos(2 * phase - 0.6));
    face.rotation.y = headLead - weight * 0.067 * Math.sin(phase);
    face.rotation.z = -weight * (0.021 * Math.cos(phase) - 0.15 * headLead);
    blink(Math.max(0, 1 - Math.abs((elapsedSeconds % 3.9) - 3.65) * 13));
  }
  animate(0, 0, false);
  function dispose() {
    root.traverse((object) => {
      if (object instanceof T.Mesh) object.geometry.dispose();
    });
    // The face owns its material. The outfit's fabric is shared across actors.
    material.dispose();
  }
  return {
    root,
    joints: { ...outfit.joints, head: face },
    animate,
    resetMotion() {
      lastTime = strength = headLead = phase = 0;
      wasMoving = false;
    },
    setHairStyle,
    setEyes,
    setFaceShape,
    setBodyType,
    get headOffset() {
      return (face.position.y - 423 + outfit.hipOffset) / 275;
    },
    dispose,
  };
}
