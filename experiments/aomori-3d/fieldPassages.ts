import * as T from 'three';
import { ROAD_TILE } from '../../src/core/world/ground';
import { Scenery } from './scenery';

const box = new T.BoxGeometry();
const bar = new T.CylinderGeometry(0.5, 0.5, 1, 12);
const brass = 0xffc45b;
const timber = 0x653d2b;

function barrier() {
  const wood = new Scenery();
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.18;
    wood.put(box, i % 2 ? 0xba5c35 : 0xcf7345, x, 0.5, 0, 0.165, 1, 0.084);
    wood.put(box, 0xe59e5c, x, 1, 0, 0.17, 0.05, 0.11);
  }
  for (const side of [-1, 1]) {
    for (const y of [0.18, 0.78]) {
      wood.put(box, timber, 0, y, side * 0.061, 1.32, 0.117, 0.066);
      for (const x of [-0.54, 0.54]) wood.put(box, brass, x, y, side * 0.101, 0.052, 0.05, 0.019);
    }
    wood.put(box, 0x553747, 0, 0.57, side * 0.109, 0.38, 0.43, 0.05);
    wood.put(box, brass, 0, 0.56, side * 0.136, 0.31, 0.34, 0.05);
    wood.put(bar, 0x523345, 0, 0.61, side * 0.162, 0.105, 0.035, 0.105, 0, 0, Math.PI / 2);
    wood.put(box, 0x523345, 0, 0.51, side * 0.162, 0.055, 0.13, 0.035);
  }
  const root = wood.finish();
  root.name = 'region-barrier';
  return root;
}

function exitPath(width: number, cave: boolean) {
  const stone = new Scenery();
  // Dungeons already have a flight of five rising steps. Leave the centre passable.
  const floor = cave ? 0.206 : 0.045;
  for (const sign of [-1, 1]) {
    const x = sign * (width / 2 + 0.097);
    stone.put(box, 0x524461, x, 0.19, 0, 0.29, 0.38, 0.29);
    stone.put(box, 0xa490a9, x, 0.39, 0, 0.33, 0.07, 0.33);
    stone.put(box, 0xffe28e, x, 0.555, 0, 0.223, 0.28, 0.223);
    stone.put(box, 0x724495, x, 0.72, 0, 0.354, 0.085, 0.354);
    stone.put(bar, brass, x, 0.81, 0, 0.118, 0.115, 0.118);
  }
  const marker = new Scenery();
  for (const dz of [-0.19, 0.14]) {
    for (const s of [-1, 1]) {
      marker.put(box, 0x682e95, 0.162 * s, floor, dz, 0.47, 0.071, 0.19, 0, 0.55 * s);
      marker.put(box, 0xffe3a1, 0.155 * s, floor + 0.041, dz, 0.394, 0.052, 0.082, 0, 0.55 * s);
    }
  }
  const root = stone.finish();
  const arrows = marker.finish();
  arrows.traverse((o) => {
    o.castShadow = false;
  });
  root.add(arrows);
  root.name = 'field-exit';
  return { root, arrows };
}

type Ground = { tileAt(x: number, z: number): number; height(x: number, z: number): number };

export function mountFieldPassages(
  scene: T.Scene,
  ground: Ground | undefined,
  cave: boolean,
  refreshShadows: () => void,
) {
  const gates = new Map<string, { root: T.Group; closed: boolean }>();
  let exit: ReturnType<typeof exitPath> | undefined;
  let left = Infinity,
    right = -Infinity,
    row = 0,
    level = 0;
  return {
    gate(x: number, z: number) {
      if (!ground) return;
      const key = x + ',' + z;
      let gate = gates.get(key);
      if (!gate) {
        const root = barrier();
        // Match the posts in buildBuildings, including roads that meet at a T.
        const { tileAt, height } = ground;
        const across =
          tileAt(x - 1, z) === ROAD_TILE &&
          tileAt(x + 1, z) === ROAD_TILE &&
          (tileAt(x, z - 1) !== ROAD_TILE || tileAt(x, z + 1) !== ROAD_TILE);
        root.rotation.y = across ? Math.PI / 2 : 0;
        root.position.set(x, height(x, z), z);
        root.visible = false;
        scene.add(root);
        gate = { root, closed: false };
        gates.set(key, gate);
      }
      gate.closed = true;
    },
    // Each town or dungeon has one exit. Its marker is registered once per trigger tile.
    exit(x: number, z: number, y: number) {
      left = Math.min(left, x);
      right = Math.max(right, x);
      row = z;
      level = y;
    },
    finish(now: number) {
      let changed = false;
      for (const gate of gates.values()) {
        if (gate.root.visible !== gate.closed) changed = true;
        gate.root.visible = gate.closed;
        gate.closed = false;
      }
      const exitVisible = left <= right;
      if (!exit && exitVisible) {
        exit = exitPath(right - left + 1, cave);
        exit.root.position.set((left + right) / 2, level, row);
        scene.add(exit.root);
        changed = true;
      }
      if (exit) {
        if (exit.root.visible !== exitVisible) changed = true;
        exit.root.visible = exitVisible;
        exit.arrows.position.y = 0.045 * (1 + Math.sin(now * 0.004));
      }
      left = Infinity;
      right = -Infinity;
      if (changed) refreshShadows();
    },
  };
}
