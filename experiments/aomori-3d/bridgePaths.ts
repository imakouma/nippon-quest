import { walkBridges, bridgeTile } from '../../src/core/world/walkBridges';
import type { Box3 } from 'three';
import { ROAD_TILE, STAIRS_TILE } from '../../src/core/world/ground';
import type { createField, Point } from './fieldModel';

// The short trails belong to the scenery. Never alter collision, encounters or travel gates.
export function bridgePaths(f: ReturnType<typeof createField>, ends: Point[], obstacles: Box3[]) {
  const paths: Point[][] = [];
  if (!ends.length) return paths;
  const { fieldWidth: w, background, walkable, height } = f;
  const next = new Int32Array(background.length).fill(-1);
  const queue: number[] = [];
  const blocked = new Set<number>(f.structureTiles);
  for (const b of obstacles) {
    for (let z = Math.ceil(b.min.z - 0.16); z <= b.max.z + 0.16; z++)
      for (let x = Math.ceil(b.min.x - 0.16); x <= b.max.x + 0.16; x++) blocked.add(z * w + x);
  }
  for (const o of f.objects) if (o.type !== 'spawn') blocked.add((o.y / f.tileSize) * w + o.x / f.tileSize);
  for (const o of f.landmarks) {
    const site = walkBridges[o.name];
    if (!site) continue;
    for (const k of [-2, 2]) {
      const { x, z } = bridgeTile(site, k);
      blocked.delete(z * w + x);
    }
  }
  function clear(x: number, z: number) {
    const tile = f.tileAt(x, z);
    return (
      walkable({ x, z }) &&
      tile !== 3 &&
      (tile === ROAD_TILE || tile === STAIRS_TILE || !blocked.has(z * w + x))
    );
  }
  for (let i = 0; i < background.length; i++) {
    if ((background[i] === ROAD_TILE || background[i] === STAIRS_TILE) && clear(i % w, Math.floor(i / w))) {
      next[i] = i;
      queue.push(i);
    }
  }
  // Island maps have no road tiles. Their walking routes start beside the ferries.
  if (!queue.length && f.id.endsWith('-enclave')) {
    for (const o of f.objects) {
      if (o.type !== 'spawn' || !(o.name === 'from_field' || o.name.startsWith('ferry_'))) continue;
      const x = o.x / f.tileSize,
        z = o.y / f.tileSize,
        i = z * w + x;
      // Ferry landing meshes cover their own arrival tile. Allow the path to meet the pier.
      if (walkable({ x, z })) blocked.delete(i);
      if (clear(x, z)) {
        next[i] = i;
        queue.push(i);
      }
    }
  }
  // A single flood from existing roads gives every bank a route to a road, if one exists.
  for (const i of queue) {
    const x = i % w,
      z = Math.floor(i / w);
    for (const j of [i - 1, i + 1, i - w, i + w]) {
      if (next[j] !== -1) continue;
      const a = j % w,
        b = Math.floor(j / w);
      if (Math.abs(a - x) > 1 || !clear(a, b) || height(a, b) !== height(x, z)) continue;
      next[j] = i;
      queue.push(j);
    }
  }
  for (const end of ends) {
    let start = -1,
      distance = 1.26;
    for (let z = Math.round(end.z) - 1; z <= Math.round(end.z) + 1; z++)
      for (let x = Math.round(end.x) - 1; x <= Math.round(end.x) + 1; x++) {
        const d = Math.hypot(x - end.x, z - end.z);
        if (d >= distance || !clear(x, z) || next[z * w + x] === -1) continue;
        const midX = Math.round((end.x + x) / 2),
          midZ = Math.round((end.z + z) / 2);
        if (f.tileAt(midX, midZ) === 3 || height(midX, midZ) !== height(x, z)) continue;
        if ((midX !== Math.round(end.x) || midZ !== Math.round(end.z)) && !clear(midX, midZ)) continue;
        distance = d;
        start = z * w + x;
      }
    if (start < 0) continue;
    const line = [end];
    for (let i = start; ; i = next[i]!) {
      line.push({ x: i % w, z: Math.floor(i / w) });
      if (i === next[i]) break;
    }
    paths.push(line);
  }
  return paths;
}
