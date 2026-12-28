import map from '../../../maps/aomori-dungeon.json';

const { width, height, tilewidth, tileheight } = map;
const layer = (name: string) => map.layers.find((l) => l.name === name)!;
const objects = layer('objects').objects!;
const background = layer('background').data!;
const decor = layer('decor').data!;
const collision = layer('collision').data!;
const point = (o: { x: number; y: number }) => ({ x: o.x / tilewidth, z: o.y / tileheight });
const position = (name: string) => point(objects.find((o) => o.name === name)!);
const gate = objects.find((o) => o.name === 'to_field')!;
const chests = objects
  .filter((o) => o.type === 'chest')
  .map((o) => {
    const prop = (name: string) => o.properties!.find((p) => p.name === name)!.value;
    return { ...point(o), id: o.name, item: String(prop('itemName')), quantity: Number(prop('count')) };
  });
const boss = position('boss_aomori');
const occupied = new Set([...chests, boss].map((p) => p.z * width + p.x));
function walkable(x: number, z: number) {
  const i = z * width + x;
  return x >= 0 && z >= 0 && x < width && z < height && collision[i] === 0 && !occupied.has(i);
}
function wall(x: number, z: number) {
  if (x < 0 || x >= width || z < 0 || z >= height) return true;
  const tile = background[z * width + x];
  return tile === 231 || tile === 232;
}
export const dungeonPlan = {
  width,
  height,
  background,
  decor,
  wall,
  walkable,
  chests,
  boss,
  spawn: position('from_field'),
  event: position('ev_osorezan'),
  exit: { ...point(gate), width: gate.width / tilewidth },
};
