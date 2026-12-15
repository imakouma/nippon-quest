import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ROAD_TILE } from '../../src/core/world/ground';
import { entranceIconScale } from '../../src/rendering/overworld/entranceIcons';
import { createCottage } from './cottage';
import { height, objects, tileAt, tileSize } from './field';
import type { Scenery } from './scenery';
import { addStructure } from './structures';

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

// The station's three-tile façade follows the field's 64 px marker at 0.75 scale.
function station(s: Scenery, x: number, y: number, z: number) {
  s.put(soft, 0x9ba8ae, x, y + 0.07, z - 0.28, 2.98, 0.14, 1.1);
  s.put(box, 0xfff9e7, x, y + 0.54, z - 0.38, 2.72, 0.92, 0.76);
  for (const side of [-1, 1]) {
    const pane = x + 0.83 * side;
    s.put(box, blue, pane, y + 0.56, z, 0.8, 0.52, 0.06);
    s.put(box, 0x61bed8, pane, y + 0.56, z + 0.035, 0.7, 0.42, 0.04);
    s.put(box, 0xdce6e6, pane, y + 0.56, z + 0.06, 0.033, 0.44, 0.03);
    s.put(box, blue, x + side * 0.155, y + 0.47, z + 0.01, 0.31, 0.71, 0.08);
    s.put(box, 0x4293bc, x + side * 0.14, y + 0.45, z + 0.06, 0.226, 0.63, 0.04);
  }
  s.put(soft, blue, x, y + 1, z - 0.32, 2.9, 0.16, 1.02);
  s.put(box, 0xf9d97f, x, y + 0.96, z + 0.2, 0.99, 0.14, 0.05);
  for (let i = -2; i <= 2; i++) s.put(box, blue, x + i * 0.16, y + 0.96, z + 0.23, 0.08, 0.07, 0.02);
  // Shinkansen on the elevated line. The curved cab points east.
  s.put(soft, 0xf3fbff, x - 0.25, y + 1.26, z - 0.38, 1.87, 0.35, 0.49);
  s.put(oval, 0xf3fbff, x + 0.7, y + 1.21, z - 0.38, 1.16, 0.28, 0.49);
  s.put(soft, blue, x + 0.67, y + 1.32, z - 0.38, 0.31, 0.11, 0.46, -0.3);
  s.put(soft, 0x179376, x - 0.03, y + 1.13, z - 0.38, 2.21, 0.074, 0.505);
  for (let i = 0; i < 6; i++) s.put(soft, blue, x - 1 + i * 0.251, y + 1.3, z - 0.131, 0.14, 0.11, 0.036);
}

function entrance(s: Scenery, x: number, y: number, z: number, target: string) {
  if (target.endsWith('-town')) {
    const town = createCottage();
    const span = entranceIconScale(target);
    town.scale.set(span / 5.18, span / 3.72, span / 4.72);
    // Align the doorstep with the marker and leave the player in front of it on entry.
    town.position.set(x, y, z - 1.24 * town.scale.z);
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

export function buildBuildings(s: Scenery) {
  for (const object of objects) {
    const x = object.x / tileSize;
    const z = object.y / tileSize;
    const y = height(x, z);
    const prop = (key: string) => object.properties?.find((p) => p.name === key)?.value;
    if (object.type === 'structure') {
      const w = (object.width ?? tileSize) / tileSize;
      const d = Number(prop('h') ?? 1);
      addStructure(s, String(prop('kind')), x + (w - 1) / 2, y, z + (d - 1) / 2, w, d);
    } else if (object.type === 'transition') {
      entrance(s, x, y, z, String(prop('targetMap')));
    } else if (object.type === 'interPrefectureLink' && prop('placeId') === 'shin-aomori-station') {
      station(s, x, y, z);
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
      s.put(soft, timber, x, y + 0.2, z, 0.69, 0.4, 0.55);
      s.put(soft, 0xd94831, x, y + 0.44, z, 0.71, 0.22, 0.56);
      for (const side of [-1, 1]) s.put(soft, brass, x + side * 0.245, y + 0.28, z, 0.07, 0.57, 0.58);
      s.put(box, brass, x, y + 0.33, z + 0.28, 0.14, 0.14, 0.04);
    } else if (object.type === 'landmark' || (object.type === 'event' && object.name.startsWith('ev_'))) {
      s.put(box, timber, x, y + 0.41, z - 0.19, 0.145, 0.82, 0.145);
      s.put(soft, 0x643621, x, y + 0.79, z - 0.19, 0.88, 0.62, 0.14);
      s.put(soft, 0xa86738, x, y + 0.79, z - 0.19, 0.8, 0.53, 0.16);
      s.put(star, 0xcbd2dd, x, y + 0.79, z - 0.19, 1, 1, 1);
    }
  }
}
