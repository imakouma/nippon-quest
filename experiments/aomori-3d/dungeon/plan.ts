import copperSword from '../../../content/items/common-dou-no-ken.json';
import type { DungeonId } from '../../../src/shared/walkDungeons';
import type original from '../../../maps/aomori-dungeon.json';

const maps = import.meta.glob<typeof original>('../../../maps/*-{dungeon,secret}.json', {
  eager: true,
  import: 'default',
});
// The terrain layer distinguishes solid walls from items placed on the floor.
// These are the paired top/face tile IDs in scripts/scaffold-maps.ts.
const walls = new Set([
  44, 45, 48, 49, 52, 53, 223, 224, 227, 228, 231, 232, 235, 236, 239, 240, 243, 244, 247, 248, 251, 252,
]);
export function dungeonMap(id: DungeonId, secret = false) {
  return maps['../../../maps/' + id + (secret ? '-secret.json' : '-dungeon.json')]!;
}

export function dungeonPlan(id: DungeonId, secret = false) {
  const map = dungeonMap(id, secret);
  const { width, height, tilewidth, tileheight } = map;
  const layer = (name: string) => map.layers.find((l) => l.name === name)!;
  const objects = layer('objects').objects!;
  const background = layer('background').data!;
  const decor = layer('decor').data!;
  const collision = layer('collision').data!;
  const point = (o: { x: number; y: number }) => ({ x: o.x / tilewidth, z: o.y / tileheight });
  const position = (name: string) => point(objects.find((o) => o.name === name)!);
  const gate = objects.find((o) => o.name === 'to_field')!;
  const event = objects.find((o) => o.name === 'ev_osorezan');
  const chests = objects
    .filter((o) => o.type === 'chest')
    .map((o) => {
      const prop = (name: string) => o.properties!.find((p) => p.name === name)!.value;
      // Previously generated maps carry the copper sword's old display name.
      const item = prop('itemId') === copperSword.id ? copperSword.name : String(prop('itemName'));
      return { ...point(o), id: o.name, item, quantity: Number(prop('count')) };
    });
  const boss = position((secret ? 'lastboss_' : 'boss_') + id);
  const occupied = new Set([...chests, boss].map((p) => p.z * width + p.x));
  function walkable(x: number, z: number) {
    const i = z * width + x;
    return x >= 0 && z >= 0 && x < width && z < height && collision[i] === 0 && !occupied.has(i);
  }
  function wall(x: number, z: number) {
    if (x < 0 || x >= width || z < 0 || z >= height) return true;
    return walls.has(background[z * width + x]!);
  }
  const { x, z } = position('chest_' + id + (secret ? '_secret_treasure' : '_treasure'));
  // Avoid walls and the guardian when choosing a preview spot beside the chest.
  const treasureStart = [
    { x: x - 1, z },
    { x: x + 1, z },
    { x, z: z + 1 },
    { x, z: z - 1 },
  ].find((p) => walkable(p.x, p.z))!;
  return {
    id,
    secret,
    width,
    height,
    background,
    decor,
    wall,
    walkable,
    chests,
    boss,
    treasureStart,
    spawn: position('from_field'),
    event: event && point(event),
    exit: { ...point(gate), width: gate.width / tilewidth },
  };
}
export type DungeonPlan = ReturnType<typeof dungeonPlan>;
