import Phaser from 'phaser';
import {
  ELEVATION_UNIT_PX,
  elevationAt,
  FIELD_ELEVATION_DATA_KEY,
  type TerrainElevation,
} from '../../core/world/terrainElevation';
import { NQ } from '../palette';
import { addImage, addSheet } from '../sheet';
import {
  aomoriFacePixels,
  CLIFF_FACE_BANDS,
  CLIFF_FACE_HEIGHT,
  CLIFF_FACE_SIDES,
  CLIFF_FACE_WIDTH,
  cliffFacePixels,
  cliffFaceTextureWidth,
  cliffFaceUvs,
} from './terrainFaceMaterial';
import {
  createField3dCamera,
  fieldOcclusionY,
  projectField3dPoint,
  type Field3dPoint,
} from './field3dProjection';
import {
  appleTreeFrame,
  buildTerrainGeometry,
  ENEMY_BILLBOARD_DATA_KEY,
  fieldPointForBillboard,
  isCliffFaceVisible,
  PLAYER_BILLBOARD_DATA_KEY,
  orchardTreeDepth,
  shouldRenderTerrainProp,
  terrainBrightnessBand,
  terrainPropObscuresBillboard,
  TERRAIN_BRIGHTNESS_STEPS,
  type TerrainBounds,
  type TerrainFaceTriangle,
  type TerrainGeometry,
} from './terrainMeshGeometry';
import { terrainOcclusionGroups } from './terrainOcclusion';
import { AOMORI_EXTRA_GRASS, VIEW } from './overworldView';
import { isOceanTile, oceanTextureTile, startOceanMotion } from './oceanMotion';
import { AOMORI_APPLE_TREE, AOMORI_SAKURA_TREE, AOMORI_WOODLAND } from './aomoriOrchardArt';
import { drawRidge, VIEW_COLS } from './viewTiles';

const TOP_TEXTURE = 'overworld-3d-ground';
const FACE_TEXTURE = 'overworld-3d-stone-face';
const PROP_TEXTURE = 'overworld-3d-orchard-props';
const RIDGE_TEXTURE = 'overworld-3d-ridge-props';
const RIDGE_PROP_WIDTH = 16;
const RIDGE_PROP_VERTICAL_SCALE = 1.5;
const isRidge = (tile: number) => tile === VIEW.RIDGE || tile === VIEW.RIDGE2;
const CAMERA_HORIZONTAL_MARGIN_TILES = 4;
const CAMERA_VERTICAL_MARGIN_TILES = 4;
// Keep one overscanned chunk alive until the camera reaches its inner guard band. This prevents
// a full geometry rebuild on every 16px player step while retaining enough offscreen terrain.
const CAMERA_BOUNDS_CHUNK_TILES = 4;
const CAMERA_REBUILD_GUARD_TILES = 2;
const ORCHARD_TILES = new Set<number>([
  VIEW.ORCHARD,
  VIEW.ORCHARD_ALT,
  VIEW.ORCHARD_PEACH,
  VIEW.ORCHARD_PEACH_ALT,
]);

/** Keep the original tiles on the first band and brighten the higher bands toward white. */
function buildTerrainTopTexture(scene: Phaser.Scene, source: HTMLCanvasElement, key: string): void {
  if (scene.textures.exists(key)) return;
  const atlas = document.createElement('canvas');
  atlas.width = source.width;
  atlas.height = source.height * (TERRAIN_BRIGHTNESS_STEPS + 1);
  const context = atlas.getContext('2d')!;
  for (let band = 0; band <= TERRAIN_BRIGHTNESS_STEPS; band++) {
    context.drawImage(source, 0, band * source.height);
  }
  // The water animation reuses this atlas context after the terrain is built.
  context.save();
  context.globalCompositeOperation = 'source-atop';
  context.fillStyle = '#fff';
  for (let band = 1; band <= TERRAIN_BRIGHTNESS_STEPS; band++) {
    context.globalAlpha = band * 0.03;
    context.fillRect(0, band * source.height, source.width, source.height);
  }
  context.restore();
  addImage(scene.textures, key, atlas);
}

