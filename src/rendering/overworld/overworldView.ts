/** フィールドの3D地形テクスチャで使用するマスごとの模様。 */
import { CLIFF_TILE, PREFECTURE_BORDER_TILE, STAIRS_TILE } from '../../core/world/ground';

/** 地形の模様を表す番号（0 から） */
export const VIEW = {
  /** + 陸の しるし（北 1・東 2・南 4・西 8） */
  WATER: 0,
  WATER_GLINT: 16,
  GRASS: 17,
  GRASS_TUFT: 18,
  GRASS_FLOWER: 19,
  SAND: 20,
  SAND2: 21,
  /** + 森の しるし（北 1・東 2・南 4・西 8。15 は まわりが ぜんぶ 森） */
  FOREST: 22,
  FOREST_PINE: 38,
  PEAK: 39,
  PEAK2: 40,
  PEAK_SNOW: 41,
  MARSH: 42,
  MARSH2: 43,
  FARM: 44,
  FARM_GOLD: 45,
  /** 果樹園（りんご・さくらんぼ）：1 マスに 1 本の 木（ならぶと 畑の 列） */
  ORCHARD: 46,
  /** 果樹園（もも） */
  ORCHARD_PEACH: 47,
  /** + すなはまの しるし（となりが すなはま・海の がわ。草の がわを まるく） */
  SAND_EDGE: 48,
  /** 名所エリアの さかいの 山なみ（通れない くらい 岩山） */
  RIDGE: 64,
  RIDGE2: 65,
  /** さくらの 木（弘前城エリア） */
  SAKURA: 66,
  /** 恐山の はいいろの 砂地・ゆけむり */
  ASH: 67,
  ASH2: 68,
  STEAM: 69,
  /** 沖の水面アニメーション（通常の波線そのものを移動する追加フレーム） */
  WATER_FLOW_1: 70,
  WATER_FLOW_2: 71,
  /** + 道の しるし（となりが 道の がわ。北 1・東 2・南 4・西 8） */
  ROAD: 72,
  /** 門のない県境を示す石垣 */
  PREFECTURE_BORDER: 88,
  ORCHARD_ALT: 89,
  ORCHARD_PEACH_ALT: 90,
  CLIFF: 91,
  GRASS_ROAD: 92,
} as const;
export const GRASS_ROAD_VARIANTS = 3;
export const AOMORI_EXTRA_GRASS = VIEW.GRASS_ROAD + 16 * GRASS_ROAD_VARIANTS;
export const AOMORI_GRASS_VARIANTS = 9;
export const AOMORI_WET_SAND = AOMORI_EXTRA_GRASS + AOMORI_GRASS_VARIANTS - 3;
export const VIEW_COUNT = AOMORI_WET_SAND + 32;

export function aomoriGrassTile(variant: number): number {
  return variant < 3 ? VIEW.GRASS + variant : AOMORI_EXTRA_GRASS + variant - 3;
}

/** background の 番号（fieldArt.ts・core/world/ground.ts） */
const WATER = 3;
const FOREST = new Set([149, 150, 11]);
const MOUNTAIN = new Set([151, 152, 12]);
const ORCHARD = new Set([157, 158]);

/** 場所で きまる ばらばらの 数（同じ 県は いつも 同じ 見た目） */
const hash = (x: number, y: number) => (Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) >>> 0;

/** 1 マスの 見た目。bg は 横 w・縦 h の background の 番号（行ごと） */
export function viewTileAt(
  bg: readonly number[],
  w: number,
  h: number,
  i: number,
  grassRoad = false,
  detailedGrass = false,
): number {
  const t = bg[i]!;
  const x = i % w;
  const y = Math.floor(i / w);
  /** となりの マス（マップの 外は 自分と 同じ＝ふちを 作らない） */
  const at = (dx: number, dy: number) => {
    const xx = x + dx;
    const yy = y + dy;
    return xx < 0 || yy < 0 || xx >= w || yy >= h ? t : bg[yy * w + xx]!;
  };
  const mask = (hit: (n: number) => boolean) =>
    (hit(at(0, -1)) ? 1 : 0) | (hit(at(1, 0)) ? 2 : 0) | (hit(at(0, 1)) ? 4 : 0) | (hit(at(-1, 0)) ? 8 : 0);
  const r = hash(x, y);
  if (t === WATER) {
    const land = mask((n) => n !== WATER && n > 0);
    return land === 0 && r % 9 === 0 ? VIEW.WATER_GLINT : VIEW.WATER + land;
  }
  if (FOREST.has(t)) {
    const m = mask((n) => FOREST.has(n));
    return m === 15 && t === 150 ? VIEW.FOREST_PINE : VIEW.FOREST + m;
  }
  if (ORCHARD.has(t)) {
    if (t === 158) return r % 5 < 2 ? VIEW.ORCHARD_PEACH_ALT : VIEW.ORCHARD_PEACH;
    return r % 5 < 2 ? VIEW.ORCHARD_ALT : VIEW.ORCHARD;
  }
  if (MOUNTAIN.has(t)) return t === 12 ? VIEW.PEAK_SNOW : r % 3 === 0 ? VIEW.PEAK2 : VIEW.PEAK;
  switch (t) {
    case 159:
    case PREFECTURE_BORDER_TILE:
      return r % 3 === 0 ? VIEW.RIDGE2 : VIEW.RIDGE;
    case 160:
      return VIEW.SAKURA;
    case 161:
      return r % 4 === 0 ? VIEW.ASH2 : VIEW.ASH;
    case 162:
      return VIEW.STEAM;
    case 163:
    case STAIRS_TILE: {
      const joins = mask((n) => n === 163 || n === STAIRS_TILE);
      if (grassRoad && (detailedGrass || (t === 163 && mask((n) => n === STAIRS_TILE) === 0))) {
        return VIEW.GRASS_ROAD + (r % GRASS_ROAD_VARIANTS) * 16 + joins;
      }
      return VIEW.ROAD + joins;
    }
    case CLIFF_TILE:
      return VIEW.CLIFF;
    case 1:
    case 13:
    case 14:
      if (detailedGrass) return aomoriGrassTile(r % AOMORI_GRASS_VARIANTS);
      return r % 23 === 0 ? VIEW.GRASS_FLOWER : r % 3 === 0 ? VIEW.GRASS_TUFT : VIEW.GRASS;
    case 147:
    case 148: {
      const m = mask((n) => n === 147 || n === 148 || n === WATER);
      const water = detailedGrass ? mask((n) => n === WATER) : 0;
      if (water) {
        const direction = 31 - Math.clz32(water & -water);
        const bit = 1 << direction;
        const grass = 15 ^ m;
        const edges = (grass & (bit - 1)) | ((grass >>> 1) & ~(bit - 1));
        return AOMORI_WET_SAND + direction * 8 + edges;
      }
      return m !== 15 ? VIEW.SAND_EDGE + m : r % 4 === 0 ? VIEW.SAND2 : VIEW.SAND;
    }
    case 153:
    case 154:
      return r % 3 === 0 ? VIEW.MARSH : VIEW.MARSH2;
    case 155:
      return VIEW.FARM;
    case 156:
      return VIEW.FARM_GOLD;
    default:
      return -1;
  }
}
