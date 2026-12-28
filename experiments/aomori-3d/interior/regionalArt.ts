import type { TownId } from './towns';
import type { RoomArt } from './art';
import { craftNorth } from './craftNorth';
import { craftSouth } from './craftSouth';

import { craftEast, eastTextiles, type EastTown } from './craftEast';
import { craftWest, westTextiles } from './craftWest';

const eastern = (id: TownId): id is EastTown => Object.hasOwn(eastTextiles, id);
export const textiles = {
  ...eastTextiles,
  ...westTextiles,
  hokkaido: 0x21637b,
  iwate: 0x922e23,
  akita: 0xa85119,
  miyagi: 0x167263,
  yamagata: 0x88395e,
  fukushima: 0xbb3948,
};
export function localPiece(
  a: RoomArt,
  town: TownId,
  kind: 'emblem' | 'specialty' | 'workbench' | 'keepsake',
) {
  if (town === 'aomori') throw new Error('Use the original apple furnishings');
  if (town === 'hokkaido' || town === 'iwate' || town === 'akita') craftNorth(a, town, kind);
  else if (town === 'miyagi' || town === 'yamagata' || town === 'fukushima') craftSouth(a, town, kind);
  else if (eastern(town)) craftEast(a, town, kind);
  else craftWest(a, town, kind);
}
