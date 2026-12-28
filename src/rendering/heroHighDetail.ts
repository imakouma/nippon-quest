import { paintCostumeDetail } from './heroCostumeDetail';
import { drawHeroBody } from './heroBody';
import { paintBarberHairDetail } from './heroBarberHair';
import { BARBER_HAIR_STYLE_COUNT, STARTER_HAIR_STYLE_COUNT } from '../shared/haruAppearance';
import {
  battleFrames,
  heroKey,
  heroLook,
  HERO_H,
  HERO_W,
  walkFrames,
  type HeroAppearance,
  type HeroEquipment,
  type Look,
} from './characters';

export { heroHeadOffset } from './heroBody';
export const HERO_DETAIL = 4;
export const HERO_DETAIL_W = HERO_W * HERO_DETAIL;
export const HERO_DETAIL_H = HERO_H * HERO_DETAIL;

const WALK = 'assets/sprites/characters/protagonist-walk-hd.png';
const BATTLE = 'assets/sprites/animations/batch-01/protagonist-v1.png';
let defaultBattleStyle: HTMLImageElement | undefined;
let battleStyles: (HTMLImageElement | undefined)[] = [];
let walkStyles: (HTMLImageElement | undefined)[] = [];
let sources: [HTMLImageElement, HTMLImageElement] | undefined;

let portrait: { key: string; url: string } | undefined;

/** Reuse the active walking sheet so an arrival never has to repaint the hero's twelve poses. */
export function heroWalkArtUrl(
  appearance: HeroAppearance,
  equipment: HeroEquipment,
  sheet?: unknown,
): string {
  const key = heroKey(appearance, equipment);
  if (portrait?.key === key) return portrait.url;
  const canvas =
    sheet instanceof HTMLCanvasElement ? sheet : heroDetailSheet(heroLook(appearance, equipment));
  const url = canvas.toDataURL();
  portrait = { key, url };
  return url;
}

export async function loadHeroDetail(base: string): Promise<void> {
  const load = (path: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = `${base}/${path}`;
    });
  try {
    const optional = (path: string) => load(path).catch(() => undefined);
    const styles = [1, 2, 3];
    const [walk, battle, walks, battles, defaultStyle] = await Promise.all([
      load(WALK),
      load(BATTLE),
      Promise.all(styles.map((style) => optional(WALK.replace('-hd.png', `-style-${style}.png`)))),
      Promise.all(styles.map((style) => optional(WALK.replace('walk-hd.png', `battle-style-${style}.png`)))),
      optional('assets/sprites/characters/protagonist-battle-style-0.png'),
    ]);
    sources = [walk, battle];
    portrait = undefined;
    walkStyles = walks;
    battleStyles = battles;
    defaultBattleStyle = defaultStyle;
  } catch {
    // Keep the existing renderer available if a deployment is missing either image.
  }
}

export const HERO_IRIS_COLORS = [
  '#694439',
  '#3599dc',
  '#58ae69',
  '#ad792f',
  '#aa77d8',
  '#537785',
  '#42b9ad',
  '#bd5966',
] as const;

// Bounds of the two iris interiors in each front-facing source cel, before its 30px inset.
// Each entry is [left x, right x, top y, bottom y], with three-pixel-wide interiors.
const FRONT_IRISES = [
  [
    [41, 53, 40, 45],
    [41, 53, 40, 45],
    [41, 54, 41, 44],
  ],
  [
    [44, 56, 42, 45],
    [44, 56, 43, 46],
    [43, 56, 41, 44],
  ],
  [
    [44, 56, 40, 43],
    [44, 56, 40, 43],
    [44, 56, 38, 42],
  ],
  [
    [42, 54, 44, 48],
    [42, 54, 42, 46],
    [43, 54, 44, 48],
  ],
] as const;

