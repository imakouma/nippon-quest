import type Phaser from 'phaser';
import inscriptions from '../../../content/field-landmark-inspections.json';
import { ROAD_TILE, STAIRS_TILE } from '../../core/world/ground';
import {
  landmarkBaseTiles,
  landmarkPlacementScale,
  nearestLandmarkApproach,
} from '../../core/world/landmarkFootprint';
import type { TerrainElevation } from '../../core/world/terrainElevation';
import { createLandmarkAtlas } from '../../rendering/overworld/landmarkAtlas';
import type { DialogueLine } from '../../ui/dialogue';
import { t } from '../../ui/i18n';

const inspections: Record<string, ({ name: string } & ({ detail: string } | { area: string })) | undefined> =
  inscriptions;

const atlasData = import.meta.glob<string>('../../../assets/field-objects/*/landmarks.json', {
  eager: true,
  import: 'default',
  query: '?url',
});

function landmarkAtlas(mapKey: string) {
  const prefecture = /^([a-z]+)-(?:field|enclave)$/.exec(mapKey)?.[1];
  if (!prefecture) return undefined;
  const path = `../../../assets/field-objects/${prefecture}/landmarks`;
  const data = atlasData[`${path}.json`];
  if (!data) return undefined;
  return { key: `field.landmarks.${prefecture}`, data };
}

export function preloadRealWorldLandmarks(scene: Phaser.Scene, mapKey: string): void {
  const atlas = landmarkAtlas(mapKey);
  if (atlas && !scene.cache.json.exists(atlas.key)) {
    scene.load.json(atlas.key, atlas.data);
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
  const atlasConfig = landmarkAtlas(mapKey);
  const layer = map.getObjectLayer('real-world-landmarks');
  if (!layer || !atlasConfig) return;
  if (!scene.textures.exists(atlasConfig.key)) {
    const layout = scene.cache.json.get(atlasConfig.key);
    if (!layout) return;
    createLandmarkAtlas(scene.textures, atlasConfig.key, layout.frames, inspections);
  }

  const atlas = scene.textures.get(atlasConfig.key);
  const approaches: { base: number[]; inspect: () => Promise<void> }[] = [];
  for (const object of layer.objects) {
    if (object.visible === false || object.x == null || object.y == null || !atlas.has(object.name)) {
      continue;
    }
    const scale = landmarkPlacementScale(object.properties);
    scene.add
      .image(object.x, object.y, atlasConfig.key, object.name)
      .setName(object.name)
      .setOrigin(0.5, 1)
      .setScale(scale)
      .setDepth(object.y);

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
    const frame = atlas.get(object.name);
    const base = landmarkBaseTiles(object.x, object.y, frame.realWidth * scale, map.tileWidth, terrain);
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
