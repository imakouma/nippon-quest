import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ROAD_TILE } from '../../src/core/world/ground';
import { entranceIconScale } from '../../src/rendering/overworld/entranceIcons';
import { chubuTown, isChubuTown } from './chubuTown';
import { awajiStage, isKinkiTown, kinkiTown } from './kinkiTown';
import { isWestTown, westTown } from './westTown';
import { kyushuNorthModel } from './kyushuNorth';
import { isInset, outdoorTarget, type RegionId } from './regions';
import { createCottage } from './cottage';
import { sapporoLodge } from './sapporo';
import { ferryPier, kantoTown } from './kantoTown';
import { field } from './field';
import { Scenery } from './scenery';
import { addStructure } from './structures';
import { station } from './station';

const box = new T.BoxGeometry();
const soft = new RoundedBoxGeometry(1, 1, 1, 1, 0.12);
const stone = new T.DodecahedronGeometry(0.5);
const oval = new T.SphereGeometry(0.5, 12, 8);
const timber = 0x754025;
const brass = 0xffce4c;
const blue = 0x213b59;
const starProfile = new T.Shape(
  Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5;
    const r = i % 2 ? 0.102 : 0.21;
    return new T.Vector2(Math.sin(a) * r, Math.cos(a) * r);
  }),
);
const star = new T.ExtrudeGeometry(starProfile, { depth: 0.19, bevelEnabled: false });
star.translate(0, 0, -0.095);

function entrance(s: Scenery, x: number, y: number, z: number, target: string, regionId: RegionId) {
  if (target.endsWith('-town')) {
    if (
      regionId === 'tokyo' ||
      regionId === 'kanagawa' ||
      regionId === 'chiba' ||
      regionId === 'tochigi' ||
      regionId === 'gunma'
    ) {
      const town = kantoTown(regionId);
      town.position.set(x, y, z - 0.86);
      s.model(town);
      return;
    }
    if (isWestTown(regionId) || isKinkiTown(regionId) || isChubuTown(regionId)) {
      const town = isWestTown(regionId)
        ? westTown(regionId)
        : isKinkiTown(regionId)
          ? kinkiTown(regionId)
          : chubuTown(regionId);
      town.position.set(x, y, z - 0.79);
      s.model(town);
      return;
    }
    if (isInset(regionId)) return;
    const town = regionId === 'hokkaido' ? sapporoLodge() : createCottage(regionId);
    const span = entranceIconScale(target);
    const heightScale = regionId === 'aomori' ? 0.34 : 0.29;
    town.scale.set(span * 0.28, span * heightScale, span * 0.245);
    // Align the doorstep with the marker and leave the player in front of it on entry.
    town.position.set(x, y, z - 1.45 * town.scale.z);
    s.model(town);
  } else if (target.endsWith('-dungeon')) {
    s.put(stone, 0x9b6f54, x, y + 0.38, z - 0.29, 1.35, 1.34, 1.04);
    s.put(oval, 0x261f34, x, y + 0.17, z + 0.14, 0.65, 0.96, 0.23);
    for (let i = 0; i < 7; i++) {
      const angle = (i * Math.PI) / 6;
      s.put(
        stone,
        i % 2 ? 0xc69266 : 0xd9ab76,
        x + Math.cos(angle) * 0.39,
        y + 0.18 + Math.sin(angle) * 0.53,
        z + 0.16,
        0.33,
        0.4,
        0.33,
        angle,
      );
    }
  } else if (target === 'hokkaido-secret') {
    // The secret entrance is one tile south of the spawn. Keep the gate
    // inside that cell and below Haru's feet in the opening view.
    for (const side of [-1, 1]) {
      s.put(soft, 0x8d8983, x + side * 0.349, y + 0.239, z + 0.23, 0.229, 0.479, 0.414);
      s.put(soft, 0xeee3cb, x + side * 0.349, y + 0.518, z + 0.23, 0.286, 0.118, 0.449);
      s.put(soft, 0x36605a, x + side * 0.349, y + 0.609, z + 0.23, 0.323, 0.092, 0.487);
    }
    s.put(box, 0x684233, x, y + 0.196, z + 0.26, 0.476, 0.391, 0.214);
    s.put(soft, 0xcebb93, x, y + 0.436, z + 0.25, 0.471, 0.088, 0.249);
    s.put(box, brass, x, y + 0.24, z + 0.371, 0.132, 0.134, 0.037);
  } else if (target.endsWith('-secret')) {
    for (const side of [-1, 1]) {
      const cx = x + side * 0.43;
      s.put(soft, 0x9ba4b4, cx, y + 0.5, z, 0.35, 1, 0.55);
      for (const dx of [-0.1, 0.1]) s.put(box, 0xe3e1d9, cx + dx, y + 1.05, z, 0.129, 0.19, 0.52);
    }
    s.put(soft, 0xd6d5ce, x, y + 0.76, z, 0.8, 0.36, 0.42);
    s.put(box, 0x493336, x, y + 0.32, z, 0.53, 0.64, 0.14);
    s.put(box, blue, x, y + 1.23, z, 0.055, 0.81, 0.055);
    s.put(box, 0xe04436, x + 0.16, y + 1.49, z, 0.31, 0.2, 0.04);
  }
}

