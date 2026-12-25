import type { Model } from '../geometry';
import { shikoku } from './shikoku';
import { fukuoka } from './fukuoka';
import { saga } from './saga';
import { nagasaki } from './nagasaki';
import { kumamoto } from './kumamoto';
import { oita } from './oita';
import { miyazaki } from './miyazaki';
import { kagoshima } from './kagoshima';
import { okinawa } from './okinawa';

const builders: ReadonlyMap<string, () => Model> = new Map(
  Object.entries({
    ...shikoku,
    ...fukuoka,
    ...saga,
    ...nagasaki,
    ...kumamoto,
    ...oita,
    ...miyazaki,
    ...kagoshima,
    ...okinawa,
  }),
);
export function islandParts(id: string): Model | undefined {
  return builders.get(id)?.();
}
