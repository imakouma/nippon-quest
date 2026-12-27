import { Scenery } from '../scenery';
import { RoomArt } from './art';
import { furnishHome } from './home';
import { shopkeeper } from './keeper';
import { furnishTrade } from './trades';
import type { Furnishing, House } from './plan';
import { buildShell } from './shell';

export function drawPiece(stage: Scenery, house: House, { kind, x, z, w, d }: Furnishing) {
  const a = new RoomArt(stage, x + (w - 1) / 2, z + (d - 1) / 2);
  switch (kind) {
    case 'keeper':
      if (house.role !== 'home') shopkeeper(a, house.role);
      return;
    case 'bed':
    case 'table':
    case 'stool':
    case 'hearth':
    case 'kitchen':
    case 'dresser':
    case 'plant':
    case 'bookcase':
    case 'appleBasket':
    case 'desk':
    case 'sofa':
      return furnishHome(a, kind, w, d);
    default:
      return furnishTrade(a, kind, w, d);
  }
}

export function buildRoom(house: House, room: Furnishing[]) {
  const stage = new Scenery();
  buildShell(new RoomArt(stage), house);
  for (const f of room) drawPiece(stage, house, f);
  return stage;
}
