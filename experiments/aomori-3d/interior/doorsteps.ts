import type { townMaps, TownId } from './towns';
import type { Point } from '../field';

export const services = ['shop', 'inn', 'smith', 'dex', 'arena', 'barber', 'review-exchange'] as const;
export type Service = (typeof services)[number];
type Person = Point & { role: string; name: string };
export type House = Point & {
  town: TownId;
  id: string;
  role: Service | 'home';
  approach: Point;
  keeper?: Person;
  family: number;
};

export function townDoorsteps(id: TownId, town: (typeof townMaps)[TownId]) {
  const { width, height, tilewidth, tileheight } = town;
  const bg = town.layers.find((l) => l.name === 'background')!.data!;
  const collision = town.layers.find((l) => l.name === 'collision')!.data!;
  const objects = town.layers.find((l) => l.name === 'objects')!.objects!;
  const at = (o: { x: number; y: number }) => ({ x: o.x / tilewidth, z: o.y / tileheight });
  const townStart = at(objects.find((o) => o.name === 'spawn')!);
  const gate = objects.find((o) => o.name === 'to_field')!;
  const exit = at(gate);
  const nearField = ({ x, z }: Point) =>
    z >= exit.z - 1 && z <= exit.z && x >= exit.x && x < exit.x + (gate.width ?? tilewidth) / tilewidth;
  const townPeople: Person[] = objects
    .filter((o) => o.type === 'npc')
    .map((o) => ({
      ...at(o),
      name: o.name || String(o.id),
      role: String(o.properties?.find((p) => p.name === 'role')?.value ?? 'talk'),
    }));
  const occupied = new Set(townPeople.map((p) => p.z * width + p.x));
  const walkTown = ({ x, z }: Point) =>
    x >= 0 &&
    x < width &&
    z >= 0 &&
    z < height &&
    collision[z * width + x] === 0 &&
    !occupied.has(z * width + x);
  const homes: House[] = [];
  for (const [i, tile] of bg.entries()) {
    if (tile !== 21) continue;
    const x = i % width,
      z = Math.floor(i / width);
    // City doors may have a sign and a shopkeeper on consecutive tiles.
    const approach = { x, z: z + 1 };
    while (approach.z < height && !walkTown(approach)) approach.z++;
    if (approach.z === height) throw new Error('Unreachable door ' + id + ' ' + x + ',' + z);
    const keeper = townPeople.find((p) => p.x === x && p.z === approach.z - 1);
    const role = services.find((r) => r === keeper?.role) ?? 'home';
    homes.push({
      town: id,
      x,
      z,
      role,
      keeper,
      approach,
      id: role === 'home' ? 'house-' + x + '-' + z : role,
      family:
        id === 'aomori'
          ? (Math.floor(z / 5) + Math.floor(x / 7)) % 4
          : homes.filter((h) => h.role === 'home').length % 4,
    });
  }
  const availableDoor = ({ x, z }: Point) => homes.find((h) => x === h.approach.x && z === h.approach.z);
  return { townStart, nearField, townPeople, walkTown, homes, availableDoor };
}
