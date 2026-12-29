import type Phaser from 'phaser';
import { makeGrid, outline, paint, toCanvas } from '../grid';
import { NQ } from '../palette';
import { addImage } from '../sheet';

// Wall fittings above the door; the smaller role plate stays on the wall to its right.
const fronts = {
  shop: [
    '..LLLWWWLLLWWWLLLWWWLLLWW.',
    '.LLLWWWLLLWWWLLLWWWLLLWWW.',
    'LLLWWWLLLWWWLLLWWWLLLWWW..',
    'LLLWWWLLLWWWLLLWWWLLLWWW..',
    '.LL.WW.LL.WW.LL.WW.LL.WW..',
    '..........................',
    '..L..L.L..................',
    '.RR.RR.RR.................',
    '.rr.rr.rr.................',
    'bbbbbbbbbb................',
    '.BBBBBBBB.................',
  ],
  inn: [
    'bbbbbbbbbbbbbbbbbbbbbbbbb',
    '.NNNNNN.NNNNNN.NNNNNN....',
    '.AAAAAA.AAAAAA.AAAAAA....',
    '.AAAAAA.AAWAAA.AAAAAA....',
    '.AAAAAA.AWWAAA.AAAAAA....',
    '.AAAAAA.AAWWWA.AAAAAA....',
    '.AAAAAA.AAAAAA.AAAAAA....',
    '.NNNNNN.NNNNNN.NNNNNN....',
    '.AA..AA.AA..AA.AA..AA....',
  ],
  smith: [
    '...ssssssssssss..........',
    '..SSSSSSSSSSSSSS.........',
    '.sSSSSSSSSSSSSSSs........',
    '.SSSSSSSSSSSSSSSS........',
    '..sS..........Ss.........',
    '..SS....O.....SS.........',
    '..SS..O.OO....SS.........',
    '..SS..OOYYO...SS.........',
    '..SS.OYYWWYO..SS.........',
    '.sssssssssssssssss.......',
    '..SSSSSSSSSSSSSSS........',
  ],
  dex: [
    'bbbbbbbbbbbbbbbbbbbbbbbb.',
    '.BWWWW..WWWWB..L.W.R.B...',
    '.BWWWWW.WWWWB..L.W.R.B...',
    '.BWbbbW.WbbWB..LLW.R.B...',
    '.BWWWWW.WWWWB..LLW.R.B...',
    '.BWbbWW.WbbWB..LLW.R.B...',
    '.BWWWWW.WWWWB..LLW.R.B...',
    '.BbbbbW.WbbbB..LLW.R.B...',
    'bbbbbbbbbbbbbbbbbbbbbbbb.',
  ],
  arena: [
    'bbbbbbbbbbbbbbbbbbbbbbbbb',
    '.RRRRRRRR....YYYYYYYY....',
    '.RWWRRRRR....YYYYWWYY....',
    '.RRWWRRRR....YYYWWYYY....',
    '.RRRWWRRR....YYWWYYYY....',
    '.RRRRWWRR....YWWYYYYY....',
    '.RRRRRRRR....YYYYYYYY....',
    '..RRRRRR......YYYYYY.....',
    '...RRRR........YYYY......',
    '....RR..........YY.......',
  ],
  barber: [
    '..sssssss.....bbbbbbbbbb.',
    '...WWWWW......bAAAAAAAAb.',
    '...RWWWA......bAAWWWAAAb.',
    '...RRWAA......bAWWWAAAAb.',
    '...WRRWW......bAWAAAAAAb.',
    '...WWRRW......bAAAAAAAAb.',
    '...AWWRR......bbbbbbbbbb.',
    '...AAWWR.................',
    '...WWWWW.................',
    '..sssssss................',
  ],
  'review-exchange': [
    '.bbbbbbbbbbbbbbbbbb......',
    '.BWWWWWW..WWWWWWW.B......',
    '.BWAAAWW..WLLLWWW.B......',
    '.BWWWWWW..WWWWWWW.B..RR..',
    '.BWRRRWW..WLLLWWW.B.RRRR.',
    '.BWWWWWW..WWWWWWW.B..bb..',
    '.BBBBBBBBBBBBBBBBBB.bbbbbb',
    'bbbbbbbbbbbbbbbbbbbbrrrrr',
  ],
} as const;

const colors = {
  B: NQ.brown,
  b: NQ.tan,
  W: NQ.paper,
  R: NQ.red,
  r: NQ.brick,
  A: NQ.azure,
  N: NQ.navy,
  L: NQ.leaf,
  Y: NQ.gold,
  O: NQ.orange,
  S: NQ.slate,
  s: NQ.silver,
};

export function addAppleShopfronts(scene: Phaser.Scene, map: Phaser.Tilemaps.Tilemap): void {
  for (const object of map.getObjectLayer('objects')?.objects ?? []) {
    if (object.type !== 'npc' || object.x === undefined || object.y === undefined) continue;
    const properties = object.properties as { name: string; value: unknown }[] | undefined;
    const role = properties?.find((p) => p.name === 'role')?.value;
    if (typeof role !== 'string' || !Object.hasOwn(fronts, role)) continue;
    const x = Math.floor(object.x / map.tileWidth);
    const doorY = Math.floor(object.y / map.tileHeight) - 1;
    if (map.getTileAt(x, doorY, false, 'background')?.index !== 21) continue;

    const key = `apple-front.${role}`;
    addImage(scene.textures, key, () => {
      const grid = makeGrid(32, 16);
      paint(grid, fronts[role as keyof typeof fronts], colors, 2, 2);
      outline(grid, NQ.bark);
      return toCanvas(grid);
    });
    scene.add
      .image((x - 1) * map.tileWidth, (doorY - 1) * map.tileHeight, key)
      .setOrigin(0, 0)
      .setDepth(1);
  }
}
