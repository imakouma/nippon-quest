import * as T from 'three';
import { createAcceleratedContext } from '../acceleratedCanvas';
import { createMichiru } from './michiru';

export function mountMichiruPortrait(canvas: HTMLCanvasElement, snapshot = false) {
  const context = createAcceleratedContext(canvas, { alpha: true, antialias: true });
  if (!context) return;

  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setSize(256, 256, false);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(30, 1, 0.05, 10);
  camera.position.set(0.45, 0.69, 2.06);
  camera.lookAt(0, 0.44, 0);

  const key = new T.DirectionalLight(0xffefd8, 2.05);
  key.position.set(-1, 2, 2);
  scene.add(new T.HemisphereLight(0xfff8ed, 0xc7bfe3, 1.65), key);
  const { root, animate } = createMichiru();
  scene.add(root);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const draw = (now: number) => {
    if (!snapshot && document.hidden) return;
    const seconds = reduced.matches ? 0 : now / 1000;
    root.position.y = Math.sin(seconds * 4) * 0.023;
    animate(seconds);
    renderer.render(scene, camera);
    canvas.dataset.rendered = 'true';
  };
  draw(0);
  if (!snapshot && !reduced.matches) renderer.setAnimationLoop(draw);

  return () => {
    renderer.setAnimationLoop(null);
    const geometries = new Set<T.BufferGeometry>();
    const materials = new Set<T.Material>();
    root.traverse((object) => {
      if (!(object instanceof T.Mesh)) return;
      geometries.add(object.geometry);
      for (const material of Array.isArray(object.material) ? object.material : [object.material])
        materials.add(material);
    });
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
}
