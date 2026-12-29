import * as T from 'three';
import { landmarkPlacementScale } from '../../src/core/world/landmarkFootprint';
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
  const width = artwork.frame.w * unit;
  const bounds = new T.Box3().setFromObject(model);
  const size = bounds.getSize(new T.Vector3());
  const ratio = width / size.x;
  // Keep a building out of the next street without flattening its roofline.
  const depth = Math.min(2.38, size.z * ratio);
  const front = y / tileSize - 0.5;
  const center = x / tileSize - 0.5;
  const scaleY = Math.min(ratio, (artwork.frame.h * unit * 1.14) / size.y);
  model.name = name;
  model.scale.set(ratio, scaleY, depth / size.z);
  model.position.set(
    center - (bounds.min.x + bounds.max.x) * ratio * 0.5,
    ground - bounds.min.y * scaleY,
    front - bounds.max.z * model.scale.z,
  );
  return { model, center, front, width, depth, ground };
}

export function buildLandmarks(world: Scenery, fixtures: Scenery, source = field) {
  const { fieldWidth, landmarks } = source;
  const occupied = new Set<number>();
  const bounds: T.Box3[] = [];
  for (const object of landmarks) {
    const placed = placeLandmark(object, source);
    if (!placed) continue;
    const { model, center, front, width, depth } = placed;
    const batch = model.userData.cutaway === false ? fixtures : world;
    batch.model(model);
    bounds.push(new T.Box3().setFromObject(model));
    // Hide orchard trunks and rice shoots directly under the model. This
    // rendering mask has no effect on the map's collision and inspection tiles.
    for (let z = Math.ceil(front - depth + 0.28); z <= front + 0.35; z++) {
      for (let x = Math.ceil(center - width / 2 + 0.09); x <= center + width / 2 - 0.09; x++)
        occupied.add(z * fieldWidth + x);
    }
  }
  return { occupied, bounds };
}
