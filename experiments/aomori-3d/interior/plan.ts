import { townMaps, type TownId } from './towns';
import type { Point } from '../field';
import type { HomePiece } from './home';
import type { TradePiece } from './trades';

import { townDoorsteps, type House, type Service } from './doorsteps';
export { services, type House, type Service } from './doorsteps';

export function townPlan(id: TownId) {
  return townDoorsteps(id, townMaps[id]);
}
export const { townStart, nearField, townPeople, walkTown, homes, availableDoor } = townPlan('aomori');

export const entry = { x: 6, z: 6 };
export const threshold = { x: 6, z: 7 };
export type Piece = HomePiece | TradePiece | 'keeper' | 'specialty' | 'workbench' | 'keepsake';
export type Furnishing = { kind: Piece; x: number; z: number; w: number; d: number };
const dimensions: Partial<Record<Piece, [number, number]>> = {
  specialty: [2, 1],
  workbench: [3, 2],
  bed: [2, 3],
  table: [2, 2],
  hearth: [2, 2],
  kitchen: [3, 1],
  dresser: [2, 1],
  bookcase: [2, 1],
  desk: [2, 1],
  sofa: [2, 1],
  counter: [5, 1],
  produce: [2, 1],
  potions: [2, 1],
  forge: [3, 2],
  toolRack: [2, 1],
  mirror: [2, 1],
  display: [2, 1],
  trophy: [2, 1],
  mail: [2, 1],
};
const item = (kind: Piece, x: number, z: number): Furnishing => {
  const [w, d] = dimensions[kind] ?? [1, 1];
  return { kind, x, z, w, d };
};
const residential = [
  [
    item('bed', 0, 0),
    item('dresser', 2, 0),
    item('kitchen', 9, 0),
    item('sofa', 5, 1),
    item('table', 5, 3),
    item('stool', 7, 4),
    item('appleBasket', 10, 5),
  ],
  [
    item('kitchen', 1, 0),
    item('bookcase', 5, 0),
    item('bookcase', 7, 0),
    item('bed', 11, 0),
    item('desk', 2, 3),
    item('stool', 3, 4),
    item('sofa', 9, 4),
  ],
  [
    item('bed', 1, 0),
    item('dresser', 4, 0),
    item('kitchen', 9, 0),
    item('hearth', 6, 3),
    item('stool', 5, 4),
    item('stool', 8, 3),
    item('appleBasket', 2, 5),
  ],
  [
    item('bookcase', 1, 0),
    item('desk', 4, 0),
    item('stool', 4, 1),
    item('bed', 10, 0),
    item('table', 3, 4),
    item('sofa', 7, 2),
    item('appleBasket', 10, 4),
  ],
];
// Furniture footprints are a local design, independent from the original outdoor collision layer.
const interiors: Record<Service, Furnishing[]> = {
  shop: [
    item('potions', 0, 0),
    item('produce', 2, 0),
    item('potions', 8, 0),
    item('dresser', 10, 0),
    item('produce', 1, 3),
    item('appleBasket', 0, 4),
    item('produce', 10, 3),
    item('appleBasket', 11, 4),
    item('till', 9, 2),
  ],
  inn: [
    item('bed', 0, 0),
    item('bed', 2, 0),
    item('bed', 10, 0),
    item('dresser', 8, 0),
    item('hearth', 2, 4),
    item('stool', 4, 5),
    item('sofa', 9, 4),
    item('appleBasket', 11, 5),
  ],
  smith: [
    item('forge', 0, 0),
    item('toolRack', 3, 0),
    item('toolRack', 9, 0),
    item('dresser', 11, 0),
    item('anvil', 2, 3),
    item('anvil', 9, 4),
    item('table', 10, 4),
    item('stool', 1, 4),
  ],
  dex: [
    item('bookcase', 0, 0),
    item('bookcase', 2, 0),
    item('bookcase', 9, 0),
    item('bookcase', 11, 0),
    item('display', 1, 3),
    item('desk', 9, 4),
    item('stool', 10, 5),
    item('display', 11, 3),
  ],
  arena: [
    item('trophy', 1, 0),
    item('trophy', 3, 0),
    item('trophy', 9, 0),
    item('training', 1, 3),
    item('training', 3, 4),
    item('training', 11, 3),
    item('sofa', 9, 5),
  ],
  barber: [
    item('mirror', 1, 0),
    item('mirror', 10, 0),
    item('barberChair', 2, 2),
    item('barberChair', 10, 2),
    item('dresser', 3, 0),
    item('potions', 8, 0),
    item('sofa', 1, 5),
    item('table', 9, 5),
  ],
  'review-exchange': [
    item('mail', 0, 0),
    item('mail', 2, 0),
    item('mail', 9, 0),
    item('mail', 11, 0),
    item('desk', 2, 4),
    item('stool', 3, 5),
    item('display', 10, 3),
    item('till', 9, 2),
  ],
};
const diningRooms = new Set<TownId>([
  'iwate',
  'akita',
  'miyagi',
  'tochigi',
  'gunma',
  'tokyo',
  'kanagawa',
  'toyama',
  'fukui',
  'nagano',
  'shizuoka',
  'aichi',
  'mie',
  'kyoto',
  'hyogo',
  'osaka',
  'nara',
  'shimane',
  'yamaguchi',
  'hiroshima',
  'kagawa',
  'fukuoka',
  'nagasaki',
  'kumamoto',
  'miyazaki',
  'kagoshima',
]);
const metalShops = new Set<TownId>(['iwate', 'niigata', 'toyama', 'gifu', 'hyogo', 'osaka']);
export const snowTowns = new Set<TownId>(['hokkaido', 'akita', 'niigata', 'toyama', 'fukui', 'nagano']);

