import type Phaser from 'phaser';
import { ROAD_TILE, STAIRS_TILE } from '../../core/world/ground';
import { MICHIRU_FRAME_SIZE } from '../michiruDetail';
import { NQ } from '../palette';
import { addPoseTexture } from '../sheet';

type Rect = (x: number, y: number, w: number, h: number, col: string) => void;
type AreaMapTiles = { canvas: HTMLCanvasElement; offsets: ReadonlyMap<number, number> };
let cachedTiles: AreaMapTiles | undefined;

/** 拡大地図の屋外・離島用。原図の番号を保ち、必要な絵だけを横一列に詰める。 */
export function areaMapTiles(): AreaMapTiles {
  if (cachedTiles) return cachedTiles;
  const tiles = new Map<number, (r: Rect) => void>();
  const tile = (id: number, draw: (r: Rect) => void) => tiles.set(id, draw);

  const tufts = (r: Rect, col: string, pts: [number, number][]) => {
    for (const [x, y] of pts) {
      r(x, y, 1, 2, col);
      r(x + 1, y + 1, 1, 1, col);
    }
  };
  /** 山の記号（左が日なた、右がかげ。snow があれば雪） */
  const mountain = (r: Rect, lit: string, shade: string, snow?: string) => {
    for (let y = 4; y <= 13; y++) {
      const hw = Math.round(((y - 4) * 5) / 9);
      r(8 - hw, y, hw * 2 + 1, 1, lit);
      if (y > 5) r(9, y, hw, 1, shade);
    }
    if (snow) {
      r(8, 4, 1, 1, snow);
      r(7, 5, 3, 1, snow);
      r(7, 6, 1, 1, snow);
      r(9, 6, 1, 1, snow);
    }
  };

  // 1 草原
  tile(1, (r) => {
    r(0, 0, 16, 16, NQ.lime);
    tufts(r, NQ.leaf, [
      [2, 3],
      [10, 2],
      [13, 8],
      [5, 10],
      [11, 13],
      [1, 13],
      [7, 6],
    ]);
  });
  // 12 高い山（通れる）
  tile(12, (r) => {
    r(0, 0, 16, 16, NQ.sand);
    mountain(r, NQ.tan, NQ.brown, NQ.white);
  });
  const flower = (r: Rect, x: number, y: number, col: string) => {
    r(x, y - 1, 1, 1, col);
    r(x - 1, y, 3, 1, col);
    r(x, y + 1, 1, 1, col);
    r(x, y, 1, 1, NQ.gold);
  };
  /** 屋根（base の地に dark の段、いちばん上に light の光） */
  // 13 花の咲いた草原
  tile(13, (r) => {
    r(0, 0, 16, 16, NQ.lime);
    tufts(r, NQ.leaf, [
      [2, 3],
      [12, 11],
      [6, 13],
    ]);
    flower(r, 4, 6, NQ.blush);
    flower(r, 11, 4, NQ.cream);
    flower(r, 13, 8, NQ.white);
    flower(r, 8, 10, NQ.blush);
    flower(r, 3, 12, NQ.cream);
  });
  // 14 草原（ちがう草のもよう）
  tile(14, (r) => {
    r(0, 0, 16, 16, NQ.lime);
    tufts(r, NQ.leaf, [
      [4, 2],
      [12, 5],
      [8, 9],
      [2, 11],
      [13, 13],
    ]);
    r(6, 5, 1, 1, NQ.sprout);
    r(10, 12, 1, 1, NQ.sprout);
  });
  /** 丸い 木（w×w の かんむり。左上が 日なた、右下が かげ。下に みき） */
  const tree = (r: Rect, x: number, y: number, w: number, fruit?: string) => {
    r(x + 1, y, w - 2, w, NQ.leaf);
    r(x, y + 1, w, w - 2, NQ.leaf);
    r(x + 1, y + 1, 2, 1, NQ.lime);
    r(x + 1, y + 2, 1, 1, NQ.lime);
    r(x + w - 1, y + 2, 1, w - 3, NQ.forest);
    r(x + 2, y + w - 1, w - 3, 1, NQ.forest);
    r(x + (w >> 1) - 1, y + w, 2, 2, NQ.bark);
    if (fruit)
      for (const [fx, fy] of [
        [1, 3],
        [3, 2],
        [w - 2, 1],
        [2, w - 2],
        [w - 3, w - 3],
      ] as const)
        r(x + fx, y + fy, 1, 1, fruit);
  };
  /** とがった 木（杉・ヒバ）。2 だんの かんむり */
  const conifer = (r: Rect, cx: number, top: number) => {
    [0, 1, 1, 2, 1, 2, 3, 3, 4].forEach((hw, k) => {
      r(cx - hw, top + k, hw * 2 + 1, 1, NQ.forest);
      r(cx - hw, top + k, 1, 1, NQ.leaf);
    });
    r(cx, top + 9, 1, 2, NQ.bark);
  };
  /** 大きな 岩（左上が 光、右下が かげ） */
  const boulder = (r: Rect, x: number, y: number, w: number, h: number) => {
    r(x, y, w, h, NQ.gray);
    r(x, y, w - 1, 1, NQ.silver);
    r(x, y, 1, h - 1, NQ.silver);
    r(x + 1, y + h - 1, w - 1, 1, NQ.slate);
    r(x + w - 1, y + 1, 1, h - 1, NQ.slate);
  };
  /** あし・ガマ（くきと 茶色の 穂） */
  const reed = (r: Rect, x: number, y: number) => {
    r(x, y + 2, 1, 5, NQ.green);
    r(x, y, 1, 2, NQ.brown);
    r(x + 1, y + 4, 1, 1, NQ.green);
  };
  /** たんぼ（北と 西の はしが あぜ道。なえの 列と、水の 光） */
  const paddy = (r: Rect, ground: string, crop: string, glint: string) => {
    r(0, 0, 16, 16, ground);
    for (let y = 3; y < 15; y += 4) for (let x = 2; x < 16; x += 3) r(x, y, 1, 2, crop);
    for (const [x, y] of [
      [3, 5],
      [9, 9],
      [6, 13],
    ] as const)
      r(x, y, 2, 1, glint);
    r(0, 0, 16, 1, NQ.tan);
    r(0, 0, 1, 16, NQ.tan);
  };
  // 147 すなはま
  tile(147, (r) => {
    r(0, 0, 16, 16, NQ.sand);
    for (const [x, y] of [
      [2, 3],
      [9, 2],
      [13, 7],
      [5, 9],
      [11, 12],
      [3, 14],
      [7, 5],
    ] as const)
      r(x, y, 1, 1, NQ.tan);
    // 貝がら
    r(10, 5, 2, 1, NQ.paper);
    r(10, 6, 2, 1, NQ.beige);
    r(4, 11, 2, 1, NQ.paper);
    r(4, 12, 2, 1, NQ.beige);
  });
  // 148 すなはま（風の もようと ヒトデ）
  tile(148, (r) => {
    r(0, 0, 16, 16, NQ.sand);
    for (const [x, y] of [
      [1, 3],
      [7, 7],
      [2, 12],
    ] as const) {
      r(x, y, 4, 1, NQ.beige);
      r(x + 4, y - 1, 2, 1, NQ.beige);
    }
    r(12, 10, 1, 4, NQ.apricot);
    r(10, 11, 5, 1, NQ.apricot);
    r(12, 11, 1, 1, NQ.orange);
    r(13, 3, 1, 1, NQ.tan);
    r(6, 14, 1, 1, NQ.tan);
  });
  // 149 もり（まるい 木）
  tile(149, (r) => {
    r(0, 0, 16, 16, NQ.green);
    tufts(r, NQ.forest, [
      [12, 1],
      [1, 12],
    ]);
    tree(r, 0, 0, 8);
    tree(r, 8, 5, 8);
  });
  // 150 もり（とがった 木）
  tile(150, (r) => {
    r(0, 0, 16, 16, NQ.green);
    tufts(r, NQ.leaf, [
      [12, 1],
      [1, 12],
    ]);
    conifer(r, 4, 0);
    conifer(r, 11, 5);
  });
  // 151 やま（岩の 山）
  tile(151, (r) => {
    r(0, 0, 16, 16, NQ.tan);
    r(1, 14, 3, 1, NQ.brown);
    r(12, 2, 2, 1, NQ.brown);
    mountain(r, NQ.silver, NQ.gray);
    r(8, 4, 1, 2, NQ.white);
  });
  // 152 やま（ごろごろ 岩と 高山の 花）
  tile(152, (r) => {
    r(0, 0, 16, 16, NQ.tan);
    boulder(r, 2, 2, 5, 4);
    boulder(r, 9, 9, 6, 5);
    boulder(r, 3, 11, 3, 3);
    tufts(r, NQ.leaf, [
      [10, 3],
      [1, 7],
    ]);
    r(12, 5, 1, 1, NQ.blush);
    r(7, 8, 1, 1, NQ.blush);
  });
  // 153 みずべ（水たまりと ガマ）
  tile(153, (r) => {
    r(0, 0, 16, 16, NQ.lime);
    r(2, 9, 7, 3, NQ.azure);
    r(3, 8, 5, 1, NQ.azure);
    r(3, 12, 5, 1, NQ.azure);
    r(4, 9, 2, 1, NQ.sky);
    reed(r, 2, 1);
    reed(r, 10, 2);
    reed(r, 12, 5);
    tufts(r, NQ.leaf, [
      [6, 3],
      [11, 12],
    ]);
  });
  // 154 みずべ（しめった 草地と あし）
  tile(154, (r) => {
    r(0, 0, 16, 16, NQ.lime);
    r(8, 2, 6, 3, NQ.aqua);
    r(9, 1, 4, 1, NQ.aqua);
    r(9, 5, 4, 1, NQ.aqua);
    r(10, 2, 2, 1, NQ.mint);
    reed(r, 2, 6);
    reed(r, 4, 8);
    reed(r, 6, 5);
    tufts(r, NQ.leaf, [
      [11, 10],
      [13, 13],
    ]);
  });
  // 155 たんぼ（みどりの なえ）・156 たんぼ（こがね色の いね）
  tile(155, (r) => paddy(r, NQ.lime, NQ.green, NQ.mint));
  tile(156, (r) => paddy(r, NQ.yellow, NQ.ochre, NQ.cream));
  // 157 果樹園（りんご・さくらんぼ）・158 果樹園（もも）
  for (const [n, fruit] of [
    [157, NQ.red],
    [158, NQ.blush],
  ] as const)
    tile(n, (r) => {
      r(0, 0, 16, 16, NQ.lime);
      tufts(r, NQ.leaf, [
        [11, 2],
        [2, 12],
      ]);
      tree(r, 1, 1, 6, fruit);
      tree(r, 9, 7, 6, fruit);
    });
  // 163 道（土の 道）
  tile(ROAD_TILE, (r) => {
    r(0, 0, 16, 16, NQ.lime);
    r(4, 0, 8, 16, NQ.sand);
  });
  // 159 名所エリアの さかいの 山なみ（通れない。くらい 岩山に 雪）
  tile(159, (r) => {
    r(0, 0, 16, 16, NQ.slate);
    mountain(r, NQ.gray, NQ.night, NQ.white);
  });
  // 160 さくらの 木（弘前城エリアの 草原）
  tile(160, (r) => {
    r(0, 0, 16, 16, NQ.lime);
    tree(r, 4, 3, 8, NQ.white);
  });
  // 161 恐山の はいいろの 砂地・162 ゆけむりの 出る あな
  tile(161, (r) => {
    r(0, 0, 16, 16, NQ.silver);
    tufts(r, NQ.gray, [
      [3, 4],
      [11, 10],
    ]);
    r(8, 6, 1, 1, NQ.yellow);
  });
  tile(162, (r) => {
    r(0, 0, 16, 16, NQ.silver);
    r(5, 10, 6, 3, NQ.gray);
    r(6, 11, 4, 1, NQ.yellow);
    r(7, 3, 2, 6, NQ.white);
  });
  // 301 県境の石垣（門のない場所は通れない）
  tile(301, (r) => {
    r(0, 0, 16, 16, NQ.gray);
    r(0, 0, 16, 2, NQ.silver);
    r(0, 7, 16, 1, NQ.slate);
    r(0, 14, 16, 2, NQ.night);
    r(5, 2, 1, 5, NQ.slate);
    r(11, 2, 1, 5, NQ.slate);
    r(2, 8, 1, 5, NQ.slate);
    r(8, 8, 1, 5, NQ.slate);
    r(14, 8, 1, 5, NQ.slate);
  });

  const canvas = document.createElement('canvas');
  canvas.width = tiles.size * 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d')!;
  const offsets = new Map<number, number>();
  for (const [id, draw] of tiles) {
    const left = offsets.size * 16;
    offsets.set(id, left);
    draw((x, y, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(left + x, y, w, h);
    });
  }
  // 石段は道に接続する。地図でも道の絵を共用し透明な切れ目を作らない。
  offsets.set(STAIRS_TILE, offsets.get(ROAD_TILE)!);
  cachedTiles = { canvas, offsets };
  return cachedTiles;
}

/** 通行・位置判定用の透明な領域は、マップ原図と同じ8列×40行を保つ。 */
const TILESET_WIDTH = 8 * 16;
const TILESET_HEIGHT = 40 * 16;

// 非表示のPhaser面では、タイル番号と3D側が参照する座標・状態だけを保持する。
export function buildFieldTextures(scene: Phaser.Scene): void {
  const tx = scene.textures;
  addPoseTexture(tx, 'overworld-tiles', TILESET_WIDTH, TILESET_HEIGHT);
  for (const key of [
    'fld.sign',
    'fld.sign.todo',
    'fld.sign.done',
    'fld.chest',
    'fld.chest.open',
    'fld.gate',
    'fld.gate.closed',
    'fld.gate.open',
    'fld.boss.q',
  ])
    addPoseTexture(tx, key, 16, 16);
  addPoseTexture(tx, 'fld.michiru', MICHIRU_FRAME_SIZE, MICHIRU_FRAME_SIZE, 12);
  addPoseTexture(tx, 'fld.shadow', 12, 4);
}
