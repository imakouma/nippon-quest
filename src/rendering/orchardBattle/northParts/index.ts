import type { Model } from '../geometry';
import { beasts } from './beasts';
import { birds } from './birds';
import { crafts } from './crafts';
import { festival } from './festival';
import { harvest } from './harvest';
import { kitchen } from './kitchen';
import { waters } from './waters';
import { winter } from './winter';

const cast = new Map(
  Object.entries({
    ...beasts,
    ...birds,
    ...crafts,
    ...festival,
    ...harvest,
    ...kitchen,
    ...waters,
    ...winter,
  }),
);

export function northModel(id: string): Model | undefined {
  return cast.get(id)?.();
}
