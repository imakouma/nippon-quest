import type { Model } from '../geometry';
import { ibaraki } from './ibaraki';
import { tochigi } from './tochigi';
import { gunma } from './gunma';
import { saitama } from './saitama';
import { chiba } from './chiba';
import { tokyo } from './tokyo';
import { kanagawa } from './kanagawa';

const cast = new Map(
  Object.entries({ ...ibaraki, ...tochigi, ...gunma, ...saitama, ...chiba, ...tokyo, ...kanagawa }),
);

export function kantoModel(id: string): Model | undefined {
  return cast.get(id)?.();
}
