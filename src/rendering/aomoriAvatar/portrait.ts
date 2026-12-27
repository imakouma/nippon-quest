import * as T from 'three';
import { createAcceleratedContext } from '../acceleratedCanvas';
import { HERO_HAIR_STYLES, type HeroAppearance } from '../characters';
import { createHaru } from './haru';

/** One small stage for both the full preview and the four hairstyle buttons. */
export function createPortrait(target: HTMLCanvasElement) {
  const surface = document.createElement('canvas');
  const ink = target.getContext('2d');
  if (!ink) return;
  const context = createAcceleratedContext(surface, { alpha: true, antialias: true });
  if (!context) return;
  const renderer = new T.WebGLRenderer({ canvas: surface, context, alpha: true, antialias: true });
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
  let hero: ReturnType<typeof createHaru> | undefined;
  let outfitKey = '';
  let angle = 0;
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
  const draw = () => {
    if (!hero) return;
    hero.root.rotation.y = angle;
    renderer.render(scene, camera);
    ink.clearRect(0, 0, target.width, target.height);
    ink.drawImage(surface, 0, 0);
  };
  function set(look: HeroAppearance, onCuts?: (images: string[]) => void) {
    const { hairStyle = 0, ...colors } = look;
    const key = JSON.stringify(colors);
    if (!hero || key !== outfitKey) {
      if (hero) scene.remove(hero.root);
      hero?.dispose();
      hero = createHaru(look);
      scene.add(hero.root);
      outfitKey = key;
      if (onCuts) {
        frame(180, 120, 1.55, 0.525);
        const images = [];
        for (let i = 0; i < HERO_HAIR_STYLES; i++) {
          hero.setHairStyle(i);
          renderer.render(scene, camera);
          images.push(surface.toDataURL());
        }
        onCuts(images);
      }
      frame(target.width, target.height, 1, 1.105);
    }
    hero.setHairStyle(hairStyle);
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
