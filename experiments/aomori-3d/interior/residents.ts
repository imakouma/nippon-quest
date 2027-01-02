import { townNpcSpriteId } from '../../../src/scenes/overworld/townNpcSprites';
import { Scenery } from '../scenery';
import { RoomArt } from './art';
import { shopkeeper } from './keeper';
import { townPlan, services } from './plan';
import type { TownId } from './towns';

// Match the five people without a shop to the same original sheets as the main game's town.
const looks: Partial<Record<number, Parameters<typeof shopkeeper>[1]>> = {
  1: 'baker',
  9: 'guide',
  12: 'student',
  17: 'elder',
  18: 'traveller',
} as const;
export function residentSpots(town: TownId = 'aomori') {
  return townPlan(town).townPeople.map(({ x, z, role, name }) => {
    const id = townNpcSpriteId(role, town + '-town:' + name);
    const costume = services.find((s) => s === role) ?? looks[id] ?? 'guide';
    return { x, z, costume };
  });
}

export function residentModels(town: TownId = 'aomori') {
  return residentSpots(town).map(({ x, z, costume }) => {
    const model = new Scenery();
    shopkeeper(new RoomArt(model, x, z), costume, town);
    return { x, z, model };
  });
}
