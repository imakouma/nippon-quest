import type { Model } from '../geometry';
import { alpineKings } from './peaks';
import { aquaticKings } from './waters';
import { hokuriku } from './hokuriku';
import { tokai } from './tokai';
import { lake } from './lake';
import { capital } from './capital';
import { hyogo } from './hyogo';

const cast = new Map(Object.entries({ ...hokuriku, ...tokai, ...lake, ...capital, ...hyogo }));
const kings = new Map(Object.entries({ ...alpineKings, ...aquaticKings }));

export function centralParts(id: string): Model | undefined {
  const secondForm = id.endsWith('.p0');
  const king = kings.get(secondForm ? id.slice(0, -3) : id);
  return king ? king(secondForm) : cast.get(id)?.();
}