function buildCliffFaceTexture(scene: Phaser.Scene, key: string, aomori: boolean): void {
  if (scene.textures.exists(key)) return;
  const canvas = document.createElement('canvas');
  canvas.width = cliffFaceTextureWidth();
  canvas.height = CLIFF_FACE_HEIGHT;
  const context = canvas.getContext('2d')!;
  const draw = (colors: string[], offsetX: number) => {
    colors.forEach((color, index) => {
      context.fillStyle = color;
      context.fillRect(offsetX + (index % CLIFF_FACE_WIDTH), Math.floor(index / CLIFF_FACE_WIDTH), 1, 1);
    });
  };
  for (const side of CLIFF_FACE_SIDES) {
    for (const band of CLIFF_FACE_BANDS) {
      const sideIndex = CLIFF_FACE_SIDES.indexOf(side);
      const bandIndex = CLIFF_FACE_BANDS.indexOf(band);
      const offsetX = (sideIndex * CLIFF_FACE_BANDS.length + bandIndex) * CLIFF_FACE_WIDTH;
      draw(aomori ? aomoriFacePixels(side, band) : cliffFacePixels(side, band), offsetX);
    }
  }
  if (aomori) draw(aomoriFacePixels('south', 'bottom'), canvas.width - CLIFF_FACE_WIDTH);
  addImage(scene.textures, key, canvas);
}

function buildOrchardPropTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(PROP_TEXTURE)) return;
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 24;
  const context = canvas.getContext('2d')!;
  const draw = (offsetX: number, fruit: string, fruitShade: string) => {
    const pixel = (x: number, y: number, color: string, width = 1, height = 1) => {
      context.fillStyle = color;
      context.fillRect(offsetX + x, y, width, height);
    };
    pixel(5, 21, NQ.forest, 7, 2);
    pixel(7, 12, NQ.bark, 2, 10);
    pixel(8, 12, NQ.brown, 2, 9);
    pixel(3, 5, NQ.forest, 11, 9);
    pixel(5, 2, NQ.green, 7, 13);
    pixel(2, 7, NQ.green, 13, 5);
    pixel(5, 3, NQ.leaf, 5, 4);
    pixel(3, 6, NQ.leaf, 4, 3);
    for (const [x, y] of [
      [4, 9],
      [10, 6],
      [9, 11],
    ] as const) {
      pixel(x, y, fruit, 2, 2);
      pixel(x, y + 1, fruitShade, 2, 1);
    }
  };
  draw(0, NQ.red, NQ.brick);
  draw(16, NQ.blush, NQ.berry);
  addSheet(scene.textures, PROP_TEXTURE, canvas, 16, 24);
}

function buildRidgePropTexture(scene: Phaser.Scene, key: string, woodland: boolean): void {
  if (scene.textures.exists(key)) return;
  const canvas = document.createElement('canvas');
  if (woodland) {
    const source = scene.textures.get(AOMORI_WOODLAND).getSourceImage() as HTMLCanvasElement;
    const frame = source.height;
    canvas.width = 64;
    canvas.height = 32;
    const context = canvas.getContext('2d')!;
    context.drawImage(source, frame * 3, 0, frame, frame, 0, 0, 32, 32);
    context.translate(64, 0);
    context.scale(-1, 1);
    context.drawImage(source, frame * 3, 0, frame, frame, 0, 0, 32, 32);
    addSheet(scene.textures, key, canvas, 32, 32);
    return;
  }
  canvas.width = 32;
  canvas.height = 16;
  const context = canvas.getContext('2d')!;
  for (const variant of [0, 1] as const) {
    drawRidge(
      (x, y, color) => {
        context.fillStyle = color;
        context.fillRect(variant * 16 + x, y, 1, 1);
      },
      variant,
      false,
    );
  }
  addSheet(scene.textures, key, canvas, 16, 16);
}

