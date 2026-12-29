import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { bindSignStars, placeSign } from './buildings';
import { Scenery } from './scenery';

// The original alert is a white speech bubble with an orange exclamation point.
function challengeBubble() {
  const parts = new Scenery();
  const panel = new RoundedBoxGeometry(1, 1, 1, 2, 0.2);
  const tip = new T.ConeGeometry(0.1, 0.13, 4).rotateX(Math.PI);
  parts.put(panel, 0x302638, 0, 0, 0, 0.49, 0.46, 0.135);
  parts.put(tip, 0x302638, 0, -0.25, 0, 1, 1, 1);
  parts.put(panel, 0xfff9e9, 0, 0, 0.028, 0.435, 0.407, 0.12);
  parts.put(panel, 0xf2a93b, 0, 0.055, 0.09, 0.08, 0.17, 0.04);
  parts.put(panel, 0xf2a93b, 0, -0.105, 0.09, 0.078, 0.074, 0.04);
  const bubble = parts.finish();
  bubble.rotation.x = -0.4;
  bubble.traverse((part) => {
    if (part instanceof T.Mesh) part.castShadow = false;
  });
  return bubble;
}

export function mountFieldSigns(
  scene: T.Scene,
  height: (x: number, z: number) => number,
  memorial: boolean,
  refreshShadows: () => void,
) {
  const sync = bindSignStars(scene);
  const extras = new Map<
    string,
    {
      root: T.Group;
      sync?: ReturnType<typeof bindSignStars>;
      alert?: T.Group;
      seen: boolean;
      pending: boolean;
      alertHeight: number;
    }
  >();
  return {
    show(x: number, z: number, key: string) {
      // The board owns its alert. Never infer its tile from the moving Phaser icon.
      if (key === 'fld.sign.mark') return;
      x = Math.round(x);
      z = Math.round(z);
      const fixed = sync(x, z, key);
      const pending = key === 'fld.sign.todo';
      if (fixed && !pending) return;
      const tile = x + ',' + z;
      let sign = extras.get(tile);
      if (!sign) {
        const parts = new Scenery();
        if (!fixed) placeSign(parts, x, height(x, z), z, memorial);
        const root = parts.finish();
        root.visible = false;
        scene.add(root);
        sign = {
          root,
          sync: fixed ? undefined : bindSignStars(root),
          seen: false,
          pending: false,
          alertHeight: height(x, z) + (memorial ? 2.06 : 1.5),
        };
        extras.set(tile, sign);
      }
      sign.sync?.(x, z, key);
      sign.seen = true;
      sign.pending = pending;
      if (pending && !sign.alert) {
        sign.alert = challengeBubble();
        sign.alert.position.set(x, sign.alertHeight, z - 0.19);
        sign.root.add(sign.alert);
      }
    },
    finish(now: number) {
      let changed = false;
      for (const sign of extras.values()) {
        if (sign.root.visible !== sign.seen) {
          sign.root.visible = sign.seen;
          if (sign.sync) changed = true;
        }
        if (sign.alert) {
          sign.alert.visible = sign.pending;
          sign.alert.position.y = sign.alertHeight + 0.06 * Math.sin(now * 0.008);
        }
        sign.seen = false;
      }
      if (changed) refreshShadows();
    },
  };
}
