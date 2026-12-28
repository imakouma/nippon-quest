import type { Scene } from 'three';
import { createHaru } from '../../src/rendering/aomoriAvatar/haru';
import { heroKey, type HeroAppearance } from '../../src/rendering/characters';

/** A haircut changes the actor on the current map, not the map or its camera. */
export function addFieldHero(scene: Scene, appearance?: HeroAppearance) {
  let key = appearance && heroKey(appearance);
  let current = createHaru(appearance);
  scene.add(current.root);
  function dispose() {
    scene.remove(current.root);
    current.dispose();
  }
  function setAppearance(next?: HeroAppearance) {
    const nextKey = next && heroKey(next);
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
