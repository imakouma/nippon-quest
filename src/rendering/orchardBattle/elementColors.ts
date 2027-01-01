import type { Element } from '../../core/content/schemas';
import { NQ as p } from '../palette';

export const elementColors: Record<Element, readonly [string, string]> = {
  hino: [p.vermilion, p.gold],
  mizu: [p.azure, p.ice],
  mori: [p.leaf, p.sprout],
  tsuchi: [p.amber, p.sand],
  denki: [p.gold, p.cream],
  esper: [p.violet, p.blush],
  kaze: [p.aqua, p.mint],
  hikari: [p.cream, p.white],
  yami: [p.indigo, p.lavender],
  none: [p.silver, p.paper],
};
