import * as T from 'three';
import { createAcceleratedContext } from '../acceleratedCanvas';

function createStudio() {
  const canvas = document.createElement('canvas');
  const context = createAcceleratedContext(canvas, { alpha: true, antialias: true });
  if (!context) return;
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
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

// Bag, cut-in and treasure dex share one short-lived renderer. A thumbnail
// contains only the local capture, never a downloaded alternate sprite.
let studio: ReturnType<typeof createStudio>;
let release: ReturnType<typeof setTimeout> | undefined;
type Shot = { make: () => T.Object3D | undefined; size: number; angle: number; tilt: number; roll: number };
const captures = new Map<string, string>();
const shots = new Map<string, Shot>();

function frame(shot: Shot) {
  const mesh = shot.make();
  if (!mesh) return;
  const model = new T.Group();
  model.add(mesh);
  model.rotation.set(shot.tilt, shot.angle, shot.roll);
  const bounds = new T.Box3().setFromObject(model, true);
  const size = bounds.getSize(new T.Vector3());
  const center = bounds.getCenter(new T.Vector3());
  mesh.position.sub(center.applyQuaternion(model.quaternion.clone().invert()));
  return { model, zoom: 1.77 / Math.max(size.x, size.y) };
}

function render(shot: Shot, view: NonNullable<ReturnType<typeof frame>>, yaw = 0) {
  studio ??= createStudio();
  if (!studio) return;
  const { renderer, camera, scene } = studio;
  clearTimeout(release);
  release = setTimeout(() => {
    renderer.dispose();
    renderer.forceContextLoss();
    studio = undefined;
  }, 800);
  if (renderer.domElement.width !== shot.size) renderer.setSize(shot.size, shot.size, false);
  camera.zoom = view.zoom;
  camera.updateProjectionMatrix();
  view.model.rotation.y = shot.angle + yaw;
  scene.add(view.model);
  try {
    renderer.render(scene, camera);
    return renderer.domElement;
  } finally {
    scene.remove(view.model);
  }
}

export function portrait(
  key: string,
  make: Shot['make'],
  size = 128,
  angle = -0.32,
  tilt = 0.28,
  roll = 0,
): string {
  const cached = captures.get(key);
  if (cached) return cached;
  if (typeof document === 'undefined') return '';
  const shot = { make, size, angle, tilt, roll };
  const view = frame(shot);
  if (!view) return '';
  const src = render(shot, view)?.toDataURL();
  if (!src || src === 'data:,') return '';
  captures.set(key, src);
  shots.set(src, shot);
  return src;
}

/** A short turntable reveal for the selected object only. Return to the
 * cached frame when motion stops so an open menu uses no ongoing GPU time. */
export function showRelief(src: string, canvas: HTMLCanvasElement) {
  const shot = shots.get(src);
  if (!shot || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const output = canvas.getContext('2d');
  if (!output) return;
  const view = frame(shot);
  if (!view) return;
  canvas.width = canvas.height = shot.size;
  let request = 0,
    previous = -Infinity;
  const start = performance.now();
  const draw = (time: number) => {
    const progress = Math.min(1, (time - start) / 1610);
    if (progress >= 1) {
      canvas.hidden = true;
      return;
    }
    if (time - previous > 50) {
      const source = render(shot, view, 0.59 * Math.sin(progress * Math.PI));
      if (!source) return;
      output.clearRect(0, 0, shot.size, shot.size);
      output.drawImage(source, 0, 0);
      canvas.hidden = false;
      previous = time;
    }
    request = requestAnimationFrame(draw);
  };
  request = requestAnimationFrame(draw);
  return () => {
    cancelAnimationFrame(request);
    canvas.hidden = true;
  };
}