function islandPier(x: number, z: number, { tileAt, fieldWidth, fieldHeight }: typeof field) {
  // Match the ferryman's search for open water, including north- and south-facing ports.
  const dock = ferryPier(true);
  let longest = 0;
  for (const [dx, dz] of [
    [0, 1],
    [-1, 0],
    [1, 0],
    [0, -1],
  ] as const) {
    let run = 0;
    for (let i = 1; i <= 4; i++) {
      const col = x + dx * i;
      const row = z + dz * i;
      if (col < 0 || row < 0 || col >= fieldWidth || row >= fieldHeight || tileAt(col, row) !== 3) break;
      run++;
    }
    if (run <= longest) continue;
    longest = run;
    dock.rotation.y = Math.atan2(-dz, dx);
    // Amakusa's inlet is only one tile deep. Keep the hull inside narrow coves too.
    const clear = (d: number) =>
      tileAt(x + dx * d + dz, z + dz * d + dx) === 3 && tileAt(x + dx * d - dz, z + dz * d - dx) === 3;
    const span = clear(1) && (run === 1 || clear(2)) ? 1 : 0.47;
    dock.scale.set(run === 1 ? 0.57 : 1, 1, span);
  }
  return dock;
}

export function buildBuildings(scene: Scenery, source = field, interactiveChests = isInset(source.id)) {
  const { id: regionId, height, objects, tileAt, tileSize, treeAt } = source;
  const bounds: T.Box3[] = [];
  const identity = new T.Matrix4();
  for (const object of objects) {
    const s = new Scenery();
    const x = object.x / tileSize;
    const z = object.y / tileSize;
    const y = height(x, z);
    const story = object.type === 'event' && object.name.startsWith('story.');
    const isSign =
      story ||
      object.type === 'landmark' ||
      (object.type === 'event' && source.area.events.some((e) => e.trigger.objectName === object.name));
    const prop = (key: string) => object.properties?.find((p) => p.name === key)?.value;
    if (object.type === 'structure') {
      const w = (object.width ?? tileSize) / tileSize;
      const d = Number(prop('h') ?? 1);
      addStructure(s, String(prop('kind')), x + (w - 1) / 2, y, z + (d - 1) / 2, w, d);
    } else if (
      (object.type === 'transition' && outdoorTarget(prop('targetMap'))) ||
      (object.type === 'interPrefectureLink' && prop('travelMode') === 'ferry')
    ) {
      const dock = isInset(regionId) ? islandPier(x, z, source) : ferryPier(tileAt(x + 1, z) === 3);
      dock.position.set(x, y, z);
      s.model(dock);
    } else if (object.type === 'transition') {
      entrance(s, x, y, z, String(prop('targetMap')), regionId);
    } else if (
      object.type === 'interPrefectureLink' &&
      prop('infrastructure') === 'tunnel' &&
      prop('travelMode') === 'rail'
    ) {
      // The link tile is the platform entrance. Keep the concourse behind it.
      station(s, x, y, z - 0.65);
    } else if (object.type === 'regionGate' || object.type === 'interPrefectureLink') {
      // Orient the open gate across the road so its posts don't block an east-west crossing.
      const across =
        tileAt(x - 1, z) === ROAD_TILE &&
        tileAt(x + 1, z) === ROAD_TILE &&
        (tileAt(x, z - 1) !== ROAD_TILE || tileAt(x, z + 1) !== ROAD_TILE);
      const yaw = across ? Math.PI / 2 : 0;
      for (const side of [-1, 1]) {
        const px = x + (across ? 0 : side * 0.71);
        const pz = z + (across ? side * 0.71 : 0);
        s.put(box, timber, px, y + 1.25, pz, 0.14, 2.5, 0.14);
        s.put(soft, 0x89837d, px, y + 0.11, pz, 0.23, 0.22, 0.24);
        s.put(box, 0xcb8c4a, px, y + 2.22, pz, 0.21, 0.09, 0.2);
      }
      s.put(box, timber, x, y + 2.39, z, 1.73, 0.16, 0.25, 0, yaw);
      s.put(soft, object.type === 'regionGate' ? 0x984033 : blue, x, y + 2.49, z, 1.85, 0.12, 0.37, 0, yaw);
      s.put(box, brass, x, y + 2.33, z, 0.3, 0.19, 0.29);
    } else if (object.type === 'chest' || object.type === 'specialty') {
      if (interactiveChests) {
        // Leave room behind the moving lid. The interactive chest is drawn separately.
        bounds.push(
          new T.Box3(new T.Vector3(x - 0.5, y - 0.01, z - 0.75), new T.Vector3(x + 0.5, y + 1.25, z + 0.5)),
        );
        continue;
      }
      s.put(soft, timber, x, y + 0.2, z, 0.69, 0.4, 0.55);
      s.put(soft, 0xd94831, x, y + 0.44, z, 0.71, 0.22, 0.56);
      for (const side of [-1, 1]) s.put(soft, brass, x + side * 0.245, y + 0.28, z, 0.07, 0.57, 0.58);
      s.put(box, brass, x, y + 0.33, z + 0.28, 0.14, 0.14, 0.04);
    } else if (
      regionId === 'kumamoto-enclave' &&
      (object.name === 'lm_sakitsu' || object.name === 'lm_amakusa-iruka')
    ) {
      // Amakusa has two ordinary markers instead of an atlas layer. Keep each inside its own cell.
      const mark = kyushuNorthModel(
        object.name === 'lm_sakitsu' ? 'kumamoto-amakusa-03' : 'kumamoto-amakusa-07',
      )!;
      const bounds = new T.Box3().setFromObject(mark);
      const size = bounds.getSize(new T.Vector3());
      const center = bounds.getCenter(new T.Vector3());
      const scale = 0.93 / Math.max(size.x, size.z);
      mark.scale.setScalar(scale);
      mark.position.set(x - center.x * scale, y - bounds.min.y * scale, z - center.z * scale);
      s.model(mark);
    } else if (object.name === 'lm_awaji-ningyo') {
      const stage = awajiStage();
      stage.position.set(x, y, z - 0.12);
      s.model(stage);
    } else if (isSign) {
      placeSign(s, x, y, z);
    }
    if (
      isSign &&
      (object.name === 'lm_awaji-ningyo' ||
        object.name === 'lm_sakitsu' ||
        object.name === 'lm_amakusa-iruka')
    ) {
      // These three landmarks already have a miniature in place of the wooden board.
      s.put(star, 0xcbd2dd, x, s.bounds().max.y + 0.29, z, 1, 1, 1);
    }
    const footprint = s.bounds();
    if (!footprint.isEmpty()) {
      // A crown one row in front can cover the sign without touching the board.
      // Only vegetation uses this space. Walking and interaction tiles stay unchanged.
      if (isSign) {
        footprint.max.z = z + 0.75;
        // At a story stop the party stands on the approach, one tile beyond the reader.
        // Leave both the board and the small companion clear of foreground crowns.
        if (regionId === 'aomori' && object.type === 'event') {
          footprint.min.x = x - 1.7;
          footprint.max.x = x + 1.7;
          footprint.max.z = z + 2;
        }
        // On a ledge the second row can also project over the star, as at Wa Rasse.
        for (const row of [z + 1, z + 2]) {
          if (!treeAt(x, row)) continue;
          const ground = height(x, row);
          if (row > z + 1 && ground <= y) continue;
          footprint.max.z = Math.max(footprint.max.z, row);
          footprint.max.y = Math.max(footprint.max.y, ground + 0.65);
        }
      }
      bounds.push(footprint);
      // Reserve the sightline even before the corresponding story event becomes visible.
      if (!story) scene.stamp(s, identity);
    }
  }
  return bounds;
}

