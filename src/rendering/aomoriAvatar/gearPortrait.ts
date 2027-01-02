import * as T from 'three';
import type { EquipSlot } from '../../core/progression/inventory';
import { chestgear } from './chestgear';
import { headgear } from './headgear';
import { boots, legwear, weaponModel } from './limbgear';

// Use the same meshes as the worn outfit, framed independently of Haru's pose.
export function gearModel(kind: EquipSlot, id: string) {
  if (kind === 'head') return headgear(id);
  if (kind === 'chest') return chestgear(id);
  if (kind === 'weapon') return weaponModel(id);

  const pair = new T.Group();
  for (const side of [-1, 1]) {
    if (kind === 'legs') {
      const leg = legwear(id, side);
      if (!leg) return;
      leg.position.x = side * 33;
      pair.add(leg);
    } else {
      const boot = boots(id, side);
      if (!boot) return;
      boot.shin.position.x = side * 33;
      boot.shoe.position.set(side * 33, -60, 0);
      pair.add(boot.shin, boot.shoe);
    }
  }
  return pair;
}