function paintFrontIrises(
  data: ImageData,
  original: Uint8ClampedArray,
  look: Look,
  style: number,
  frame: number,
): void {
  const shape = look.eyes ?? 0;
  const color = HERO_IRIS_COLORS[look.eyeColor ?? 0] ?? HERO_IRIS_COLORS[0];
  if (!shape && !look.eyeColor) return;
  const [left, right, top, bottom] = FRONT_IRISES[style]![frame]!;
  const rgb = [1, 3, 5].map((offset) => Number.parseInt(color.slice(offset, offset + 2), 16));
  const { data: pixels, width } = data;
  const skin = [1, 3, 5].map((offset) => Number.parseInt(look.skin.slice(offset, offset + 2), 16));
  for (const start of [left, right]) {
    const iris: { y: number; offset: number; light: number }[] = [];
    for (let y = top; y <= bottom; y++) {
      for (let x = start; x < start + 3; x++) {
        const offset = ((y + 30) * width + x) * 4;
        const [r, g, b, alpha] = original.subarray(offset, offset + 4);
        if (alpha! < 128 || r! < 24 || r! > 125 || r! < g! + 6 || r! < b! || b! > g! + 9) continue;
        iris.push({ y, offset, light: Math.min(1, (r! + g!) / 145) });
      }
    }
    const edge = shape === 1 ? iris.at(-1)?.y : shape === 2 ? iris[0]?.y : undefined;
    for (const { y, offset, light } of iris) {
      if (y === edge) {
        pixels.set(skin, offset);
      } else if (look.eyeColor) {
        for (let channel = 0; channel < 3; channel++) pixels[offset + channel] = rgb[channel]! * light;
      }
    }
  }
}

export const HERO_FACE_SHAPES = 3;

function shapeFrontJaw(data: ImageData, original: Uint8ClampedArray, shape: number): void {
  const { data: pixels, width } = data;
  for (let y = 79; y <= 84; y++) {
    const row = y * width * 4;
    const isSkin = (x: number) => {
      const [r, g, b, a] = original.subarray(row + x * 4, row + x * 4 + 4);
      return a! >= 128 && r! >= 140 && r! > g! + 15 && g! > b! + 17;
    };
    let left = 32;
    let right = 64;
    while (left <= right && !isSkin(left)) left++;
    while (right >= left && !isSkin(right)) right--;
    if (right - left < 6) continue;
    const copy = pixels.slice(row, row + width * 4);
    const shift = shape === 1 ? 2 : -2;
    pixels.set(copy.subarray((left - 1) * 4, (left + 3) * 4), row + (left - 1 - shift) * 4);
    pixels.set(copy.subarray((right - 2) * 4, (right + 2) * 4), row + (right - 2 + shift) * 4);
    if (shift < 0) {
      for (const x of [left - 1, left, right, right + 1]) {
        const neighbor = x <= left ? left - 2 : right + 2;
        pixels.set(copy.subarray(neighbor * 4, neighbor * 4 + 4), row + x * 4);
      }
    }
  }
}

function tint(data: ImageData, look: Look): void {
  const targets = [look.hair, look.skin, look.top].map((hex) =>
    [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16)),
  );
  const pixels = data.data;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3]! < 128) continue;
    const r = pixels[i]!;
    const g = pixels[i + 1]!;
    const b = pixels[i + 2]!;
    const y = Math.floor(i / 4 / data.width);
    const layer =
      y < 102 && b >= r - 8 && r >= g + 5 && b >= g + 8 && r > 30
        ? 0
        : r >= 140 && r > g + 15 && g > b + 17 && g - b < (r - g) * 1.7 + 20
          ? 1
          : y >= 58 && b > r + 10 && g >= r + 3 && g > 36
            ? 2
            : -1;
    if (layer < 0) continue;
    const light = (r * 0.21 + g * 0.72 + b * 0.07) / 255;
    const midpoint = [0.32, 0.72, 0.27][layer]!;
    for (let c = 0; c < 3; c++) {
      const target = targets[layer]![c]!;
      pixels[i + c] =
        light <= midpoint
          ? target * (light / midpoint)
          : target + (255 - target) * ((light - midpoint) / (1 - midpoint));
    }
  }
}

