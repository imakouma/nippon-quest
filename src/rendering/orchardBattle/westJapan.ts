import { westHeritage } from './westHeritage';
import { westCoast } from './westCoast';
import { centralParts } from './centralParts';
import { inlandParts } from './inlandParts';
import { islandParts } from './islandParts';
import { westernLeader } from './westBosses/leaders';
import { beasts } from './westBosses/beasts';
import { landmarks } from './westBosses/landmarks';
import { spirits } from './westBosses/spirits';
import { tides } from './westBosses/tides';
import { hasWestJapanModel } from './westRoster';
import { westKinki } from './westKinki';
import { westInland } from './westInland';
import { westIslands } from './westIslands';
import { westCentral } from './westCentral';
import { westGuardians } from './westGuardians';

export function westJapanModel(id: string) {
  // No separate drawing means keep the existing mesh when a boss changes strategy.
  if (!hasWestJapanModel(id.replace(/\.p0$/, ''))) return;
  const mesh =
    westKinki(id) ??
    westInland(id) ??
    westIslands(id) ??
    westCentral(id) ??
    westGuardians(id) ??
    westHeritage(id) ??
    westCoast(id) ??
    centralParts(id) ??
    inlandParts(id) ??
    islandParts(id) ??
    westernLeader(id) ??
    beasts(id) ??
    landmarks(id) ??
    spirits(id) ??
    tides(id);
  if (!mesh) return;
  const v = mesh.vertices;
  let low = Infinity,
    high = -Infinity,
    left = Infinity,
    right = -Infinity;
  for (let i = 0; i < v.length; i += 9) {
    left = Math.min(left, v[i]!);
    right = Math.max(right, v[i]!);
    low = Math.min(low, v[i + 1]!);
    high = Math.max(high, v[i + 1]!);
  }
  const scale = 1.9 / (high - low);
  for (let i = 0; i < v.length; i += 9) {
    v[i] = (v[i]! - (left + right) / 2) * scale;
    v[i + 1] = (v[i + 1]! - low) * scale;
    v[i + 2] = v[i + 2]! * scale;
  }
  return mesh;
}
