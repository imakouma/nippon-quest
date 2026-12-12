import { multipliers } from '../../content/balance/elements.json';

const ids = {
  flame: 'hino',
  water: 'mizu',
  wood: 'mori',
  earth: 'tsuchi',
  electric: 'denki',
  esper: 'esper',
};

export function multiplier(attack, defense) {
  return multipliers[ids[attack]][ids[defense]];
}
