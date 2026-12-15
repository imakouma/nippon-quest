import type { Model } from '../geometry';
import type { Builders } from './parts';
import { nara } from './nara';
import { wakayama } from './wakayama';
import { tottori } from './tottori';
import { shimane } from './shimane';
import { okayama } from './okayama';
import { hiroshima } from './hiroshima';
import { yamaguchi } from './yamaguchi';
import { tokushima } from './tokushima';
import { kagawa } from './kagawa';

const builders: Builders = {
  ...nara,
  ...wakayama,
  ...tottori,
  ...shimane,
  ...okayama,
  ...hiroshima,
  ...yamaguchi,
  ...tokushima,
  ...kagawa,
};
export function inlandParts(id: string): Model | undefined {
  return Object.hasOwn(builders, id) ? builders[id]?.() : undefined;
}