function visibleBounds(
  camera: Phaser.Cameras.Scene2D.Camera,
  tileSize: number,
  mapWidth: number,
  mapHeight: number,
): TerrainBounds {
  const width = camera.width / camera.zoom;
  const height = camera.height / camera.zoom;
  const left = camera.scrollX + (camera.width - width) / 2;
  const top = camera.scrollY + (camera.height - height) / 2;
  const snapDown = (tile: number) => Math.floor(tile / CAMERA_BOUNDS_CHUNK_TILES) * CAMERA_BOUNDS_CHUNK_TILES;
  const snapUp = (tile: number) => Math.ceil(tile / CAMERA_BOUNDS_CHUNK_TILES) * CAMERA_BOUNDS_CHUNK_TILES;
  const x = Math.max(0, snapDown(Math.floor(left / tileSize) - CAMERA_HORIZONTAL_MARGIN_TILES));
  const y = Math.max(0, snapDown(Math.floor(top / tileSize) - CAMERA_VERTICAL_MARGIN_TILES));
  const right = Math.min(
    mapWidth,
    snapUp(Math.ceil((left + width) / tileSize) + CAMERA_HORIZONTAL_MARGIN_TILES + 1),
  );
  const bottom = Math.min(
    mapHeight,
    snapUp(Math.ceil((top + height) / tileSize) + CAMERA_VERTICAL_MARGIN_TILES + 1),
  );
  return {
    x,
    y,
    width: right - x,
    height: bottom - y,
  };
}

function boundsCoverCamera(
  bounds: TerrainBounds,
  camera: Phaser.Cameras.Scene2D.Camera,
  tileSize: number,
  mapWidth: number,
  mapHeight: number,
): boolean {
  const width = camera.width / camera.zoom;
  const height = camera.height / camera.zoom;
  const left = camera.scrollX + (camera.width - width) / 2;
  const top = camera.scrollY + (camera.height - height) / 2;
  const visibleLeft = Math.floor(left / tileSize);
  const visibleTop = Math.floor(top / tileSize);
  const visibleRight = Math.ceil((left + width) / tileSize);
  const visibleBottom = Math.ceil((top + height) / tileSize);
  const boundsRight = bounds.x + bounds.width;
  const boundsBottom = bounds.y + bounds.height;
  const safeLeft = bounds.x === 0 ? 0 : bounds.x + CAMERA_REBUILD_GUARD_TILES;
  const safeTop = bounds.y === 0 ? 0 : bounds.y + CAMERA_REBUILD_GUARD_TILES;
  const safeRight = boundsRight === mapWidth ? mapWidth : boundsRight - CAMERA_REBUILD_GUARD_TILES;
  const safeBottom = boundsBottom === mapHeight ? mapHeight : boundsBottom - CAMERA_REBUILD_GUARD_TILES;
  return (
    visibleLeft >= safeLeft &&
    visibleTop >= safeTop &&
    visibleRight <= safeRight &&
    visibleBottom <= safeBottom
  );
}

const boundsKey = (bounds: TerrainBounds): string =>
  `${bounds.x}:${bounds.y}:${bounds.width}:${bounds.height}`;

function topUvs(
  tileId: number,
  secondTriangle: boolean,
  textureWidth: number,
  textureHeight: number,
  tilePixels: number,
): number[] {
  const col = tileId % VIEW_COLS;
  const row = Math.floor(tileId / VIEW_COLS);
  const inset = 0.25;
  const u0 = (col * tilePixels + inset) / textureWidth;
  const u1 = ((col + 1) * tilePixels - inset) / textureWidth;
  const v0 = (row * tilePixels + inset) / textureHeight;
  const v1 = ((row + 1) * tilePixels - inset) / textureHeight;
  return secondTriangle ? [u1, v0, u0, v1, u1, v1] : [u0, v0, u0, v1, u1, v0];
}

function addMeshVertices(
  mesh: Phaser.GameObjects.Mesh,
  points: readonly Field3dPoint[],
  uvs: readonly number[],
): void {
  mesh.clear();
  mesh.addVertices(
    points.flatMap((point) => [point.x, point.height, point.z]),
    [...uvs],
    undefined,
    true,
  );
}