export function placeSign(s: Scenery, x: number, y: number, z: number, memorial = false) {
  if (memorial) {
    s.put(star, 0xcbd2dd, x, y + 1.44, z - 0.31, 1, 1, 1);
    return;
  }
  s.put(box, timber, x, y + 0.41, z - 0.19, 0.145, 0.82, 0.145);
  s.put(soft, 0x643621, x, y + 0.79, z - 0.19, 0.88, 0.62, 0.14);
  s.put(soft, 0xa86738, x, y + 0.79, z - 0.19, 0.8, 0.53, 0.16);
  s.put(star, 0xcbd2dd, x, y + 0.79, z - 0.19, 1, 1, 1);
}

// Synchronize the star on the actual board, or above the underlying 3D landmark.
export function bindSignStars(scene: T.Object3D) {
  const stars = new Map<string, { mesh: T.InstancedMesh; index: number; tint: number }>();
  const matrix = new T.Matrix4();
  const color = new T.Color();
  scene.traverse((mesh) => {
    if (!(mesh instanceof T.InstancedMesh) || mesh.geometry !== star) return;
    for (let index = 0; index < mesh.count; index++) {
      mesh.getMatrixAt(index, matrix);
      const x = Math.round(matrix.elements[12]);
      const z = Math.round(matrix.elements[14]);
      stars.set(x + ',' + z, { mesh, index, tint: 0xcbd2dd });
    }
  });
  return (x: number, z: number, key: string) => {
    const tint =
      key === 'fld.sign'
        ? 0xcbd2dd
        : key === 'fld.sign.todo'
          ? 0xffffff
          : key === 'fld.sign.done'
            ? brass
            : undefined;
    if (tint === undefined) return false;
    const target = stars.get(x + ',' + z);
    if (!target) return false;
    if (tint !== target.tint) {
      target.mesh.setColorAt(target.index, color.setHex(tint));
      target.mesh.instanceColor!.needsUpdate = true;
      target.tint = tint;
    }
    return true;
  };
}
