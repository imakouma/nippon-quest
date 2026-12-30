import { bridgeSpans, bridgeTile } from '../../core/world/walkBridges';
import type Phaser from 'phaser';
import inscriptions from '../../../content/field-landmark-inspections.json';
import { ROAD_TILE, STAIRS_TILE } from '../../core/world/ground';
import {
  landmarkBaseTiles,
  landmarkPlacementScale,
  nearestLandmarkApproach,
} from '../../core/world/landmarkFootprint';
import type { TerrainElevation } from '../../core/world/terrainElevation';
import type { DialogueLine } from '../../ui/dialogue';
import { t } from '../../ui/i18n';

const inspections: Record<string, ({ name: string } & ({ detail: string } | { area: string })) | undefined> =
  inscriptions;

const layouts = import.meta.glob<string>('../../../assets/field-objects/*/landmarks.json', {
  eager: true,
  import: 'default',
  query: '?url',
});

function landmarkLayout(mapKey: string) {
  const prefecture = /^([a-z]+)-(?:field|enclave)$/.exec(mapKey)?.[1];
  if (!prefecture) return undefined;
  const path = `../../../assets/field-objects/${prefecture}/landmarks`;
  const data = layouts[`${path}.json`];
  if (!data) return undefined;
  return { key: `field.landmark-layout.${prefecture}`, data };
}

export function preloadRealWorldLandmarks(scene: Phaser.Scene, mapKey: string): void {
  const layout = landmarkLayout(mapKey);
  if (layout && !scene.cache.json.exists(layout.key)) {
    scene.load.json(layout.key, layout.data);
  }
}

export type RegisterLandmarks = (
  blocked: Set<number>,
  signs: Map<number, () => Promise<void>>,
  talk: (lines: DialogueLine[]) => Promise<void>,
) => void;

export function addRealWorldLandmarks(
  scene: Phaser.Scene,
  map: Phaser.Tilemaps.Tilemap,
  mapKey: string,
  terrain: TerrainElevation,
  collision: Phaser.Tilemaps.TilemapLayer | null,
  ...[blocked, signs, talk]: Parameters<RegisterLandmarks>
): void {
  const config = landmarkLayout(mapKey);
  const layer = map.getObjectLayer('real-world-landmarks');
  if (!layer || !config) return;
  // Use the same dimensions as the 3D models, even before their renderer has mounted.
  const layout: { frames: Record<string, { frame: { w: number } }> } | undefined = scene.cache.json.get(
    config.key,
  );
  if (!layout) return;
  const approaches: { base: number[]; inspect: () => Promise<void> }[] = [];
  for (const object of layer.objects) {
    const frame = layout.frames[object.name]?.frame;
    if (object.visible === false || object.x == null || object.y == null || !frame) continue;
    const scale = landmarkPlacementScale(object.properties);
    const description = inspections[object.name];
    const inspect =
      description &&
      (() =>
        talk([
          {
            speaker: description.name,
            text:
              'detail' in description
                ? description.detail
                : t('field.landmarkInspectionArea', { area: description.area }),
          },
        ]));
    const spans = bridgeSpans(object.name);
    if (spans.length) {
      for (const crossing of spans) {
        for (let step = -1; step <= 1; step++) {
          const { x, z } = bridgeTile(crossing, step);
          if (map.getTileAt(x, z, true, 'background')?.index === 3) collision?.removeTileAt(x, z);
        }
        const [x, z] = crossing;
        if (inspect && !signs.has(z * map.width + x)) signs.set(z * map.width + x, inspect);
      }
      continue;
    }
    const base = landmarkBaseTiles(object.x, object.y, frame.w * scale, map.tileWidth, terrain);
    for (const tile of base) {
      const ground = map.getTileAt(tile % map.width, Math.floor(tile / map.width), true, 'background')?.index;
      if (ground === ROAD_TILE || ground === STAIRS_TILE) continue;
      blocked.add(tile);
      if (inspect && !signs.has(tile)) signs.set(tile, inspect);
    }
    if (inspect) approaches.push({ base, inspect });
  }

  const reserved = new Set(
    map
      .getObjectLayer('objects')
      ?.objects.map(
        ({ x = 0, y = 0 }) => Math.floor(y / map.tileHeight) * map.width + Math.floor(x / map.tileWidth),
      ),
  );
  for (const { base, inspect } of approaches) {
    const approach = nearestLandmarkApproach(
      base,
      map.width,
      map.height,
      (tile) =>
        !reserved.has(tile) &&
        !blocked.has(tile) &&
        !signs.has(tile) &&
        !collision?.getTileAt(tile % map.width, Math.floor(tile / map.width)),
    );
    if (approach && approach.distance > 1) signs.set(approach.tile, inspect);
  }
}
