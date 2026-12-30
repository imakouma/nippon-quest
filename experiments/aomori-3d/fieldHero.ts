import type { Scene } from 'three';
import { createHaru } from '../../src/rendering/aomoriAvatar/haru';
import { equipmentKey, heroKey, type HeroAppearance } from '../../src/rendering/characters';

function modelKey(look?: HeroAppearance) {
  return look && heroKey(look) + equipmentKey(look.equipment);
}

/** Update only the actor, preserving the current map and camera. */
export function addFieldHero(scene: Scene, appearance?: HeroAppearance) {
  let key = modelKey(appearance);
  let current = createHaru(appearance);
  scene.add(current.root);
  function dispose() {
    scene.remove(current.root);
    current.dispose();
  }
  function setAppearance(next?: HeroAppearance) {
    const nextKey = modelKey(next);
    if (key === nextKey) return;
    const replacement = createHaru(next);
    dispose();
    current = replacement;
    key = nextKey;
    scene.add(current.root);
  }
  return {
    get current() {
      return current;
    },
    setAppearance,
    dispose,
  };
}
