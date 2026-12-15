import * as T from 'three';
import atlas from '../../assets/field-objects/aomori/landmarks.json';
import sheet from '../../assets/field-objects/aomori/landmarks.png?inline';
import { landmarkPlacementScale } from '../../src/core/world/landmarkFootprint';
import { height, landmarks, tileAt, tileSize } from './field';

// Water and shoreline drawings are relief maps. Their far edge lies north of their base.
const reliefs = new Set([
  'aomori-aoike',
  'aomori-ashinoko',
  'aomori-towada-lake',
  'aomori-usoriko',
  'aomori-oirase-stream',
  'aomori-oirase-ashura',
  'aomori-senjojiki',
  'aomori-osuka',
  'aomori-tanesashi',
]);

type Block = { start: number; row: number; width: number; rows: number; depth: number; color: number };

// Keep the artwork's front silhouette. Give the harbour buildings their own profile
// in atlas pixels so that eaves, ferry decks and bridge cables stand apart in side view.
function thickness(name: string, row: number, x: number, color: number, span: number) {
  if (color === 0x1a1428) return 1;
  switch (name) {
    case 'aomori-aspam':
      if (color === 0x3a2a22 || color === 0x80c6ff) return 11;
      return row >= 45 ? 17 : Math.min(15, span);
    case 'aomori-wa-rasse':
      if (color === 0xe5484d) return 16;
      return row >= 34 ? 17 : 13;
    case 'aomori-hakkodamaru':
      if (row < 16) return x < 40 ? 6 : 2;
      if (row < 24) return x < 54 ? 11 : 1;
      return Math.min(16, 9 + (37 - row));
    case 'aomori-bay-bridge':
      if (row >= 30) return row < 35 ? 13 : 9;
      return color === 0xa3aabb ? 1 : 6;
    default:
      return Math.min(15, Math.max(2, span * 0.8));
  }
}

export async function buildLandmarks(material: T.MeshLambertMaterial): Promise<T.Group> {
  const image = new Image();
  image.src = sheet;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(image, 0, 0);
  const { data } = ctx.getImageData(0, 0, image.width, image.height);
  const group = new T.Group();
  const box = new T.BoxGeometry();
  const matrix = new T.Matrix4();
  const tint = new T.Color();
  for (const object of landmarks) {
    const { name, x, y } = object;
    const artwork = atlas.frames[name as keyof typeof atlas.frames];
    if (!artwork || object.visible === false) continue;
    const frame = artwork.frame;
    const scale = landmarkPlacementScale(object.properties);
    const unit = scale / tileSize;
    const flat = reliefs.has(name);
    const blocks: Block[] = [];
    const previous: Block[] = [];
    // Merge equal adjacent pixels. Each landmark is one independently culled draw call.
    for (let row = 0; row < frame.h; row++) {
      const offset = ((frame.y + row) * image.width + frame.x) * 4;
      const pixel = (i: number) => {
        const p = offset + i * 4;
        if (i >= frame.w || data[p + 3]! < 128) return -1;
        return (data[p]! << 16) | (data[p + 1]! << 8) | data[p + 2]!;
      };
      let start = 0;
      while (start < frame.w) {
        if (pixel(start) < 0) {
          start++;
          continue;
        }
        let end = start + 1;
        while (pixel(end) >= 0) end++;
        const span = end - start;
        while (start < end) {
          const color = pixel(start);
          let next = start + 1;
          while (pixel(next) === color) next++;
          const depth = flat ? 1.6 : thickness(name, row, start, color, span);
          const width = next - start;
          const above = previous[start];
          if (
            above &&
            above.row + above.rows === row &&
            above.width === width &&
            above.color === color &&
            above.depth === depth
          ) {
            above.rows++;
          } else {
            const block = { start, row, width, rows: 1, depth, color };
            previous[start] = block;
            blocks.push(block);
          }
          start = next;
        }
      }
    }
    const mesh = new T.InstancedMesh(box, material, blocks.length);
    mesh.name = name;
    blocks.forEach(({ start, row, width, rows, depth, color }, i) => {
      matrix.makeScale(width, rows, depth);
      // Keep small details (windows, faces, lettering) flush with the façade.
      // Different depths extend towards the back, leaving the original picture intact.
      matrix.setPosition(start + (width - frame.w) / 2, frame.h - row - rows / 2, flat ? 0 : -depth / 2);
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, tint.setHex(color));
    });
    // Tiled gives pixel corners. Three.js uses tile centres.
    const col = Math.floor(x / tileSize),
      row = Math.floor(y / tileSize);
    const ground = tileAt(col, row) === 3 ? -0.13 : height(col, row);
    mesh.position.set(x / tileSize - 0.5, ground, y / tileSize - 0.5);
    mesh.scale.setScalar(unit);
    if (flat) mesh.rotation.x = -Math.PI / 2;
    mesh.castShadow = !flat;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
