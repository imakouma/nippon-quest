import { townNpcSpriteId } from '../../../src/scenes/overworld/townNpcSprites';
import { Scenery } from '../scenery';
import { RoomArt } from './art';
import { shopkeeper } from './keeper';
import { townPeople, services } from './plan';

// Match the five people without a shop to the same original sheets as the main game's town.
const looks: Partial<Record<number, Parameters<typeof shopkeeper>[1]>> = {
  1: 'baker',
  9: 'guide',
  12: 'student',
  17: 'elder',
  18: 'traveller',
} as const;
export function residentModels() {
  return townPeople.map(({ x, z, role, name }) => {
    const model = new Scenery();
    const id = townNpcSpriteId(role, 'aomori-town:' + name);
    const costume = services.find((s) => s === role) ?? looks[id] ?? 'guide';
    shopkeeper(new RoomArt(model, x, z), costume);
    return { x, z, model };
  });
}
