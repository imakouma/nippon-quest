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
import { fitBattleModel } from './geometry';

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
  return mesh && fitBattleModel(mesh);
}
