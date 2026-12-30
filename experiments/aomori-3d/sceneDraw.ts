import type * as T from 'three';
import { isSoftwareRenderer, softwareFrames } from '../../src/rendering/acceleratedCanvas';

export function sceneDraw(renderer: T.WebGLRenderer, maxPixels: number) {
  const gl = renderer.getContext();
  const frames = 'fenceSync' in gl && isSoftwareRenderer(gl) ? softwareFrames(gl) : null;
  renderer.shadowMap.enabled = !frames;
  return {
    maxPixels: frames ? 90_000 : maxPixels,
    render(scene: T.Scene, camera: T.Camera, now: number, moving: boolean, resized: boolean) {
      if (frames && !frames.ready(now, moving, resized)) return false;
      renderer.render(scene, camera);
      frames?.submitted(now);
      return true;
    },
    dispose: () => frames?.dispose(),
  };
}
