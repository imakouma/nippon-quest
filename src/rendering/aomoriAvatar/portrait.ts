import * as T from 'three';
import { BARBER_HAIR_STYLE_COUNT } from '../../shared/haruAppearance';
import { createAcceleratedContext } from '../acceleratedCanvas';
import { HERO_HAIR_STYLES, HERO_EYE_STYLES, type HeroAppearance } from '../characters';
import { HERO_FACE_SHAPES } from '../heroHighDetail';
import { createHaru } from './haru';

export type Shape = 'hairStyle' | 'eyes' | 'faceShape';
type Thumbnails = Partial<Record<Shape, (images: string[]) => void>>;
const closeups = {
  hairStyle: [HERO_HAIR_STYLES, 1.51, 0.55],
  eyes: [HERO_EYE_STYLES, 1.37, 0.164],
  faceShape: [HERO_FACE_SHAPES, 1.363, 0.267],
} as const;

/** Use the same front view for the appearance picker and the walk viewer. */
export function createHaruStage(renderer: T.WebGLRenderer, barber = false) {
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.02, 55);
  scene.add(new T.HemisphereLight(0xfff8ed, 0xcbc2b7, 1.55));
  function light(color: number, strength: number, x: number, y: number, z: number) {
    const source = new T.DirectionalLight(color, strength);
    source.position.set(x, y, z);
    scene.add(source);
  }
  light(0xfff0db, 2.18, -6, 9, 6);
  light(0xdef7ff, 0.59, 5, 2, 5);
  light(0xfff5db, 1.6, 1, 5, -6);
  function frame(width: number, height: number, center: number, halfHeight: number) {
    renderer.setSize(width, height, false);
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.right = (halfHeight * width) / height;
    camera.left = -camera.right;
    camera.position.set(0, center + 0.84, 9);
    camera.lookAt(0, center, 0);
    camera.updateProjectionMatrix();
  }
  const last: Partial<Record<Shape, string>> = {};
  function thumbnails(hero: ReturnType<typeof createHaru>, look: HeroAppearance, outputs: Thumbnails) {
    const { hair, skin, eyeColor = 0, hairStyle = 0, eyes = 0, faceShape = 0 } = look;
    const settings = { hairStyle, eyes, faceShape };
    const setters = { hairStyle: hero.setHairStyle, eyes: hero.setEyes, faceShape: hero.setFaceShape };
    for (const part of Object.keys(outputs) as Shape[]) {
      const send = outputs[part];
      if (!send) continue;
      // The selected value and the shirt do not affect the set of choices for this part.
      const key = JSON.stringify([hair, skin, eyeColor, { ...settings, [part]: undefined }]);
      if (last[part] === key) continue;
      const [count, center, radius] =
        barber && part === 'hairStyle' ? ([BARBER_HAIR_STYLE_COUNT, 1.535, 0.614] as const) : closeups[part];
      frame(180, 120, center, radius);
      const images = Array.from({ length: count }, (_, index) => {
        setters[part](index);
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL();
      });
      setters[part](settings[part]);
      last[part] = key;
      send(images);
    }
  }
  return { scene, camera, frame, thumbnails };
}

export function createPortrait(target: HTMLCanvasElement, barber = false) {
  const surface = document.createElement('canvas');
  const ink = target.getContext('2d');
  if (!ink) return;
  const context = createAcceleratedContext(surface, { alpha: true, antialias: true });
  if (!context) return;
  const renderer = new T.WebGLRenderer({ canvas: surface, context, alpha: true, antialias: true });
  const { scene, camera, frame, thumbnails } = createHaruStage(renderer, barber);
  let hero: ReturnType<typeof createHaru> | undefined;
  let outfitKey = '';
  let angle = 0;
  const draw = () => {
    if (!hero) return;
    hero.root.rotation.y = angle;
    renderer.render(scene, camera);
    ink.clearRect(0, 0, target.width, target.height);
    ink.drawImage(surface, 0, 0);
  };
  function set(look: HeroAppearance, outputs: Thumbnails) {
    const key = [look.hair, look.skin, look.cloth, look.eyeColor ?? 0].join(',');
    if (!hero || key !== outfitKey) {
      if (hero) scene.remove(hero.root);
      hero?.dispose();
      hero = createHaru(look);
      scene.add(hero.root);
      outfitKey = key;
    }
    hero.setHairStyle(look.hairStyle ?? 0);
    hero.setEyes(look.eyes ?? 0);
    hero.setFaceShape(look.faceShape ?? 0);
    hero.root.rotation.y = 0;
    thumbnails(hero, look, outputs);
    frame(target.width, target.height, barber ? 1.04 : 1, barber ? 1.15 : 1.105);
    draw();
  }
  return {
    set,
    rotate(delta: number) {
      angle += delta;
      draw();
    },
    dispose() {
      hero?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
