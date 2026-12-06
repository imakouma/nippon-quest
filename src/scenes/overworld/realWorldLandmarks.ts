import type Phaser from 'phaser';
import atlasImage from '../../../assets/field-objects/aomori/landmarks.png?url';
import atlasData from '../../../assets/field-objects/aomori/landmarks.json?url';

const ATLAS_KEY = 'field.landmarks.aomori';

export function preloadRealWorldLandmarks(scene: Phaser.Scene, mapKey: string): void {
  if (mapKey === 'aomori-field' && !scene.textures.exists(ATLAS_KEY)) {
    scene.load.atlas(ATLAS_KEY, atlasImage, atlasData);
  }
}

export function addRealWorldLandmarks(scene: Phaser.Scene, map: Phaser.Tilemaps.Tilemap): void {
  const layer = map.getObjectLayer('real-world-landmarks');
  if (!layer || !scene.textures.exists(ATLAS_KEY)) return;

  const atlas = scene.textures.get(ATLAS_KEY);
  for (const object of layer.objects) {
    if (object.visible === false || object.x == null || object.y == null || !atlas.has(object.name)) {
      continue;
    }
    scene.add
      .image(object.x, object.y, ATLAS_KEY, object.name)
      .setName(object.name)
      .setOrigin(0.5, 1)
      .setDepth(object.y);
  }
}
