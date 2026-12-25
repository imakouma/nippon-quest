import type { Model } from '../geometry';
import { niigata } from './niigata';
import { nagano } from './nagano';
import { yamanashi } from './yamanashi';
import { shizuoka } from './shizuoka';
import { guardians } from './guardians';

const cast = new Map(Object.entries({ ...niigata, ...nagano, ...yamanashi, ...shizuoka, ...guardians }));

export function highlandModel(id: string): Model | undefined {
  return cast.get(id)?.();
}
