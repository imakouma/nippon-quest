import type { DungeonId } from '../../../src/shared/walkDungeons';
import hokkaido from '../../../maps/hokkaido-dungeon.json';
import aomori from '../../../maps/aomori-dungeon.json';
import iwate from '../../../maps/iwate-dungeon.json';
import miyagi from '../../../maps/miyagi-dungeon.json';
import akita from '../../../maps/akita-dungeon.json';
import yamagata from '../../../maps/yamagata-dungeon.json';
import fukushima from '../../../maps/fukushima-dungeon.json';
import ibaraki from '../../../maps/ibaraki-dungeon.json';
import tochigi from '../../../maps/tochigi-dungeon.json';
import gunma from '../../../maps/gunma-dungeon.json';
import saitama from '../../../maps/saitama-dungeon.json';
import chiba from '../../../maps/chiba-dungeon.json';
import tokyo from '../../../maps/tokyo-dungeon.json';
import kanagawa from '../../../maps/kanagawa-dungeon.json';

const maps = {
  hokkaido,
  aomori,
  iwate,
  miyagi,
  akita,
  yamagata,
  fukushima,
  ibaraki,
  tochigi,
  gunma,
  saitama,
  chiba,
  tokyo,
  kanagawa,
};
// The terrain layer distinguishes solid walls from items placed on the floor.
// These are the paired top/face tile IDs in scripts/scaffold-maps.ts.
const walls = new Set([44, 45, 48, 49, 52, 53, 223, 224, 227, 228, 231, 232, 235, 236, 239, 240, 251, 252]);
export function dungeonPlan(id: DungeonId) {
  const map = maps[id];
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
      return { ...point(o), id: o.name, item: String(prop('itemName')), quantity: Number(prop('count')) };
    });
  const boss = position('boss_' + id);
  const occupied = new Set([...chests, boss].map((p) => p.z * width + p.x));
  function walkable(x: number, z: number) {
    const i = z * width + x;
    return x >= 0 && z >= 0 && x < width && z < height && collision[i] === 0 && !occupied.has(i);
  }
  function wall(x: number, z: number) {
    if (x < 0 || x >= width || z < 0 || z >= height) return true;
    return walls.has(background[z * width + x]!);
  }
  const { x, z } = position('chest_' + id + '_treasure');
  // In Akita and Tochigi the guardian occupies the tile just west of the treasure.
  const treasureStart = [
    { x: x - 1, z },
    { x: x + 1, z },
    { x, z: z + 1 },
    { x, z: z - 1 },
  ].find((p) => walkable(p.x, p.z))!;
  return {
    id,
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