/** Real terrain polygons with a fixed pitched camera; the finished 2D frame is never warped. */
export function addTerrainMesh(
  scene: Phaser.Scene,
  tileIds: readonly number[],
  elevation: TerrainElevation,
  tileSize: number,
  blockedTiles: readonly boolean[] = [],
  groundKey = 'overworld-view',
  aomoriOrchard = false,
): boolean {
  if (scene.game.renderer.type !== Phaser.WEBGL) return false;
  const detailedGround = groundKey !== 'overworld-view';
  const faceKey = detailedGround ? `${FACE_TEXTURE}-aomori` : FACE_TEXTURE;
  buildCliffFaceTexture(scene, faceKey, detailedGround);
  buildOrchardPropTexture(scene);
  const woodland = aomoriOrchard && scene.textures.exists(AOMORI_WOODLAND);
  const ridgeKey = woodland ? `${RIDGE_TEXTURE}-aomori` : RIDGE_TEXTURE;
  if (tileIds.some(isRidge)) buildRidgePropTexture(scene, ridgeKey, woodland);
  const groundTexture = scene.textures.get(groundKey).getSourceImage() as HTMLCanvasElement;
  const tilePixels = groundTexture.width / VIEW_COLS;
  const topKey = groundKey === 'overworld-view' ? TOP_TEXTURE : `${TOP_TEXTURE}-aomori`;
  buildTerrainTopTexture(scene, groundTexture, topKey);
  const bandTileCount = (groundTexture.height / tilePixels) * VIEW_COLS;
  const atlasHeight = groundTexture.height * (TERRAIN_BRIGHTNESS_STEPS + 1);
  let visibleOcean = false;
  if (tileIds.some(isOceanTile)) startOceanMotion(scene, () => visibleOcean, topKey, tilePixels);
  const topMesh = scene.add.mesh(0, 0, topKey).setDepth(-1000);
  const faceMesh = scene.add.mesh(0, 0, faceKey).setDepth(-999);
  const rimGraphics = scene.add.graphics().setDepth(-998);
  const rimColor = Phaser.Display.Color.HexStringToColor(NQ.forest).color;
  scene.sys.updateList.remove(topMesh);
  scene.sys.updateList.remove(faceMesh);
  const hasSakura = aomoriOrchard && scene.textures.exists(AOMORI_SAKURA_TREE);
  const groundTiles = tileIds.map((tile) =>
    ORCHARD_TILES.has(tile) || isRidge(tile) || (hasSakura && tile === VIEW.SAKURA) ? VIEW.GRASS : tile,
  );
  for (const mesh of [topMesh, faceMesh]) {
    mesh.hideCCW = false;
    mesh.ignoreDirtyCache = true;
  }

  let currentBounds = '';
  let terrainBounds: TerrainBounds | null = null;
  let lastCenterX = NaN;
  let lastCenterZ = NaN;
  let projectedWidth = NaN;
  let projectedHeight = NaN;
  let occluders: ReturnType<typeof terrainOcclusionGroups<Phaser.Geom.Mesh.Face>> = [];
  let topPoints: Field3dPoint[] = [];
  let facePoints: Field3dPoint[] = [];
  let cliffFaces: TerrainFaceTriangle[] = [];
  let cliffMeshFaces: Phaser.Geom.Mesh.Face[] = [];
  let rims: TerrainGeometry['rims'] = [];
  const terrainMasks = new Map<
    Phaser.GameObjects.Image,
    { graphics: Phaser.GameObjects.Graphics; mask: Phaser.Display.Masks.GeometryMask }
  >();
  let props: Array<{ image: Phaser.GameObjects.Image; point: Field3dPoint }> = [];
  let playerSprite: Phaser.GameObjects.Sprite | undefined;
  let projectedBillboards: Array<{
    object: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;
    x: number;
    y: number;
    scaleX: number;
    scaleY: number;
  }> = [];

  const rebuild = (bounds: TerrainBounds) => {
    const geometry = buildTerrainGeometry(groundTiles, elevation, tileSize, bounds);
    rims = geometry.rims;
    visibleOcean = geometry.tops.some((triangle) => isOceanTile(triangle.tileId));
    topPoints = geometry.tops.flatMap((triangle) => triangle.vertices);
    const topUv = geometry.tops.flatMap(({ tileId, vertices: [a, b, c] }, index) => {
      if (isOceanTile(tileId)) {
        const x = Math.floor(Math.min(a.x, b.x, c.x) / tileSize);
        const y = Math.floor(Math.min(a.z, b.z, c.z) / tileSize);
        tileId = oceanTextureTile(tileId, x, y);
      } else {
        tileId += terrainBrightnessBand(a.height / ELEVATION_UNIT_PX) * bandTileCount;
      }
      return topUvs(tileId, index % 2 === 1, groundTexture.width, atlasHeight, tilePixels);
    });
    addMeshVertices(topMesh, topPoints, topUv);

    cliffFaces = geometry.faces;
    facePoints = cliffFaces.flatMap((triangle) => triangle.vertices);
    const faceUv = geometry.faces.flatMap((triangle, index) => {
      const tile = triangle.tileId ?? -1;
      const road = detailedGround && tile >= VIEW.GRASS_ROAD && tile < AOMORI_EXTRA_GRASS;
      return cliffFaceUvs(triangle, index % 2 === 1, road);
    });
    addMeshVertices(faceMesh, facePoints, faceUv);
    // Phaser reorders its face list by depth after each projection.
    cliffMeshFaces = [...faceMesh.faces];
    occluders = terrainOcclusionGroups(
      [
        { triangles: geometry.tops, faces: topMesh.faces },
        { triangles: geometry.faces, faces: cliffMeshFaces },
      ],
      tileSize,
    );

    for (const prop of props) {
      const entry = terrainMasks.get(prop.image);
      if (entry) {
        prop.image.clearMask();
        entry.mask.destroy();
        entry.graphics.destroy();
        terrainMasks.delete(prop.image);
      }
      prop.image.destroy();
    }
    props = [];
    const endX = Math.min(elevation.width, bounds.x + bounds.width);
    const endY = Math.min(elevation.height, bounds.y + bounds.height);
    for (let y = bounds.y; y < endY; y++)
      for (let x = bounds.x; x < endX; x++) {
        const tile = tileIds[y * elevation.width + x] ?? -1;
        const ridge = isRidge(tile);
        const sakura = hasSakura && tile === VIEW.SAKURA;
        if (
          !ridge &&
          !sakura &&
          (!ORCHARD_TILES.has(tile) ||
            !shouldRenderTerrainProp(x, y, blockedTiles[y * elevation.width + x] ?? false))
        )
          continue;
        const point = {
          x: x * tileSize + tileSize / 2,
          height: elevationAt(elevation, x, y) * ELEVATION_UNIT_PX,
          z: (y + 1) * tileSize,
        };
        const peach = tile === VIEW.ORCHARD_PEACH || tile === VIEW.ORCHARD_PEACH_ALT;
        const tree = !sakura && aomoriOrchard && !peach && scene.textures.exists(AOMORI_APPLE_TREE);
        const texture = ridge
          ? ridgeKey
          : sakura
            ? AOMORI_SAKURA_TREE
            : tree
              ? AOMORI_APPLE_TREE
              : PROP_TEXTURE;
        const image = scene.add
          .image(
            point.x,
            point.z,
            texture,
            ridge
              ? Number(tile === VIEW.RIDGE2)
              : sakura
                ? undefined
                : tree
                  ? appleTreeFrame(x, y)
                  : Number(peach),
          )
          .setOrigin(0.5, 1)
          .setDepth(point.z);
        props.push({ image, point });
      }
  };

  const update = () => {
    const camera = scene.cameras.main;
    const width = camera.width / camera.zoom;
    const height = camera.height / camera.zoom;
    const centerX = camera.scrollX + camera.width / 2;
    const centerZ = camera.scrollY + camera.height / 2;
    const resized = width !== projectedWidth || height !== projectedHeight;
    // Animated actors are still projected in prepareRender. Terrain geometry depends only on this view.
    if (!resized && centerX === lastCenterX && centerZ === lastCenterZ) return;
    lastCenterX = centerX;
    lastCenterZ = centerZ;
    if (
      !terrainBounds ||
      !boundsCoverCamera(terrainBounds, camera, tileSize, elevation.width, elevation.height)
    ) {
      const nextBounds = visibleBounds(camera, tileSize, elevation.width, elevation.height);
      const key = boundsKey(nextBounds);
      terrainBounds = nextBounds;
      if (key !== currentBounds) {
        currentBounds = key;
        rebuild(nextBounds);
      }
    }
    const fieldCamera = createField3dCamera({ targetX: centerX, targetZ: centerZ, viewportHeight: height });
    for (let index = 0; index < cliffFaces.length; index++) {
      cliffMeshFaces[index]!.alpha = isCliffFaceVisible(cliffFaces[index]!, fieldCamera) ? 1 : 0;
    }
    const projectedPoint = { x: 0, y: 0, depth: 0, scale: 0 };
    for (const [mesh, points] of [
      [topMesh, topPoints],
      [faceMesh, facePoints],
    ] as const) {
      mesh.setPosition(centerX, centerZ);
      if (resized) {
        mesh.setSize(width, height);
        mesh.setOrtho(width, height, -2000, 2000);
      }
      for (let index = 0; index < points.length; index++) {
        const projected = projectField3dPoint(points[index]!, fieldCamera, projectedPoint);
        const vertex = mesh.vertices[index]!;
        vertex.x = projected.x;
        vertex.y = -projected.y;
        // The orthographic mesh flips Z before sorting faces from far to near.
        vertex.z = projected.depth;
      }
      // Projection happens after Phaser's UpdateList. Refresh the transformed vertex cache now,
      // including the first frame after a bounds rebuild, so an empty mesh is never presented.
      (
        mesh as unknown as {
          preUpdate(time: number, delta: number): void;
        }
      ).preUpdate(scene.time.now, scene.game.loop.delta);
    }
    projectedWidth = width;
    projectedHeight = height;
    for (const group of occluders) group.project(fieldCamera);
    rimGraphics.clear().setPosition(centerX, centerZ);
    rimGraphics.lineStyle(0.65, rimColor, 0.8);
    for (const [start, end] of rims) {
      const a = projectField3dPoint(start, fieldCamera);
      const b = projectField3dPoint(end, fieldCamera);
      rimGraphics.lineBetween(a.x, a.y, b.x, b.y);
    }
    for (const prop of props) {
      const projected = projectField3dPoint(prop.point, fieldCamera);
      const ridge = prop.image.texture.key === ridgeKey;
      const detailed =
        prop.image.texture.key === AOMORI_APPLE_TREE || prop.image.texture.key === AOMORI_SAKURA_TREE;
      const scale =
        projected.scale *
        (detailed ? 21 / prop.image.width : ridge ? RIDGE_PROP_WIDTH / prop.image.width : 0.85);
      prop.image
        .setPosition(centerX + projected.x, centerZ + projected.y)
        .setScale(scale, ridge ? scale * RIDGE_PROP_VERTICAL_SCALE : scale);
      if (ridge) maskImageBehindTerrain(prop.image, prop.point, projected.depth, centerX, centerZ);
    }
  };

  const heroBounds = new Phaser.Geom.Rectangle();
  const treeBounds = new Phaser.Geom.Rectangle();
  const occludedBounds = new Phaser.Geom.Rectangle();

  // Cut out parts of images that are covered by higher terrain in front of them.
  const maskImageBehindTerrain = (
    building: Phaser.GameObjects.Image,
    point: Field3dPoint,
    depth: number,
    centerX: number,
    centerZ: number,
  ) => {
    let entry = terrainMasks.get(building);
    if (building.mask && building.mask !== entry?.mask) return;
    const bounds = building.getBounds(occludedBounds);
    entry?.graphics.clear();
    let hasOccluder = false;
    const addTriangle = (
      a: Phaser.Geom.Mesh.Vertex,
      b: Phaser.Geom.Mesh.Vertex,
      c: Phaser.Geom.Mesh.Vertex,
    ) => {
      if (Math.max(a.z, b.z, c.z) >= depth) return;
      if (
        centerX + Math.max(a.x, b.x, c.x) < bounds.left ||
        centerX + Math.min(a.x, b.x, c.x) > bounds.right ||
        centerZ - Math.min(a.y, b.y, c.y) < bounds.top ||
        centerZ - Math.max(a.y, b.y, c.y) > bounds.bottom
      )
        return;
      if (!entry) {
        const graphics = scene.make.graphics({ x: centerX, y: centerZ }, false);
        entry = { graphics, mask: graphics.createGeometryMask().setInvertAlpha() };
        terrainMasks.set(building, entry);
      }
      if (!hasOccluder) entry.graphics.setPosition(centerX, centerZ).fillStyle(0xffffff);
      entry.graphics.fillTriangle(a.x, -a.y, b.x, -b.y, c.x, -c.y);
      hasOccluder = true;
    };
    for (const group of occluders) {
      if (
        group.maxHeight <= point.height ||
        group.right < bounds.left - centerX ||
        group.left > bounds.right - centerX ||
        group.bottom < bounds.top - centerZ ||
        group.top > bounds.bottom - centerZ
      )
        continue;
      for (const { face, height } of group.triangles) {
        if (height > point.height && face.alpha > 0) addTriangle(face.vertex1, face.vertex2, face.vertex3);
      }
    }
    if (hasOccluder && entry) building.setMask(entry.mask);
    else if (entry && building.mask === entry.mask) building.clearMask();
  };

  const buildingBounds: { depth: number; bounds: Phaser.Geom.Rectangle }[] = [];
  const enemyBounds: typeof buildingBounds = [];
  const projectBillboards = () => {
    buildingBounds.length = 0;
    enemyBounds.length = 0;
    if (!playerSprite?.active)
      playerSprite = scene.children.list.find(
        (child): child is Phaser.GameObjects.Sprite =>
          child instanceof Phaser.GameObjects.Sprite && child.getData(PLAYER_BILLBOARD_DATA_KEY) === true,
      );
    let hero: { depth: number; bounds: Phaser.Geom.Rectangle } | null = null;
    const camera = scene.cameras.main;
    const height = camera.height / camera.zoom;
    const centerX = camera.scrollX + camera.width / 2;
    const centerZ = camera.scrollY + camera.height / 2;
    const bounds = terrainBounds ?? visibleBounds(camera, tileSize, elevation.width, elevation.height);
    const fieldCamera = createField3dCamera({ targetX: centerX, targetZ: centerZ, viewportHeight: height });
    const left = bounds.x * tileSize;
    const top = bounds.y * tileSize;
    const right = (bounds.x + bounds.width) * tileSize;
    const bottom = (bounds.y + bounds.height) * tileSize;
    projectedBillboards = [];
    for (const child of scene.children.list) {
      if (!(child instanceof Phaser.GameObjects.Image || child instanceof Phaser.GameObjects.Sprite))
        continue;
      if (
        !child.visible ||
        child.texture.key === PROP_TEXTURE ||
        child.texture.key === AOMORI_APPLE_TREE ||
        child.texture.key === AOMORI_SAKURA_TREE ||
        child.texture.key === ridgeKey ||
        child.scrollFactorX !== 1 ||
        child.scrollFactorY !== 1
      )
        continue;
      const storedElevation = child.getData(FIELD_ELEVATION_DATA_KEY);
      const point = fieldPointForBillboard(
        elevation,
        tileSize,
        child.x,
        child.y,
        typeof storedElevation === 'number' ? storedElevation : undefined,
      );
      const key = child.texture.key;
      const building =
        child instanceof Phaser.GameObjects.Image &&
        (key.startsWith('field.landmarks.') ||
          key.startsWith('fld.struct.') ||
          key.startsWith('fld.station.') ||
          key === 'fld.icon.town');
      const enemy = aomoriOrchard && child.getData(ENEMY_BILLBOARD_DATA_KEY) === true;
      if (building || enemy) {
        const fixedBounds = child.getBounds();
        fixedBounds.y += fieldOcclusionY(point) - child.y;
        (building ? buildingBounds : enemyBounds).push({ depth: child.depth, bounds: fixedBounds });
      }
      if (point.x < left || point.x > right || point.z < top || point.z > bottom) continue;
      projectedBillboards.push({
        object: child,
        x: child.x,
        y: child.y,
        scaleX: child.scaleX,
        scaleY: child.scaleY,
      });
      const projected = projectField3dPoint(point, fieldCamera);
      child
        .setPosition(centerX + projected.x, centerZ + projected.y)
        .setScale(child.scaleX * projected.scale, child.scaleY * projected.scale);
      if (
        child instanceof Phaser.GameObjects.Image &&
        (child.texture.key === 'fld.icon.town' || child.texture.key.startsWith('fld.station.'))
      ) {
        maskImageBehindTerrain(child, point, projected.depth, centerX, centerZ);
      }
      if (child === playerSprite) hero = { depth: child.depth, bounds: child.getBounds(heroBounds) };
    }
    return hero;
  };

  const restoreBillboards = () => {
    for (const billboard of projectedBillboards)
      billboard.object.setPosition(billboard.x, billboard.y).setScale(billboard.scaleX, billboard.scaleY);
    projectedBillboards = [];
  };

  const prepareRender = () => {
    // Keep the terrain and its billboards on the same fractional projection.
    // Phaser otherwise rounds camera scroll after this pass and snaps sprites separately.
    scene.cameras.main.setRoundPixels(false);
    update();
    const hero = projectBillboards();
    for (const prop of props) {
      const ridge = prop.image.texture.key === ridgeKey;
      const apple = prop.image.texture.key === AOMORI_APPLE_TREE;
      const detailed = apple || prop.image.texture.key === AOMORI_SAKURA_TREE;
      const width = ridge ? RIDGE_PROP_WIDTH : detailed ? 21 : prop.image.width * 0.85;
      const height = (width * prop.image.height * (ridge ? RIDGE_PROP_VERTICAL_SCALE : 1)) / prop.image.width;
      const bottom = fieldOcclusionY(prop.point);
      const fixedBounds = {
        left: prop.point.x - width / 2,
        right: prop.point.x + width / 2,
        top: bottom - height,
        bottom,
      };
      const hidesEnemy = apple && terrainPropObscuresBillboard(prop.point.z, fixedBounds, enemyBounds);
      prop.image.setVisible(
        !hidesEnemy && !terrainPropObscuresBillboard(prop.point.z, fixedBounds, buildingBounds),
      );
      if (ridge) continue;
      const depth = orchardTreeDepth(prop.point.z, prop.image.getBounds(treeBounds), hero);
      if (prop.image.depth !== depth) prop.image.setDepth(depth);
    }
    // Phaser sorts before PRE_RENDER, so apply any new tree depths before drawing.
    scene.sys.depthSort();
  };

  scene.events.on(Phaser.Scenes.Events.PRE_RENDER, prepareRender);
  scene.events.on(Phaser.Scenes.Events.RENDER, restoreBillboards);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.events.off(Phaser.Scenes.Events.PRE_RENDER, prepareRender);
    scene.events.off(Phaser.Scenes.Events.RENDER, restoreBillboards);
    restoreBillboards();
    topMesh.destroy();
    faceMesh.destroy();
    rimGraphics.destroy();
    for (const [building, { graphics, mask }] of terrainMasks) {
      if (building.mask === mask) building.clearMask();
      mask.destroy();
      graphics.destroy();
    }
    for (const prop of props) prop.image.destroy();
  });
  update();
  return true;
}