function townLayout(h: House): Furnishing[] {
  const dining = diningRooms.has(h.town);
  const winter = snowTowns.has(h.town);
  if (h.role === 'home') {
    const pieces = residential[h.family]!.map((f) =>
      f.kind === 'appleBasket' ? item('keepsake', f.x, f.z) : f,
    );
    if (h.family === 1) pieces.push(item('keepsake', 8, 5));
    return pieces;
  }
  if (h.role === 'shop') {
    const stocks = [
      item('specialty', 1, 3),
      item(dining ? 'specialty' : 'kitchen', 9, 0),
      item('keepsake', 3, 0),
      item('till', 9, 2),
    ];
    if (dining)
      stocks.push(
        item('kitchen', 0, 0),
        item('table', 9, 4),
        item('stool', 11, 4),
        item('stool', 10, 6),
        item('stool', 3, 4),
      );
    else
      stocks.push(
        item('dresser', 0, 0),
        item('specialty', 10, 4),
        item('potions', 7, 0),
        item('keepsake', 1, 5),
      );
    return stocks;
  }
  if (h.role === 'smith')
    return [
      ...(metalShops.has(h.town) ? [item('forge', 0, 0)] : [item('bookcase', 0, 0), item('keepsake', 2, 0)]),
      item('toolRack', 3, 0),
      item('toolRack', 10, 0),
      item('keepsake', 3, 4),
      item('stool', 1, 3),
      item('stool', 10, 5),
      item('workbench', 9, 3),
      item('dresser', 7, 0),
      ...(metalShops.has(h.town) ? [item('anvil', 1, 5)] : [item('desk', 1, 5)]),
    ];
  if (h.role === 'inn')
    return [
      item('bed', 0, 0),
      item('bed', 2, 0),
      item('bed', 10, 0),
      item('dresser', 8, 0),
      item('keepsake', 11, 5),
      item(winter ? 'hearth' : 'table', 1, 4),
      item('stool', 3, 5),
      item('sofa', 9, 4),
      item('keepsake', 4, 0),
    ];
  return [...interiors.barber, item('keepsake', 6, 0), item('keepsake', 3, 5)];
}
export function roomLayout(house: House): Furnishing[] {
  const pieces =
    house.town !== 'aomori'
      ? townLayout(house)
      : house.role === 'home'
        ? [...residential[house.family]!]
        : [...interiors[house.role]];
  if (house.role !== 'home') pieces.push(item('keeper', 6, 1), item('counter', 4, 2));
  return [...pieces, item('plant', 0, 6), item('plant', 12, 6)];
}
export function furnishingsAt(room: Furnishing[], { x, z }: Point) {
  return room.find((f) => x >= f.x && x < f.x + f.w && z >= f.z && z < f.z + f.d);
}
export function roomStep(room: Furnishing[], p: Point) {
  return p.x >= 0 && p.x < 13 && p.z >= 0 && p.z < 8 && !furnishingsAt(room, p);
}
