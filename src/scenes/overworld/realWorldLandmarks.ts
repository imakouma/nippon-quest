import type Phaser from 'phaser';
import aomoriImage from '../../../assets/field-objects/aomori/landmarks.png?url';
import aomoriData from '../../../assets/field-objects/aomori/landmarks.json?url';

import iwateImage from '../../../assets/field-objects/iwate/landmarks.png?url';
import iwateData from '../../../assets/field-objects/iwate/landmarks.json?url';

import miyagiImage from '../../../assets/field-objects/miyagi/landmarks.png?url';
import miyagiData from '../../../assets/field-objects/miyagi/landmarks.json?url';

import akitaImage from '../../../assets/field-objects/akita/landmarks.png?url';
import akitaData from '../../../assets/field-objects/akita/landmarks.json?url';

const atlases = new Map([
  ['akita-field', { key: 'field.landmarks.akita', image: akitaImage, data: akitaData }],
  ['aomori-field', { key: 'field.landmarks.aomori', image: aomoriImage, data: aomoriData }],
  ['iwate-field', { key: 'field.landmarks.iwate', image: iwateImage, data: iwateData }],
  ['miyagi-field', { key: 'field.landmarks.miyagi', image: miyagiImage, data: miyagiData }],
]);

export function preloadRealWorldLandmarks(scene: Phaser.Scene, mapKey: string): void {
  const atlas = atlases.get(mapKey);
  if (atlas && !scene.textures.exists(atlas.key)) {
    scene.load.atlas(atlas.key, atlas.image, atlas.data);
  }
}

export function addRealWorldLandmarks(
  scene: Phaser.Scene,
  map: Phaser.Tilemaps.Tilemap,
  mapKey: string,
): void {
  const atlasConfig = atlases.get(mapKey);
  const layer = map.getObjectLayer('real-world-landmarks');
  if (!layer || !atlasConfig || !scene.textures.exists(atlasConfig.key)) return;

  const atlas = scene.textures.get(atlasConfig.key);
  for (const object of layer.objects) {
    if (object.visible === false || object.x == null || object.y == null || !atlas.has(object.name)) {
      continue;
    }
    scene.add
      .image(object.x, object.y, atlasConfig.key, object.name)
      .setName(object.name)
      .setOrigin(0.5, 1)
      .setDepth(object.y);
  }
}
