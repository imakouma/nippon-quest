import town from '../../../maps/aomori-town.json';
import type { Point } from '../field';
import type { HomePiece } from './home';
import type { TradePiece } from './trades';

const bg = town.layers.find((l) => l.name === 'background')!.data!;
const collision = town.layers.find((l) => l.name === 'collision')!.data!;
const objects = town.layers.find((l) => l.name === 'objects')!.objects!;
const npcs = objects.filter((o) => o.type === 'npc');
const at = (o: (typeof objects)[number]) => ({ x: o.x / town.tilewidth, z: o.y / town.tileheight });
export const townStart = at(objects.find((o) => o.name === 'spawn')!);
const gate = objects.find((o) => o.name === 'to_field')!;
export function nearField({ x, z }: Point) {
  const exit = at(gate);
  return (
    z >= exit.z - 1 &&
    z <= exit.z &&
    x >= exit.x &&
    x < exit.x + (gate.width ?? town.tilewidth) / town.tilewidth
  );
}
export const services = ['shop', 'inn', 'smith', 'dex', 'arena', 'barber', 'review-exchange'] as const;
export type Service = (typeof services)[number];
export type House = {
  id: string;
  role: Service | 'home';
  x: number;
  z: number;
  approach: Point;
  family: number;
};
export const townPeople = npcs.map((o) => ({
  ...at(o),
  name: o.name || String(o.id),
  role: String(o.properties?.find((p) => p.name === 'role')?.value ?? 'talk'),
}));
const occupied = new Set(townPeople.map(({ x, z }) => z * town.width + x));
export function walkTown({ x, z }: Point) {
  const i = z * town.width + x;
  return x >= 0 && x < town.width && z >= 0 && z < town.height && collision[i] === 0 && !occupied.has(i);
}
// Town doors are solid tile 21. The tile in front of each signed business belongs to its keeper.
export const homes: House[] = bg.flatMap((tile, i) => {
  if (tile !== 21) return [];
  const x = i % town.width,
    z = Math.floor(i / town.width);
  const keeper = townPeople.find((p) => p.x === x && p.z === z + 1);
  const role = services.find((r) => r === keeper?.role) ?? 'home';
  return [
    {
      id: role === 'home' ? 'house-' + x + '-' + z : role,
      role,
      x,
      z,
      approach: { x, z: z + (keeper ? 2 : 1) },
      family: (Math.floor(z / 5) + Math.floor(x / 7)) % 4,
    },
  ];
});
export function availableDoor({ x, z }: Point) {
  return homes.find((h) => h.x === x && (z === h.approach.z || z === h.z + 1));
}

export const entry = { x: 6, z: 6 };
export const threshold = { x: 6, z: 7 };
export type Piece = HomePiece | TradePiece | 'keeper';
export type Furnishing = { kind: Piece; x: number; z: number; w: number; d: number };
const dimensions: Partial<Record<Piece, [number, number]>> = {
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
export function roomLayout(house: House): Furnishing[] {
  const pieces =
    house.role === 'home'
      ? residential[house.family]!
      : [...interiors[house.role], item('keeper', 6, 1), item('counter', 4, 2)];
  return [...pieces, item('plant', 0, 6), item('plant', 12, 6)];
}
export function furnishingsAt(room: Furnishing[], { x, z }: Point) {
  return room.find((f) => x >= f.x && x < f.x + f.w && z >= f.z && z < f.z + f.d);
}
export function roomStep(room: Furnishing[], p: Point) {
  return p.x >= 0 && p.x < 13 && p.z >= 0 && p.z < 8 && !furnishingsAt(room, p);
}
