import { finishBuild } from './finishBuild';
import { walkBridges, bridgeSpans, bridgeTile } from '../../src/core/world/walkBridges';
import * as T from 'three';
import { landmarkPlacementScale } from '../../src/core/world/landmarkFootprint';
import { ROAD_TILE, STAIRS_TILE } from '../../src/core/world/ground';
import { field } from './field';
import { modelFor } from './architecture';
import type { Scenery } from './scenery';

// Use only the original marker's dimensions and anchor, never the sprite pixels.
// Models extend away from their south-facing entrance, leaving the approach open.
export function placeLandmark(object: (typeof field.landmarks)[number], source = field) {
  const { frames, height, tileAt, tileSize } = source;
  const { name, x, y } = object;
  const artwork = frames[name];
  if (!artwork || object.visible === false) return;
  const model = modelFor(name, source.id);
  if (!model) return;
  const col = Math.floor(x / tileSize),
    row = Math.floor(y / tileSize);
  const ground = tileAt(col, row) === 3 ? -0.13 : height(col, row);
  const unit = landmarkPlacementScale(object.properties) / tileSize;
  let width = artwork.frame.w * unit;
  // Normalise the one north–south source mesh before fitting it to the tile grid.
  if (name === 'osaka-city-09') {
    const rotation = new T.Matrix4().makeRotationY(Math.PI / 2);
    for (const child of model.children) child.applyMatrix4(rotation);
    model.userData.bridgeEnds = model.userData.bridgeEnds.map((p: number[]) =>
      new T.Vector3().fromArray(p).applyMatrix4(rotation).toArray(),
    );
  }
  const bounds = new T.Box3().setFromObject(model);
  const size = bounds.getSize(new T.Vector3());
  const ratio = width / size.x;
  // Keep a building out of the next street without flattening its roofline.
  let depth = Math.min(2.38, size.z * ratio);
  const front = y / tileSize - 0.5;
  const center = x / tileSize - 0.5;
  // A model extends north from its entrance. Only a marker behind it with
  // overlapping frontage limits that depth, regardless of map object order.
  for (const other of source.landmarks) {
    const gap = (y - other.y) / tileSize;
    if (gap <= 0.03 || gap > depth + 0.03 || other.visible === false) continue;
    const frame = frames[other.name];
    if (!frame) continue;
    const span = (frame.frame.w * landmarkPlacementScale(other.properties)) / tileSize;
    if (Math.abs(x - other.x) / tileSize < (width + span) / 2) depth = Math.min(depth, gap - 0.03);
  }
  // The small island has only one five-tile shore. Keep the southern landmark behind the bank.
  if (name === 'okinawa-outlying-islands-03') depth = Math.min(depth, front - 55.9);
  // Preserve the original entrance and width. Stop the rear wall at the next road.
  for (let z = Math.floor(front - depth + 0.5); z + 0.5 < front; z++) {
    for (let x = Math.floor(center - width / 2 + 0.5); x < center + width / 2 + 0.5; x++) {
      const tile = tileAt(x, z);
      if (tile === ROAD_TILE || tile === STAIRS_TILE || source.structureTiles.has(z * source.fieldWidth + x))
        depth = Math.min(depth, front - z - 0.52);
    }
  }
  const scaleY = Math.min(ratio, (artwork.frame.h * unit * 1.14) / size.y);
  model.name = name;
  model.scale.set(ratio, scaleY, depth / size.z);
  model.position.set(
    center - (bounds.min.x + bounds.max.x) * ratio * 0.5,
    ground - bounds.min.y * scaleY,
    front - bounds.max.z * model.scale.z,
  );
  const site = walkBridges[name];
  if (site && model.userData.bridgeEnds) {
    const [cx, cz, turn] = site;
    const level = height(cx, cz);
    width = 4;
    depth = name === 'miyazaki-north-04' ? size.z : 1.65;
    model.scale.set(
      width / size.x,
      Math.max(model.userData.minimumScaleY ?? 0, width / size.x),
      depth / size.z,
    );
    const mid = bounds.getCenter(new T.Vector3()).multiply(model.scale);
    if (turn) model.rotation.y = Math.PI / 2;
    mid.applyQuaternion(model.quaternion);
    model.position.set(cx - mid.x, level - bounds.min.y * model.scale.y, cz - mid.z);
    const span = turn ? width : depth;
    return {
      model,
      center: cx,
      front: cz + span / 2,
      width: turn ? depth : width,
      depth: span,
      ground: level,
    };
  }
  return { model, center, front, width, depth, ground };
}

export function buildLandmarks(...args: Parameters<typeof prepareLandmarks>) {
  return finishBuild(prepareLandmarks(...args));
}

export function* prepareLandmarks(world: Scenery, fixtures: Scenery, source = field) {
  const { fieldWidth, landmarks } = source;
  const ends: { x: number; z: number; landmark: string }[] = [];
  const decks: { site: NonNullable<(typeof walkBridges)[string]>; heights: number[] }[] = [];
  const occupied = new Set<number>();
  const bounds: T.Box3[] = [];
  for (const object of landmarks) {
    yield;
    const placed = placeLandmark(object, source);
    if (!placed) continue;
    const { model, center, front, width, depth } = placed;
    const batch = model.userData.cutaway === false ? fixtures : world;
    // Only extend the underwater foundation after fitting the model to its lot.
    // Its top and the approach never move, even on a mixed land / sea footprint.
    if (model.userData.bridgeEnds) {
      model.updateMatrixWorld();
      for (const quay of model.getObjectsByProperty('name', 'bridge-quay')) {
        const point = quay.getWorldPosition(new T.Vector3());
        if (source.tileAt(Math.round(point.x), Math.round(point.z)) !== 3) continue;
        const extra = Math.max(0, (point.y + 0.18) / model.scale.y);
        quay.scale.y += extra;
        quay.position.y -= extra / 2;
      }
    }
    for (const site of bridgeSpans(object.name)) {
      const ray = new T.Raycaster();
      ray.ray.direction.set(0, -1, 0);
      // Follow the continuous walking surface below cables and overhead braces.
      let previous = 0;
      const heights = Array.from({ length: 65 }, (_, i) => {
        const { x, z } = bridgeTile(site, i / 16 - 2);
        ray.ray.origin.set(x, previous + 0.18, z);
        previous = ray.intersectObject(model)[0]?.point.y ?? 0;
        return previous;
      });
      // Blend the small step at the joints between deck sections.
      const smooth = heights.map((h, i) => ((heights[i - 1] ?? h) + 2 * h + (heights[i + 1] ?? h)) / 4);
      decks.push({ site, heights: smooth });
    }
    batch.model(model);
    for (const point of model.userData.bridgeEnds ?? []) {
      const { x, z } = model.localToWorld(new T.Vector3().fromArray(point));
      ends.push({ x, z, landmark: object.name });
    }
    bounds.push(new T.Box3().setFromObject(model));
    // Hide orchard trunks and rice shoots directly under the model. This
    // rendering mask has no effect on the map's collision and inspection tiles.
    for (let z = Math.ceil(front - depth + 0.28); z <= front + 0.35; z++) {
      for (let x = Math.ceil(center - width / 2 + 0.09); x <= center + width / 2 - 0.09; x++)
        occupied.add(z * fieldWidth + x);
    }
  }
  return { occupied, bounds, ends, decks };
}