export function heroDetailSheet(look: Look, battle: boolean | 'rear' = false): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const rear = battle === 'rear';
  const rearPoses = [10, 9, 11, 9, 10, 11];
  const cols = battle ? 6 : 3;
  canvas.width = cols * HERO_DETAIL_W;
  canvas.height = (battle ? 1 : 4) * HERO_DETAIL_H;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const frameCanvas = document.createElement('canvas');
  frameCanvas.width = HERO_DETAIL_W;
  frameCanvas.height = HERO_DETAIL_H;
  const frameCtx = frameCanvas.getContext('2d', { willReadFrequently: true })!;
  frameCtx.imageSmoothingEnabled = false;

  const getFrames = (look: Look) => {
    // 原画がある場合だけ、全レイヤーを合成した高解像度のコマで体型を反映する。
    const appearance = sources && look.bodyType ? { ...look, bodyType: 0 } : look;
    if (!rear) return battle ? battleFrames(appearance) : walkFrames(appearance, true);
    const walk = walkFrames(appearance, true);
    return rearPoses.map((pose) => walk[pose]!);
  };
  const selected = getFrames(look);
  const unequipped = look.costumes?.length ? getFrames({ ...look, costumes: [] }) : selected;
  const frontFrames =
    !battle && sources && look.eyes ? getFrames({ ...look, costumes: [], eyes: 0 }) : undefined;
  const style = look.hairStyle ?? 0;
  const barber = style >= STARTER_HAIR_STYLE_COUNT && style < BARBER_HAIR_STYLE_COUNT;
  // Use the matching face and fringe with the new hair, including its authored iris positions.
  const styleIndex = (barber ? (style === 7 ? 3 : 1) : style) - 1;
  const styleSource = walkStyles[styleIndex];
  const battleSource =
    battle && !rear ? (styleIndex < 0 ? defaultBattleStyle : battleStyles[styleIndex]) : undefined;
  const base = getFrames({ ...look, costumes: [], hairStyle: styleSource || barber ? style : 0, eyes: 0 });
  const regularBase =
    styleSource && battle && !barber ? getFrames({ ...look, costumes: [], hairStyle: 0, eyes: 0 }) : base;
  selected.forEach((grid, i) => {
    frameCtx.clearRect(0, 0, HERO_DETAIL_W, HERO_DETAIL_H);
    if (sources) {
      const pose = rear ? rearPoses[i]! : battle ? [4, 3, 5, 12, 13, 14][i]! : i;
      if (battleSource && i >= 3) {
        frameCtx.drawImage(battleSource, (i - 3) * 96, 0, 96, 96, 0, 30, 96, 96);
      } else if (battle && !rear && i >= 3) {
        const pose = [6, 7, 0][i - 3]!;
        frameCtx.drawImage(
          sources[1],
          (pose % 4) * 128,
          Math.floor(pose / 4) * 128 + (pose >= 4 ? 4 : 0),
          128,
          pose >= 4 ? 124 : 128,
          0,
          pose >= 4 ? 23 : 20,
          96,
          pose >= 4 ? 101 : 104,
        );
      } else {
        frameCtx.drawImage(
          styleSource ?? sources[0],
          (pose % 3) * 96,
          Math.floor(pose / 3) * 96,
          96,
          96,
          0,
          30,
          96,
          96,
        );
      }
      const pixels = frameCtx.getImageData(0, 0, HERO_DETAIL_W, HERO_DETAIL_H);
      const original =
        !battle && i < 3 && (look.eyes || look.eyeColor || look.faceShape) ? pixels.data.slice() : undefined;
      tint(pixels, look);
      if (original) {
        paintFrontIrises(pixels, original, look, styleSource ? styleIndex + 1 : 0, i);
        if (look.faceShape) shapeFrontJaw(pixels, original, look.faceShape);
      }
      frameCtx.putImageData(pixels, 0, 0);
      if (barber) paintBarberHairDetail(frameCtx, style, look.hair, pose);
    }
    const appearanceGrid = sources ? ((i < 3 ? frontFrames?.[i] : undefined) ?? unequipped[i]!) : grid;
    appearanceGrid.forEach((row, y) =>
      row.forEach((color, x) => {
        if (sources && color === (battle && !rear && i >= 3 && !battleSource ? regularBase : base)[i]![y]![x])
          return;
        if (color) {
          frameCtx.fillStyle = color;
          frameCtx.fillRect(x * HERO_DETAIL, y * HERO_DETAIL, HERO_DETAIL, HERO_DETAIL);
        } else {
          frameCtx.clearRect(x * HERO_DETAIL, y * HERO_DETAIL, HERO_DETAIL, HERO_DETAIL);
        }
      }),
    );
    if (sources && look.costumes?.length) paintCostumeDetail(frameCtx, grid, appearanceGrid, HERO_DETAIL);
    const x = (i % cols) * HERO_DETAIL_W;
    const y = Math.floor(i / cols) * HERO_DETAIL_H;
    if (sources && look.bodyType) drawHeroBody(ctx, frameCanvas, x, y, look.bodyType);
    else ctx.drawImage(frameCanvas, x, y);
  });
  return canvas;
}
