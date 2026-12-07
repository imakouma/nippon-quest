import type Phaser from 'phaser';
const atlasImages = import.meta.glob<string>('../../../assets/field-objects/*/landmarks.png', {
  eager: true,
  import: 'default',
  query: '?url',
});
const atlasData = import.meta.glob<string>('../../../assets/field-objects/*/landmarks.json', {
  eager: true,
  import: 'default',
  query: '?url',
});

function landmarkAtlas(mapKey: string) {
  const prefecture = /^([a-z]+)-(?:field|enclave)$/.exec(mapKey)?.[1];
  if (!prefecture) return undefined;
  const path = `../../../assets/field-objects/${prefecture}/landmarks`;
  const image = atlasImages[`${path}.png`];
  const data = atlasData[`${path}.json`];
  if (!image || !data) return undefined;
  return { key: `field.landmarks.${prefecture}`, image, data };
}

export function preloadRealWorldLandmarks(scene: Phaser.Scene, mapKey: string): void {
  const atlas = landmarkAtlas(mapKey);
  if (atlas && !scene.textures.exists(atlas.key)) {
    scene.load.atlas(atlas.key, atlas.image, atlas.data);
  }
}

export function addRealWorldLandmarks(
  scene: Phaser.Scene,
  map: Phaser.Tilemaps.Tilemap,
  mapKey: string,
): void {
  const atlasConfig = landmarkAtlas(mapKey);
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
