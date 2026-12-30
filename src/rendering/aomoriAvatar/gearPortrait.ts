import * as T from 'three';
import type { EquipSlot } from '../../core/progression/inventory';
import { createAcceleratedContext } from '../acceleratedCanvas';
import { chestgear } from './chestgear';
import { headgear } from './headgear';
import { boots, legwear, weaponModel } from './limbgear';

// Use the same meshes as the worn outfit, framed independently of Haru's pose.
export function gearModel(kind: EquipSlot, id: string) {
  if (kind === 'head') return headgear(id);
  if (kind === 'chest') return chestgear(id);
  if (kind === 'weapon') return weaponModel(id);

  const pair = new T.Group();
  for (const side of [-1, 1]) {
    if (kind === 'legs') {
      const leg = legwear(id, side);
      if (!leg) return;
      leg.position.x = side * 33;
      pair.add(leg);
    } else {
      const boot = boots(id, side);
      if (!boot) return;
      boot.shin.position.x = side * 33;
      boot.shoe.position.set(side * 33, -60, 0);
      pair.add(boot.shin, boot.shoe);
    }
  }
  return pair;
}

function createStudio() {
  const canvas = document.createElement('canvas');
  const context = createAcceleratedContext(canvas, { alpha: true, antialias: true });
  if (!context) return;
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setSize(128, 128, false);
  const scene = new T.Scene();
  const key = new T.DirectionalLight(0xfff3df, 2.2);
  key.position.set(-4, 6, 6);
  const rim = new T.DirectionalLight(0xddf4ff, 1.6);
  rim.position.set(3, 5, -4);
  scene.add(new T.HemisphereLight(0xfffbf5, 0xc3bec0, 1.6), key, rim);
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 2000);
  camera.position.z = 1000;
  return { renderer, scene, camera };
}

// One context per batch of uncached equipment, even for a bag containing every item.
let studio: ReturnType<typeof createStudio>;
let release: ReturnType<typeof setTimeout> | undefined;
export function gearPortraitUrl(kind: EquipSlot, id: string): string {
  studio ??= createStudio();
  if (!studio) return '';
  const { renderer, scene, camera } = studio;
  clearTimeout(release);
  release = setTimeout(() => {
    renderer.dispose();
    renderer.forceContextLoss();
    studio = undefined;
  }, 500);

  const model = gearModel(kind, id);
  if (!model) return '';
  try {
    if (kind === 'weapon') model.rotation.set(0.12, -0.22, -0.72);
    else model.rotation.set(0.28, -0.37, 0);
    const bounds = new T.Box3().setFromObject(model, true);
    const size = bounds.getSize(new T.Vector3());
    model.position.sub(bounds.getCenter(new T.Vector3()));
    camera.zoom = 1.82 / Math.max(size.x, size.y);
    camera.updateProjectionMatrix();
    scene.add(model);
    renderer.render(scene, camera);
    return renderer.domElement.toDataURL();
  } finally {
    scene.remove(model);
    model.traverse((part) => {
      if (part instanceof T.Mesh) part.geometry.dispose();
    });
  }
}
