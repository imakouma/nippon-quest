import type Phaser from 'phaser';
import { makeGrid, outline, paint, toCanvas } from '../grid';
import { NQ } from '../palette';
import { addImage } from '../sheet';

// Pixel fittings on the upper wall, leaving the door and pavement clear.
const facades = {
  inn: [
    '..bbBBBbbbBBBbbbBBBbbbBBBbb..',
    'bbBGWWGGBGWWGGBGWWGGBGWWGBBbb',
    'b.BGGbGGBGGbGGBGGbGGBGGbGB..b',
    'Y.BGGbGGBGGbGGBGGbGGBGGbGB..Y',
    'Y.bbbbbbbbbbbbbbbbbbbbbbbb..Y',
    'G.bBBbBBbBBbBBbBBbBBbBBbBb..G',
    'b.B..B..B..B..B..B..B..B.B..b',
    '..bbbbbbbbbbbbbbbbbbbbbbbb...',
    '.....NNNNN.NNNNN.NNNNN.......',
    '.....AAAAA.AAAAA.AAAAA.......',
    '.....AAWAA.AAWAA.AAWAA.......',
    '.....NNNNN.NNNNN.NNNNN.......',
  ],
  shop: [
    '.................b..b........',
    '......W..W......b..b.........',
    '.....W..W......b..b..........',
    '......W..W....b..b...........',
    '....WWWWWWWWWWWWWW...........',
    '.....RRRRRRRRRRRR............',
    '......rrrrrrrrrr.............',
    '........RRRRRR...............',
    'bbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
    '.rRRRRR.rRRRRR.rRRRRR.rRRRRR.',
    '.RRWWRR.RRWWRR.RRWWRR.RRWWRR.',
    '.rRRRRR.rRRRRR.rRRRRR.rRRRRR.',
  ],
  smith: [
    '..ssSSss.....................',
    '...SSsS......................',
    '...ssSs..........ssss........',
    '.sssSSssss......ss..ss.......',
    '.SSSSSSSSS.....s......s......',
    '.SSS..O.SS....sssSSSSsss.....',
    '.SS..OO.SS...ssSSSSSSSSss.s..',
    '.SS.OYYOSS...SSSSSSSSSSSSs...',
    '.SSOYYWYSS....SSSSSSSSSS.....',
    'ssssSSsssss....ssssssss......',
    '.............bbbbbbbbbbbb....',
    '..............B........B.....',
  ],
  barber: [
    '...sssss.......bbbbbbbbbb....',
    '....WWW.......bWWAAAAAAAAb...',
    '....RWW.......bWAAAAAWAAAb...',
    '....RRW.......bAAAAAWWAAAb...',
    '....WRR.......bAAAAWWAAAAb...',
    '....AWR.......bAAWWAAAAAAb...',
    '....AAW.......bAWAAAAAAAAb...',
    '....WAA.......bAAAAAAAWWAb...',
    '....WWA........bbbbbbbbbb....',
    '....WWW.......BBBBBBBBBBBB...',
    '...sssss.......B........B....',
  ],
} as const;

const palette = {
  b: NQ.bark,
  B: NQ.tan,
  G: NQ.apricot,
  W: NQ.paper,
  Y: NQ.gold,
  N: NQ.navy,
  A: NQ.sky,
  r: NQ.brick,
  R: NQ.red,
  s: NQ.silver,
  S: NQ.slate,
  O: NQ.orange,
};

export function addMoriokaFacades(scene: Phaser.Scene, map: Phaser.Tilemaps.Tilemap): void {
  for (const npc of map.getObjectLayer('objects')?.objects ?? []) {
    if (npc.type !== 'npc' || npc.x === undefined || npc.y === undefined) continue;
    const properties = npc.properties as { name: string; value: unknown }[] | undefined;
    const role = properties?.find((p) => p.name === 'role')?.value;
    if (typeof role !== 'string' || !Object.hasOwn(facades, role)) continue;
    const x = Math.floor(npc.x / map.tileWidth);
    const y = Math.floor(npc.y / map.tileHeight) - 1;
    if (map.getTileAt(x, y, false, 'background')?.index !== 21) continue;
    const art = facades[role as keyof typeof facades];
    const key = 'morioka-front.' + role;
    addImage(scene.textures, key, () => {
      const grid = makeGrid(32, 16);
      paint(grid, art, palette, 1, 2);
      outline(grid, NQ.ink);
      return toCanvas(grid);
    });
    scene.add
      .image((x + 0.5) * map.tileWidth, y * map.tileHeight, key)
      .setOrigin(0.5, 1)
      .setDepth(1);
  }
}
