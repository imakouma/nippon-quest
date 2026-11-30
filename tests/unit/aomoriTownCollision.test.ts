import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('交換所の北側の広場を通れ、屋台の柱は通れない', () => {
  const map = JSON.parse(readFileSync(new URL('../../maps/aomori-town.json', import.meta.url), 'utf8')) as {
    width: number;
    layers: { name: string; data?: number[] }[];
  };
  const collision = map.layers.find((layer) => layer.name === 'collision')!.data!;
  for (const y of [13, 14]) {
    for (const x of [25, 26]) expect(collision[y * map.width + x], `${x},${y}`).toBe(0);
  }
  for (const x of [25, 27]) expect(collision[18 * map.width + x], `${x},18`).toBe(3);
});
